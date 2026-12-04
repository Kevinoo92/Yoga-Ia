// ============================================================
// Edge Function « envoyer-rappels » : envoie les rappels de pratique.
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonction-rappels.js », qui ajoute ici une copie
//    exacte des règles (rappels-regles.js) à l'endroit marqué plus bas.
//
// Deux façons de l'appeler :
// 1. le réveil de Supabase (toutes les 15 minutes, voir 004_cron_rappels.sql),
//    avec l'en-tête « x-cron-secret » : la fonction regarde chaque abonné et
//    n'envoie un rappel que si les règles le permettent ;
// 2. le bouton « Send a test notification » de l'appli, par une personne
//    connectée : elle reçoit un rappel de test, à elle seule.
//
// Les secrets (jamais dans le dépôt) sont rangés dans Supabase → Edge
// Functions → Secrets : VAPID_KEYS, VAPID_CONTACT et RAPPELS_CRON_SECRET.
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

// @@REGLES@@

const ORIGINES_AUTORISEES = [
    "https://yoga-ia-yvkl.netlify.app",
    "http://localhost:3000",
];

function entetesCors(origine: string | null): Record<string, string> {
    const autorisee = origine !== null && ORIGINES_AUTORISEES.includes(origine);
    return {
        "Access-Control-Allow-Origin": autorisee ? origine : ORIGINES_AUTORISEES[0],
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
    };
}

function reponse(corps: Record<string, unknown>, statut: number, origine: string | null): Response {
    return new Response(JSON.stringify(corps), {
        status: statut,
        headers: { ...entetesCors(origine), "Content-Type": "application/json" },
    });
}

function lireCleSecrete(): string | undefined {
    const cles = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (cles) {
        try {
            const dictionnaire = JSON.parse(cles);
            if (dictionnaire.default) return dictionnaire.default;
        } catch (_erreur) {
            // format inattendu : on essaie l'ancien nom
        }
    }
    return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

// Comparer deux secrets sans laisser deviner, par le temps de réponse,
// combien de caractères sont justes.
function memesSecrets(a: string, b: string): boolean {
    if (!a || !b || a.length !== b.length) return false;
    let difference = 0;
    for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return difference === 0;
}

// Le « serveur d'application » Web Push, avec nos clés VAPID.
async function creerServeurPush() {
    const cles = await webpush.importVapidKeys(JSON.parse(Deno.env.get("VAPID_KEYS") || "{}"), { extractable: false });
    return await webpush.ApplicationServer.new({
        contactInformation: Deno.env.get("VAPID_CONTACT") || "mailto:contact@example.com",
        vapidKeys: cles,
    });
}

// Envoie une notification à un appareil. Renvoie « ok », « expire » ou « erreur ».
async function envoyer(serveur: any, abonnement: any, contenu: Record<string, string>): Promise<string> {
    try {
        const appareil = serveur.subscribe({
            endpoint: abonnement.endpoint,
            keys: { p256dh: abonnement.p256dh, auth: abonnement.auth },
        });
        await appareil.pushTextMessage(JSON.stringify(contenu), { ttl: 6 * 3600, urgency: webpush.Urgency.Normal });
        return "ok";
    } catch (erreur: any) {
        const statut = erreur && erreur.response ? erreur.response.status : 0;
        // 404 ou 410 : le navigateur a retiré l'abonnement (appli désinstallée, permission retirée…).
        return statut === 404 || statut === 410 ? "expire" : "erreur";
    }
}

// --- Mode 1 : le réveil de Supabase ---
async function tournee(admin: any, serveur: any) {
    const maintenant = new Date();
    const depuis = new Date(maintenant.getTime() - 60 * 86400000).toISOString();
    const { data: abonnements, error } = await admin.from("push_abonnements").select("*");
    if (error) throw error;

    // Un rappel par personne (envoyé sur tous ses appareils), avec ses derniers réglages.
    const parPersonne = new Map<string, any[]>();
    for (const a of abonnements) {
        if (!parPersonne.has(a.user_id)) parPersonne.set(a.user_id, []);
        parPersonne.get(a.user_id)!.push(a);
    }

    const bilan = { personnes: parPersonne.size, envoyes: 0, expires: 0, erreurs: 0 };
    for (const [idPersonne, appareils] of parPersonne) {
        const reglages = [...appareils].sort((x, y) => (x.updated_at < y.updated_at ? 1 : -1))[0];
        const [{ data: seances }, { data: envois }] = await Promise.all([
            admin.from("seances").select("date, flow_id, titre").eq("user_id", idPersonne).gte("date", depuis),
            admin.from("rappels_envois").select("envoye_le, type").eq("user_id", idPersonne).gte("envoye_le", depuis),
        ]);
        const seancesApp = (seances || []).map((s: any) => ({ date: s.date, flowId: s.flow_id, titre: s.titre }));
        const decision = deciderRappel({
            maintenant: maintenant.toISOString(),
            fuseau: reglages.fuseau,
            preferences: reglages.preferences,
            seances: seancesApp,
            envois: (envois || []).filter((e: any) => e.type !== "test").map((e: any) => ({ date: e.envoye_le, type: e.type })),
        });
        if (!decision.envoyer) continue;

        const contenu = contenuRappel(decision.type, seancesApp, maintenant.toISOString(), reglages.fuseau);
        let auMoinsUn = false;
        for (const appareil of appareils) {
            const resultat = await envoyer(serveur, appareil, contenu);
            if (resultat === "ok") auMoinsUn = true;
            if (resultat === "expire") {
                bilan.expires++;
                await admin.from("push_abonnements").delete().eq("id", appareil.id);
            }
            if (resultat === "erreur") bilan.erreurs++;
        }
        if (auMoinsUn) {
            bilan.envoyes++;
            await admin.from("rappels_envois").insert({ user_id: idPersonne, type: decision.type });
        }
    }
    // Le journal ne contient que des nombres : aucune donnée personnelle.
    console.log("tournée des rappels", JSON.stringify(bilan));
    return bilan;
}

// --- Mode 2 : le bouton « Send a test notification » ---
async function test(admin: any, serveur: any, idPersonne: string) {
    const { data: appareils, error } = await admin.from("push_abonnements").select("*").eq("user_id", idPersonne);
    if (error) throw error;
    if (!appareils || appareils.length === 0) return { envoyes: 0, appareils: 0 };
    const contenu = contenuRappel("test", [], new Date().toISOString(), appareils[0].fuseau);
    let envoyes = 0;
    for (const appareil of appareils) {
        const resultat = await envoyer(serveur, appareil, contenu);
        if (resultat === "ok") envoyes++;
        if (resultat === "expire") await admin.from("push_abonnements").delete().eq("id", appareil.id);
    }
    if (envoyes > 0) await admin.from("rappels_envois").insert({ user_id: idPersonne, type: "test" });
    return { envoyes, appareils: appareils.length };
}

async function gererRequete(requete: Request): Promise<Response> {
    const origine = requete.headers.get("Origin");
    if (requete.method === "OPTIONS") return new Response("ok", { headers: entetesCors(origine) });
    if (requete.method !== "POST") return reponse({ erreur: "Use POST." }, 405, origine);

    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    if (!cleSecrete || !adresse || !Deno.env.get("VAPID_KEYS")) {
        return reponse({ erreur: "Reminders are not configured on the server yet." }, 500, origine);
    }
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    try {
        // Mode 1 : le réveil, reconnu à son secret.
        const secretRecu = requete.headers.get("x-cron-secret") || "";
        if (secretRecu) {
            if (!memesSecrets(secretRecu, Deno.env.get("RAPPELS_CRON_SECRET") || "")) {
                return reponse({ erreur: "Wrong secret." }, 401, origine);
            }
            return reponse({ ok: true, ...(await tournee(admin, await creerServeurPush())) }, 200, origine);
        }

        // Mode 2 : une personne connectée demande un test.
        const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
        const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
        if (!jeton || erreurJeton || !donnees.user) return reponse({ erreur: "You need to be logged in." }, 401, origine);
        const resultat = await test(admin, await creerServeurPush(), donnees.user.id);
        if (resultat.appareils === 0) return reponse({ erreur: "Turn on reminders on this device first." }, 400, origine);
        if (resultat.envoyes === 0) return reponse({ erreur: "The test notification couldn't be sent. Turn reminders off and on again." }, 502, origine);
        return reponse({ ok: true, ...resultat }, 200, origine);
    } catch (_erreur) {
        console.log("erreur des rappels"); // pas de détail : il pourrait contenir des données personnelles
        return reponse({ erreur: "Something went wrong with the reminders." }, 500, origine);
    }
}

export default { fetch: gererRequete };

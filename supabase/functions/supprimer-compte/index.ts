// ============================================================
// Edge Function « supprimer-compte » : supprime le compte de la personne
// connectée, et toutes ses données.
//
// Elle tourne sur les serveurs de Supabase, pas dans le navigateur : c'est
// pour ça qu'elle peut utiliser la clé SECRÈTE (qui a tous les droits).
// Cette clé n'est jamais écrite ici : Supabase la donne à la fonction dans
// ses variables d'environnement (SUPABASE_SECRET_KEYS).
//
// Comment ça marche :
// 1. l'appli appelle la fonction avec le « jeton » de la personne connectée ;
// 2. la fonction demande à Supabase à qui appartient ce jeton ;
// 3. elle supprime ce compte. Les lignes de profiles, flows et seances
//    partent avec lui, grâce à « on delete cascade » (voir 001_init.sql).
//
// À déployer depuis le tableau de bord Supabase : Edge Functions →
// Deploy a new function → Via Editor, nom « supprimer-compte ».
// ============================================================

// Une version récente et précise de supabase-js : elle sait utiliser les
// nouvelles clés « sb_secret_… » (qui ne sont pas des jetons JWT).
import { createClient } from "npm:@supabase/supabase-js@2.95.0";

// Les sites qui ont le droit d'appeler cette fonction (CORS).
// Plus tard, pour l'appli iPhone (Capacitor), on ajoutera « capacitor://localhost ».
const ORIGINES_AUTORISEES = [
    "https://yoga-ia-yvkl.netlify.app",
    "https://yogavela.app",      // le nom de domaine (acheté le 27 décembre 2026)
    "https://www.yogavela.app",
    "http://localhost:3000",
    "capacitor://localhost", // l'appli iPhone
    "https://localhost",     // l'appli Android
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

// La clé secrète, lue dans les variables d'environnement de la fonction.
// SUPABASE_SECRET_KEYS est un petit dictionnaire ({ "default": "sb_secret_…" }) ;
// SUPABASE_SERVICE_ROLE_KEY est l'ancien nom, gardé au cas où.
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

// Le point d'entrée : Supabase appelle « fetch » pour chaque requête reçue.
// (C'est le format actuel des Edge Functions : « export default { fetch } ».)
async function gererRequete(requete: Request): Promise<Response> {
    const origine = requete.headers.get("Origin");

    // Le navigateur demande d'abord la permission (requête « OPTIONS ») : on répond oui.
    if (requete.method === "OPTIONS") return new Response("ok", { headers: entetesCors(origine) });
    if (requete.method !== "POST") return reponse({ erreur: "Use POST." }, 405, origine);

    // 1. Le jeton de la personne connectée, envoyé par supabase-js dans « Authorization ».
    const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    if (!jeton) return reponse({ erreur: "You need to be logged in." }, 401, origine);

    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    if (!cleSecrete || !adresse) return reponse({ erreur: "The function is not configured." }, 500, origine);

    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 2. À qui appartient ce jeton ? (Un jeton faux ou expiré est refusé ici.)
    const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
    if (erreurJeton || !donnees.user) return reponse({ erreur: "Your session has expired: log in again." }, 401, origine);

    // 3. On supprime le compte : ses profils, flows et séances partent avec (« on delete cascade »).
    const { error: erreurSuppression } = await admin.auth.admin.deleteUser(donnees.user.id);
    if (erreurSuppression) return reponse({ erreur: "Your account couldn't be deleted. Please try again." }, 500, origine);

    return reponse({ ok: true }, 200, origine);
}

export default { fetch: gererRequete };

// ============================================================
// Edge Function « envoyer-rappels » : envoie les rappels de pratique.
//
// Fichier fabriqué par scripts/creer-fonction-rappels.js à partir de source.ts :
//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie
//    exacte des règles (rappels-regles.js et appli/pont/push-regles.js). Ne pas le modifier à la main.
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
// Pour l'appli iPhone / Android (facultatifs : sans eux, ces appareils sont ignorés) :
// - APNS_CLE (le contenu du fichier .p8), APNS_ID_CLE (Key ID), APNS_ID_EQUIPE (Team ID) ;
// - FCM_COMPTE_SERVICE (le fichier JSON du compte de service Firebase).
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import * as webpush from "jsr:@negrel/webpush@0.5.0";

// ----- Copie de rappels-regles.js (ne pas modifier ici : modifier rappels-regles.js) -----
// Les règles des rappels de pratique (notifications), en fonctions « pures » :
// elles ne font que calculer, sans page, sans réseau et sans vraie horloge
// (l'heure est passée en paramètre). Elles sont utilisées :
// - par l'appli (réglages, tests dans tests.html) ;
// - par l'Edge Function « envoyer-rappels », qui reçoit une copie exacte de
//   ce fichier (voir scripts/creer-fonction-rappels.js).
//
// Les grandes règles, pour des rappels utiles et jamais envahissants :
// - au plus UNE notification par jour ;
// - rien pendant les heures calmes (par défaut de 21 h à 8 h, heure locale) ;
// - rien si la personne a déjà pratiqué aujourd'hui ;
// - l'heure : celle choisie, ou celle apprise (l'heure habituelle de ses séances,
//   ou celle de la dernière séance au début) ;
// - le soir, un message de série si elle a pratiqué au moins 2 jours d'affilée ;
// - après 3 jours sans pratique, un « retour en douceur », puis de plus en plus
//   espacé (5 jours, puis 10), et plus rien après 3 rappels sans réponse.

const REGLAGES_RAPPELS = {
    HEURE_PAR_DEFAUT: "18:00",
    HEURE_SOIR_SERIE: "19:30",
    FENETRE_MINUTES: 15,          // l'envoi est vérifié toutes les 15 minutes
    JOURS_AVANT_RETOUR: 3,
    ESPACEMENT_RETOURS: [0, 5, 10], // jours à attendre avant le 1er, 2e et 3e retour
    MAXIMUM_SANS_REPONSE: 3,
    JOURS_POUR_APPRENDRE: 14,
    SEANCES_POUR_APPRENDRE: 3,
};

function preferencesParDefaut() {
    return {
        actif: true,
        heure: "auto",                 // « auto » : l'heure est apprise
        jours: [0, 1, 2, 3, 4, 5, 6],  // 0 = dimanche … 6 = samedi
        calmeDebut: "21:00",
        calmeFin: "08:00",
        types: { quotidien: true, serie: true, retour: true },
    };
}

function completerPreferences(preferences) {
    const defaut = preferencesParDefaut();
    const p = preferences || {};
    return { ...defaut, ...p, types: { ...defaut.types, ...(p.types || {}) } };
}

// --- L'heure locale de la personne ---

// « 07:30 » → 450 (minutes depuis minuit).
function enMinutes(texte) {
    const [h, m] = String(texte).split(":").map(Number);
    return h * 60 + (m || 0);
}

// 450 → « 07:30 ».
function enTexteHeure(minutes) {
    const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}

// Le jour (« 2026-12-04 »), les minutes et le jour de la semaine, dans le fuseau donné.
function partiesLocales(date, fuseau) {
    let morceaux;
    try {
        morceaux = new Intl.DateTimeFormat("en-CA", {
            timeZone: fuseau || "UTC", year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
        }).formatToParts(new Date(date));
    } catch (erreur) {
        return partiesLocales(date, "UTC"); // fuseau inconnu : on prend l'heure universelle
    }
    const valeur = (type) => morceaux.find((m) => m.type === type).value;
    const jours = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
        jour: valeur("year") + "-" + valeur("month") + "-" + valeur("day"),
        minutes: Number(valeur("hour")) * 60 + Number(valeur("minute")),
        jourSemaine: jours[valeur("weekday")],
    };
}

// Le nombre de jours entre deux jours « AAAA-MM-JJ ».
function joursEntre(jourA, jourB) {
    return Math.round((Date.parse(jourB + "T00:00:00Z") - Date.parse(jourA + "T00:00:00Z")) / 86400000);
}

// Les heures calmes peuvent passer minuit (21:00 → 08:00).
function estHeureCalme(minutes, calmeDebut, calmeFin) {
    const debut = enMinutes(calmeDebut), fin = enMinutes(calmeFin);
    if (debut === fin) return false;
    return debut < fin ? minutes >= debut && minutes < fin : minutes >= debut || minutes < fin;
}

// --- Ce qu'on apprend des séances ---

// L'heure habituelle des séances des 14 derniers jours (la médiane), arrondie
// au quart d'heure. null s'il y a moins de 3 séances.
function heureApprise(seances, fuseau, maintenant) {
    const aujourdhui = partiesLocales(maintenant, fuseau).jour;
    const minutes = seances
        .map((s) => partiesLocales(s.date, fuseau))
        .filter((l) => joursEntre(l.jour, aujourdhui) < REGLAGES_RAPPELS.JOURS_POUR_APPRENDRE)
        .map((l) => l.minutes)
        .sort((a, b) => a - b);
    if (minutes.length < REGLAGES_RAPPELS.SEANCES_POUR_APPRENDRE) return null;
    const milieu = Math.floor(minutes.length / 2);
    const mediane = minutes.length % 2 ? minutes[milieu] : (minutes[milieu - 1] + minutes[milieu]) / 2;
    return Math.round(mediane / 15) * 15;
}

// Combien de jours d'affilée, jusqu'à aujourd'hui ou hier.
function serieEnCours(seances, fuseau, maintenant) {
    const jours = new Set(seances.map((s) => partiesLocales(s.date, fuseau).jour));
    let curseur = new Date(maintenant);
    if (!jours.has(partiesLocales(curseur, fuseau).jour)) curseur = new Date(curseur.getTime() - 86400000);
    let serie = 0;
    while (jours.has(partiesLocales(curseur, fuseau).jour)) {
        serie++;
        curseur = new Date(curseur.getTime() - 86400000);
    }
    return serie;
}

// --- La décision : envoyer un rappel maintenant, ou pas ? ---
// etat : { maintenant, fuseau, preferences, seances: [{ date, flowId, titre }],
//          envois: [{ date, type }] }  (envois = les rappels déjà envoyés)
// Renvoie { envoyer: true, type, heureVisee } ou { envoyer: false, raison }.
function deciderRappel(etat) {
    const p = completerPreferences(etat.preferences);
    const fuseau = etat.fuseau || "UTC";
    const seances = etat.seances || [];
    const envois = etat.envois || [];
    const ici = partiesLocales(etat.maintenant, fuseau);
    const non = (raison) => ({ envoyer: false, raison });

    if (!p.actif) return non("desactive");
    if (!p.jours.includes(ici.jourSemaine)) return non("jour-exclu");
    if (envois.some((e) => partiesLocales(e.date, fuseau).jour === ici.jour)) return non("deja-envoye-aujourdhui");
    if (seances.some((s) => partiesLocales(s.date, fuseau).jour === ici.jour)) return non("deja-pratique");
    if (estHeureCalme(ici.minutes, p.calmeDebut, p.calmeFin)) return non("heures-calmes");

    // La dernière séance, et les rappels envoyés depuis (restés « sans réponse »).
    const derniere = seances.reduce((max, s) => (max === null || s.date > max ? s.date : max), null);
    const joursSansPratique = derniere === null ? null : joursEntre(partiesLocales(derniere, fuseau).jour, ici.jour);
    const sansReponse = envois.filter((e) => derniere === null || e.date > derniere)
        .sort((a, b) => (a.date < b.date ? -1 : 1));

    const appris = heureApprise(seances, fuseau, etat.maintenant);
    // En « auto » : l'heure apprise ; avec moins de 3 séances récentes, l'heure de la
    // dernière (« demain à la même heure ») ; sans séance, l'heure par défaut.
    // Une heure tombée dans les heures calmes (séances tard le soir) n'est pas utilisée.
    const parDefaut = enMinutes(REGLAGES_RAPPELS.HEURE_PAR_DEFAUT);
    let estimee = appris;
    if (estimee === null && derniere !== null && joursSansPratique < REGLAGES_RAPPELS.JOURS_POUR_APPRENDRE) {
        estimee = Math.round(partiesLocales(derniere, fuseau).minutes / 15) * 15;
    }
    const apprisUtilisable = estimee !== null && !estHeureCalme(estimee, p.calmeDebut, p.calmeFin);
    const cible = p.heure === "auto" ? (apprisUtilisable ? estimee : parDefaut) : enMinutes(p.heure);

    let type, heureVisee = cible;
    if (joursSansPratique !== null && joursSansPratique >= REGLAGES_RAPPELS.JOURS_AVANT_RETOUR) {
        // Le retour en douceur, de plus en plus espacé.
        if (!p.types.retour) return non("type-desactive");
        const retours = sansReponse.filter((e) => e.type === "retour");
        if (retours.length >= REGLAGES_RAPPELS.MAXIMUM_SANS_REPONSE) return non("trop-sans-reponse");
        if (retours.length > 0) {
            const dernierRetour = partiesLocales(retours[retours.length - 1].date, fuseau).jour;
            if (joursEntre(dernierRetour, ici.jour) < REGLAGES_RAPPELS.ESPACEMENT_RETOURS[retours.length]) return non("espacement");
        }
        type = "retour";
    } else if (serieEnCours(seances, fuseau, etat.maintenant) >= 2 && p.types.serie) {
        // Garder la série : un message le soir (pas avant l'heure habituelle).
        type = "serie";
        heureVisee = Math.max(cible, enMinutes(REGLAGES_RAPPELS.HEURE_SOIR_SERIE));
    } else {
        if (!p.types.quotidien) return non("type-desactive");
        if (sansReponse.length >= REGLAGES_RAPPELS.MAXIMUM_SANS_REPONSE) return non("trop-sans-reponse");
        type = "quotidien";
    }

    if (estHeureCalme(heureVisee, p.calmeDebut, p.calmeFin)) return non("heure-dans-le-calme");
    const ecart = ici.minutes - heureVisee;
    if (ecart < 0 || ecart >= REGLAGES_RAPPELS.FENETRE_MINUTES) return non("pas-l-heure");
    return { envoyer: true, type, heureVisee: enTexteHeure(heureVisee) };
}

// --- Le message ---

// Le flow conseillé : le dernier pratiqué, sinon la Salutation au soleil A.
function flowConseille(seances) {
    const triees = [...(seances || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
    const derniere = triees.find((s) => s.flowId);
    return derniere ? { id: derniere.flowId, titre: derniere.titre || "your flow" } : { id: "sun-a", titre: "Sun Salutation A" };
}

// Des messages courts, variés et bienveillants (jamais culpabilisants).
const MESSAGES_RAPPELS = {
    quotidien: [
        "A few calm minutes are waiting for you: how about {flow}?",
        "Time to breathe and move. {flow} is ready when you are.",
        "Your mat misses you a little. A short {flow} today?",
    ],
    serie: [
        "{serie} days in a row, lovely! A short {flow} keeps the rhythm going.",
        "You're on a {serie}-day streak. Even five minutes of {flow} counts.",
        "{serie} days of practice. Wind down with {flow} tonight?",
    ],
    retour: [
        "No pressure: whenever you're ready, {flow} is a gentle way back.",
        "It's been a few days. A slow {flow} could feel nice today.",
        "Your practice is still here for you. Start small with {flow}.",
    ],
    test: ["This is a test reminder. Practice reminders are working on this device! 🎉"],
};

const TITRES_RAPPELS = { quotidien: "YogaVela", serie: "Keep your streak 🔥", retour: "YogaVela misses you", test: "YogaVela" };

// Le contenu de la notification : titre, texte, page à ouvrir, et « tag »
// (un nouveau rappel remplace l'ancien au lieu de s'empiler).
function contenuRappel(type, seances, maintenant, fuseau) {
    const flow = flowConseille(seances);
    const variantes = MESSAGES_RAPPELS[type] || MESSAGES_RAPPELS.quotidien;
    // On change de phrase chaque jour, sans hasard (plus simple à tester).
    const numeroDuJour = Math.floor(Date.parse(partiesLocales(maintenant, fuseau).jour + "T00:00:00Z") / 86400000);
    const texte = variantes[numeroDuJour % variantes.length]
        .replace("{flow}", flow.titre)
        .replace("{serie}", String(serieEnCours(seances || [], fuseau, maintenant)));
    return {
        title: TITRES_RAPPELS[type] || "YogaVela",
        body: texte,
        url: "seance.html?flow=" + encodeURIComponent(flow.id),
        tag: "yogia-rappel",
    };
}
// ----- Fin de la copie de rappels-regles.js -----

// ----- Copie de appli/pont/push-regles.js (ne pas modifier ici) -----
// Les notifications de l'appli iPhone / Android : ce qu'on envoie à Apple (APNs) et à
// Google (Firebase, « FCM »), et comment on prouve que c'est bien nous (version 24).
//
// Les règles des rappels (quand, combien, quel message) ne changent pas : elles restent
// dans rappels-regles.js. Ici, seulement la façon d'envoyer. Testé dans tests.html, et
// copié dans la fonction « envoyer-rappels » par « node scripts/creer-fonction-rappels.js ».

const ID_APPLI = "com.karmaandco.yogavela"; // le même que dans appli/capacitor.config.json

function enBase64Url(donnees) {
    const octets = typeof donnees === "string" ? new TextEncoder().encode(donnees) : new Uint8Array(donnees);
    let texte = "";
    for (const octet of octets) texte += String.fromCharCode(octet);
    return btoa(texte).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Une clé privée au format « PEM » (-----BEGIN PRIVATE KEY-----…) → ses octets.
function octetsDePem(pem) {
    const base64 = String(pem).replace(/-----[^-]+-----/g, "").replace(/\\n|\s/g, "");
    return Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
}

// Un « JWT » : un petit texte signé avec la clé privée, qui prouve qui l'envoie.
async function signerJeton(entete, contenu, pem, algorithme) {
    const cle = await crypto.subtle.importKey("pkcs8", octetsDePem(pem), algorithme.cle, false, ["sign"]);
    const texte = enBase64Url(JSON.stringify(entete)) + "." + enBase64Url(JSON.stringify(contenu));
    const signature = await crypto.subtle.sign(algorithme.signature, cle, new TextEncoder().encode(texte));
    return texte + "." + enBase64Url(signature);
}

// Pour Apple : la clé .p8, son identifiant (Key ID) et celui de l'équipe (Team ID).
function creerJetonApns(reglages, maintenantSecondes) {
    return signerJeton({ alg: "ES256", kid: reglages.idCle }, { iss: reglages.idEquipe, iat: maintenantSecondes }, reglages.cle,
        { cle: { name: "ECDSA", namedCurve: "P-256" }, signature: { name: "ECDSA", hash: "SHA-256" } });
}

// Pour Google : le « compte de service » Firebase (un fichier JSON), échangé contre un accès d'une heure.
function creerDemandeAccesGoogle(compte, maintenantSecondes) {
    return signerJeton({ alg: "RS256", typ: "JWT" }, {
        iss: compte.client_email,
        scope: "https://www.googleapis.com/auth/firebase.messaging",
        aud: "https://oauth2.googleapis.com/token",
        iat: maintenantSecondes,
        exp: maintenantSecondes + 3600,
    }, compte.private_key,
    { cle: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, signature: "RSASSA-PKCS1-v1_5" });
}

// Le message pour Apple. « url » : la page à ouvrir quand on touche la notification.
function messageApns(contenu) {
    return { aps: { alert: { title: contenu.title, body: contenu.body }, sound: "default" }, url: contenu.url };
}

function entetesApns(jeton, contenu, maintenantSecondes) {
    return {
        authorization: "bearer " + jeton,
        "apns-topic": ID_APPLI,
        "apns-push-type": "alert",
        "apns-priority": "5",
        "apns-expiration": String(maintenantSecondes + 6 * 3600), // inutile d'arriver demain
        "apns-collapse-id": contenu.tag,
    };
}

// Le message pour Google.
function messageFcm(jetonAppareil, contenu) {
    return {
        message: {
            token: jetonAppareil,
            notification: { title: contenu.title, body: contenu.body },
            data: { url: contenu.url },
            android: { ttl: "21600s", notification: { tag: contenu.tag } },
        },
    };
}

// La réponse d'Apple ou de Google : « ok », « expire » (on oublie cet appareil) ou « erreur ».
function resultatApns(statut, raison) {
    if (statut === 200) return "ok";
    return statut === 410 || ["BadDeviceToken", "Unregistered", "DeviceTokenNotForTopic"].includes(raison) ? "expire" : "erreur";
}

function resultatFcm(statut, corps) {
    if (statut === 200) return "ok";
    const details = (corps && corps.error && corps.error.details) || [];
    return details.some((d) => d.errorCode === "UNREGISTERED") ? "expire" : "erreur";
}
// ----- Fin de la copie de appli/pont/push-regles.js -----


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

// --- L'appli iPhone : Apple (APNs) ---
let jetonApns: { valeur: string; creeLe: number } | null = null;

async function envoyerApns(abonnement: any, contenu: Record<string, string>): Promise<string> {
    const reglages = { cle: Deno.env.get("APNS_CLE"), idCle: Deno.env.get("APNS_ID_CLE"), idEquipe: Deno.env.get("APNS_ID_EQUIPE") };
    if (!reglages.cle || !reglages.idCle || !reglages.idEquipe) return "ignore";
    const maintenant = Math.floor(Date.now() / 1000);
    // Apple demande de garder le même jeton 20 minutes au moins, 1 heure au plus.
    if (!jetonApns || maintenant - jetonApns.creeLe > 45 * 60) {
        jetonApns = { valeur: await creerJetonApns(reglages, maintenant), creeLe: maintenant };
    }
    let resultat = "erreur";
    // L'appli du magasin (et TestFlight) utilise le premier serveur ; une version
    // d'essai installée depuis Xcode, le second.
    for (const serveurApple of ["api.push.apple.com", "api.sandbox.push.apple.com"]) {
        const reponseApple = await fetch("https://" + serveurApple + "/3/device/" + encodeURIComponent(abonnement.endpoint), {
            method: "POST",
            headers: entetesApns(jetonApns.valeur, contenu, maintenant),
            body: JSON.stringify(messageApns(contenu)),
        });
        const corps = await reponseApple.json().catch(() => ({}));
        resultat = resultatApns(reponseApple.status, corps.reason);
        if (corps.reason !== "BadDeviceToken") break;
    }
    return resultat;
}

// --- L'appli Android : Google (Firebase) ---
let accesGoogle: { valeur: string; finit: number } | null = null;

async function envoyerFcm(abonnement: any, contenu: Record<string, string>): Promise<string> {
    const secret = Deno.env.get("FCM_COMPTE_SERVICE");
    if (!secret) return "ignore";
    const compte = JSON.parse(secret);
    const maintenant = Math.floor(Date.now() / 1000);
    if (!accesGoogle || accesGoogle.finit < maintenant + 60) {
        const acces = await fetch("https://oauth2.googleapis.com/token", {
            method: "POST",
            headers: { "Content-Type": "application/x-www-form-urlencoded" },
            body: new URLSearchParams({
                grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
                assertion: await creerDemandeAccesGoogle(compte, maintenant),
            }),
        });
        if (!acces.ok) return "erreur";
        const recu = await acces.json();
        accesGoogle = { valeur: recu.access_token, finit: maintenant + recu.expires_in };
    }
    const reponseGoogle = await fetch("https://fcm.googleapis.com/v1/projects/" + compte.project_id + "/messages:send", {
        method: "POST",
        headers: { authorization: "Bearer " + accesGoogle.valeur, "Content-Type": "application/json" },
        body: JSON.stringify(messageFcm(abonnement.endpoint, contenu)),
    });
    return resultatFcm(reponseGoogle.status, await reponseGoogle.json().catch(() => ({})));
}

// Envoie une notification à un appareil. Renvoie « ok », « expire », « erreur », ou
// « ignore » (appli pas encore réglée sur le serveur).
async function envoyer(serveur: any, abonnement: any, contenu: Record<string, string>): Promise<string> {
    if (abonnement.type === "apns" || abonnement.type === "fcm") {
        try {
            return abonnement.type === "apns" ? await envoyerApns(abonnement, contenu) : await envoyerFcm(abonnement, contenu);
        } catch (_erreur) {
            return "erreur";
        }
    }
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

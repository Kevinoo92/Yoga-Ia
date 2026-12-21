// Le suivi des erreurs (version 38) : savoir ce qui casse chez les gens, sans service payant
// ni nouveau fournisseur. Une erreur inattendue envoie une courte note TECHNIQUE à notre
// propre base Supabase (fonction signaler_erreur, migration 013) : la version, la page, le
// message, le fichier et le type d'appareil. Jamais de nom, d'email, de compte ni de texte
// écrit par la personne. Les notes identiques sont comptées ensemble.
// Si la migration n'est pas lancée, ou sans réseau : rien ne se passe.
// Chargé en premier sur chaque page, pour voir aussi les erreurs du démarrage.

const ERREURS_PAR_PAGE = 5;

// Ce qui ne vient pas de nous, ou qui n'est pas une panne.
const ERREURS_IGNOREES = /^script error\.?$|ResizeObserver loop|AbortError|NotAllowedError|failed to fetch|networkerror|load failed|network ?error|(chrome|moz|safari-web)-extension/i;

// On retire tout ce qui pourrait désigner quelqu'un : emails, adresses web complètes,
// identifiants, longues suites de chiffres, et le texte entre guillemets.
function nettoyerTexteErreur(texte, longueur = 200) {
    return String(texte || "")
        .replace(/[^\s@"'<>]+@[^\s@"'<>]+/g, "[email]")
        .replace(/https?:\/\/[^\s"')]+/g, (adresse) => adresse.split(/[?#]/)[0].split("/").pop() || "[url]")
        .replace(/"[^"]*"|“[^”]*”/g, "[text]")
        .replace(/\b[A-Za-z0-9_-]{20,}\b/g, "[id]")
        .replace(/\d{5,}/g, "[number]")
        .replace(/\s+/g, " ").trim().slice(0, longueur);
}

function appareilSimple(agent) {
    const systeme = /iPhone|iPad/.test(agent) ? "iOS" : /Android/.test(agent) ? "Android" : /Mac OS/.test(agent) ? "Mac"
        : /Windows/.test(agent) ? "Windows" : "Other";
    const navigateur = /Edg\//.test(agent) ? "Edge" : /Firefox\/|FxiOS/.test(agent) ? "Firefox" : /Chrome\/|CriOS/.test(agent) ? "Chrome"
        : /Safari\//.test(agent) ? "Safari" : "Other";
    return systeme + " " + navigateur;
}

// La note à envoyer, ou null si cette erreur ne nous apprend rien.
function preparerNoteErreur({ message, fichier, ligne, chemin, version, agent }) {
    if (!message || ERREURS_IGNOREES.test(message) || /-extension:/.test(fichier || "")) return null;
    const nomFichier = String(fichier || "").split(/[?#]/)[0].split("/").pop();
    return {
        version: nettoyerTexteErreur(version, 40),
        page: (String(chemin || "").split("/").pop() || "/").slice(0, 40),
        message: nettoyerTexteErreur(message),
        source: nomFichier ? nettoyerTexteErreur(nomFichier, 60) + (ligne ? ":" + ligne : "") : "",
        appareil: appareilSimple(agent || ""),
    };
}

const erreursNotees = new Set();
let suiviErreursCoupe = false;

async function noterErreur(erreur, fichier, ligne) {
    try {
        // Le fichier et la ligne : donnés par le navigateur, sinon lus dans la pile d'appels.
        const pile = !fichier && erreur && erreur.stack ? String(erreur.stack).match(/\/([\w.-]+\.m?js)[^:\s)]*:(\d+)/) : null;
        const version = typeof VERSION_APPLI === "string" ? VERSION_APPLI : "?";
        const note = preparerNoteErreur({
            message: (erreur && erreur.message) || String(erreur || ""),
            fichier: fichier || (pile && pile[1]), ligne: ligne || (pile && pile[2]),
            chemin: window.location.pathname, version, agent: navigator.userAgent,
        });
        if (!note) return;
        const cle = note.message + note.source;
        if (suiviErreursCoupe || erreursNotees.has(cle) || erreursNotees.size >= ERREURS_PAR_PAGE) return;
        erreursNotees.add(cle);
        // Sur l'ordinateur de développement (« dev »), la console suffit.
        if (version === "dev" || typeof SUPABASE_URL !== "string") return;
        const reponse = await fetch(SUPABASE_URL + "/rest/v1/rpc/signaler_erreur", {
            method: "POST", keepalive: true, credentials: "omit",
            headers: { "Content-Type": "application/json", apikey: SUPABASE_CLE_PUBLIQUE },
            body: JSON.stringify(note),
        });
        if (!reponse.ok) suiviErreursCoupe = true;
    } catch (echec) { /* le suivi des erreurs ne doit jamais en créer une */ }
}

window.addEventListener("error", (evenement) => {
    if (evenement.message) noterErreur(evenement.error || evenement.message, evenement.filename, evenement.lineno);
});
window.addEventListener("unhandledrejection", (evenement) => noterErreur(evenement.reason));

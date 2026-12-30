// Le vrai deuxième écran (28 décembre 2026, demande de Kevin) : la télé ou un ordinateur
// ouvre la page tv.html, qui affiche un code à 4 chiffres ; le téléphone tape ce code et se
// relie à elle. Le téléphone filme et calcule tout ; il n'envoie que des données (l'étape,
// le texte à dire, le squelette en nombres, les corrections), JAMAIS d'image.
//
// Le transport : les canaux « Broadcast » de Supabase Realtime (des messages qui passent
// par le serveur sans être enregistrés : aucune table, aucune migration).
// 1. La télé écoute le canal du code (« yogavela-tv-1234 ») ;
// 2. le téléphone y envoie « bonjour » ; la télé répond « accepte » avec un identifiant de
//    séance tiré au hasard (128 bits) et cesse d'écouter le code ;
// 3. ensuite, tout passe sur le canal secret de la séance : deviner le code ne suffit plus.
//
// Ce fichier : les règles, en fonctions pures (testées), partagées par le téléphone
// (ecran-tele.js) et la télé (tv.js).

const LONGUEUR_CODE_TELE = 4;
const PREFIXE_CANAL_TELE = "yogavela-tv-";
const INTERVALLE_ETAT_TELE = 1000;        // ms entre deux états de la séance (au plus)
const INTERVALLE_SQUELETTE_TELE = 200;    // ms entre deux squelettes (5 par seconde)
const PRESENCE_TELE = 5000;               // la télé dit « je suis là » toutes les 5 s
const SILENCE_MAX_TELE = 16000;           // sans nouvelles depuis 16 s : la liaison est perdue
const TAILLE_MAX_MESSAGE_TELE = 20000;    // caractères (un squelette en fait environ 1 000)
const TYPES_MESSAGES_TELE = ["bonjour", "accepte", "etat", "squelette", "voix", "present", "au-revoir", "prete"];
const PARAMETRE_CODE_TELE = "tele";       // seance.html?tele=1234 : l'adresse du QR code

// Un code à 4 chiffres (« 0427 »). hasard : un nombre de 0 à 1 (Math.random, ou un test).
function codeTeleAleatoire(hasard = Math.random()) {
    const n = Math.floor(Math.min(0.9999999, Math.max(0, hasard)) * 10 ** LONGUEUR_CODE_TELE);
    return String(n).padStart(LONGUEUR_CODE_TELE, "0");
}

// Le code tapé par la personne : seulement 4 chiffres (les espaces sont ignorés). Sinon null.
function validerCodeTele(texte) {
    const propre = String(texte || "").replace(/\s+/g, "");
    return new RegExp("^\\d{" + LONGUEUR_CODE_TELE + "}$").test(propre) ? propre : null;
}

function canalCodeTele(code) {
    return PREFIXE_CANAL_TELE + code;
}

// L'identifiant secret de la séance : 32 caractères hexadécimaux (128 bits).
function identifiantSeanceTele(octets) {
    return Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("").slice(0, 32);
}

function canalSeanceTele(identifiant) {
    return PREFIXE_CANAL_TELE + "s-" + identifiant;
}

function identifiantSeanceValide(identifiant) {
    return typeof identifiant === "string" && /^[0-9a-f]{32}$/.test(identifiant);
}

// --- 30 décembre 2026 : sans rien taper ---
// 1. Le QR code de la télé mène à Practice avec le code dans l'adresse (seance.html?tele=1234) :
//    le téléphone qui le scanne se relie tout seul.
function adresseQrTele(origine, code) {
    if (!validerCodeTele(code)) return null;
    return String(origine || "").replace(/\/+$/, "") + "/seance.html?" + PARAMETRE_CODE_TELE + "=" + code;
}

// Le code lu dans l'adresse de la page (« ?tele=1234 »), ou null.
function codeTeleDansAdresse(recherche) {
    const valeur = new URLSearchParams(String(recherche || "")).get(PARAMETRE_CODE_TELE);
    return validerCodeTele(valeur);
}

// 2. Le même compte sur la télé et le téléphone : un secret de 128 bits, gardé avec le compte
//    (user_metadata.tele de Supabase Auth, lisible seulement par ce compte), donne un canal
//    que seuls ses appareils connaissent. La télé y dit « prete », le téléphone « bonjour »,
//    et la suite est la même qu'avec le code.
function secretTeleValide(secret) {
    return identifiantSeanceValide(secret);
}

function canalCompteTele(secret) {
    return secretTeleValide(secret) ? PREFIXE_CANAL_TELE + "c-" + secret : null;
}

// 3. Le téléphone se souvient de la télé, même sans compte : chaque télé a sa clé (128 bits,
//    gardée dans son navigateur), qu'elle donne au téléphone avec « accepte ». Le téléphone
//    garde les clés de ses 3 dernières télés (dans son navigateur) ; la fois suivante, il les
//    attend sur leur canal, comme pour le compte.
const TELES_CONNUES_MAX = 3;

function canalMemoireTele(cle) {
    return secretTeleValide(cle) ? PREFIXE_CANAL_TELE + "m-" + cle : null;
}

// La liste des télés connues, la dernière en premier, sans doublon ni clé abîmée.
function ajouterTeleConnue(liste, cle) {
    const propres = (Array.isArray(liste) ? liste : []).filter((c) => secretTeleValide(c) && c !== cle);
    return (secretTeleValide(cle) ? [cle, ...propres] : propres).slice(0, TELES_CONNUES_MAX);
}

// Envoyer seulement si le dernier envoi est assez ancien (le temps est passé en paramètre).
function peutEnvoyerTele(dernier, maintenant, intervalle) {
    return maintenant - dernier >= intervalle;
}

const arrondi3 = (n) => Math.round(Number(n) * 1000) / 1000;

// Le squelette en nombres : pour chaque point, x, y (de 0 à 1) et la visibilité, arrondis.
// Jamais d'image : seulement ces nombres.
function compacterPointsTele(points) {
    if (!Array.isArray(points)) return null;
    return points.map((p) => [arrondi3(p.x), arrondi3(p.y), arrondi3(p.visibility ?? 1)]);
}

function decompacterPointsTele(liste) {
    if (!Array.isArray(liste)) return null;
    return liste.map((p) => ({ x: p[0], y: p[1], visibility: p[2] }));
}

// Les corrections (résultats des règles d'alignement), sans rien de plus que le dessin
// n'en a besoin : la règle, l'angle, le sommet, le statut.
function compacterResultatsTele(resultats) {
    return (resultats || []).map((r) => ({
        regle: r.regle ? { mesure: r.regle.mesure, min: r.regle.min, max: r.regle.max } : null,
        angle: typeof r.angle === "number" ? Math.round(r.angle) : undefined,
        sommet: r.sommet,
        statut: r.statut,
        habituel: Boolean(r.habituel),
    }));
}

// La télé ne croit pas n'importe quel message : un type connu, une taille raisonnable, et
// pour le squelette, des nombres de -1 à 2 seulement.
function validerMessageTele(type, contenu) {
    if (!TYPES_MESSAGES_TELE.includes(type)) return false;
    let texte;
    try {
        texte = JSON.stringify(contenu ?? null);
    } catch (erreur) {
        return false;
    }
    if (texte.length > TAILLE_MAX_MESSAGE_TELE) return false;
    if (type === "squelette" && contenu && contenu.points) {
        if (!Array.isArray(contenu.points) || contenu.points.length > 40) return false;
        const nombreOk = (n) => typeof n === "number" && Number.isFinite(n) && n >= -1 && n <= 2;
        if (!contenu.points.every((p) => Array.isArray(p) && p.length === 3 && p.every(nombreOk))) return false;
    }
    if (type === "voix" && (!contenu || typeof contenu.texte !== "string" || contenu.texte.length > 1500)) return false;
    if (type === "accepte" && !identifiantSeanceValide(contenu && contenu.seance)) return false;
    if (type === "accepte" && contenu.cle !== undefined && !secretTeleValide(contenu.cle)) return false;
    return true;
}

// Le temps qu'il faut pour dire un texte (environ 2,6 mots par seconde, plus une marge) :
// le téléphone ne parle plus lui-même, il attend ce temps-là avant la phrase suivante.
function secondesVoixTele(texte) {
    const mots = String(texte || "").split(/\s+/).filter(Boolean).length;
    return mots / 2.6 + 0.8;
}

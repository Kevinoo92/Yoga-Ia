// Version 41 : une vraie voix enregistrée, pour les phrases fixes (idée du comparatif).
//
// Les phrases que l'appli dit souvent (noms des postures, « Inhale », conseils, coach,
// relaxation…) sont enregistrées UNE fois en fichiers audio par scripts/creer-voix.js, chez un
// fournisseur de voix choisi par Kevin. Chaque phrase a son fichier, nommé d'après son texte
// (cleFichierVoix). La liste des fichiers prêts est dans voix/<langue>/catalogue.js.
// Deux voix (choix de Kevin, 22 décembre 2026) : la voix suit le personnage choisi dans Practice,
// « femme » (Sage chez OpenAI) ou « homme » (Ballad) ; chacune a deux tons (V42), donc ses
// dossiers voix/<langue>/<personnage>-doux/ et voix/<langue>/<personnage>-dynamique/.
//
// Quand la voix doit dire un texte : on le coupe en phrases ; si TOUTES ont leur fichier, on les
// joue à la suite ; sinon on garde la voix du téléphone pour tout le texte (jamais deux voix
// mélangées dans une même annonce). Tant que le catalogue est vide, rien ne change.

// --- Les règles (fonctions pures, testées ; aussi utilisées par scripts/creer-voix.js) ---

// Une phrase « propre » : espaces simplifiés, sans point final (« Inhale. » = « Inhale »).
function normaliserPhraseVoix(phrase) {
    return String(phrase || "").replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "");
}

// Un texte → ses phrases (coupé après . ! ? suivis d'un espace, jamais au milieu de « 1.5 »).
function decouperPhrasesVoix(texte) {
    return String(texte || "")
        .split(/(?<=[.!?])\s+(?=\S)/)
        .map(normaliserPhraseVoix)
        .filter(Boolean);
}

// Le nom du fichier d'une phrase : FNV-1a sur 32 bits, en hexadécimal (8 caractères).
// Le même texte donne toujours le même nom ; un texte changé demande un nouveau fichier.
function cleFichierVoix(phrase) {
    let empreinte = 0x811c9dc5;
    for (const caractere of normaliserPhraseVoix(phrase)) {
        empreinte ^= caractere.codePointAt(0);
        empreinte = Math.imul(empreinte, 0x01000193) >>> 0;
    }
    return empreinte.toString(16).padStart(8, "0");
}

// La liste des fichiers d'une voix : { cle: 1 } (vide si cette voix n'est pas enregistrée).
function fichiersDeLaVoix(catalogue, personnage) {
    return (catalogue && catalogue.voix && catalogue.voix[personnage]) || {};
}

// Version 42 (demande de Kevin) : deux tons par voix, selon le style du flow.
// « doux » : Hatha, Yin, relaxation ; « dynamique » : Vinyasa, Ashtanga.
const TONS_VOIX = ["doux", "dynamique"];

function tonPourStyle(style) {
    return style === "vinyasa" || style === "ashtanga" ? "dynamique" : "doux";
}

// V42 : le ton peut aussi se choisir dans Practice (liste « Tone ») : « auto » suit le style du flow,
// « doux » ou « dynamique » passe avant lui, pour tous les flows.
const REGLAGES_TON_VOIX = ["auto", "doux", "dynamique"];
function validerReglageTon(valeur) {
    return REGLAGES_TON_VOIX.includes(valeur) ? valeur : "auto";
}
function tonEffectif(reglage, tonDuStyle) {
    const choisi = validerReglageTon(reglage);
    return choisi === "auto" ? (tonDuStyle === "dynamique" ? "dynamique" : "doux") : choisi;
}

// Les fichiers à jouer pour ce texte, ou null s'il en manque un seul.
// personnage : « femme » ou « homme » (le personnage choisi dans Practice) ; ton : « doux » ou
// « dynamique ». Si une phrase manque dans ce ton, on essaie tout le texte dans l'autre ton
// (la relaxation n'existe qu'en ton doux) : jamais deux tons ni deux voix dans une annonce.
function fichiersPourTexte(texte, catalogue, personnage = "femme", ton = "doux") {
    if (!catalogue) return null;
    const phrases = decouperPhrasesVoix(texte);
    if (!phrases.length) return null;
    const ordre = [ton, ...TONS_VOIX.filter((autre) => autre !== ton)];
    for (const essai of ordre) {
        const dossier = personnage + "-" + essai;
        const prets = fichiersDeLaVoix(catalogue, dossier);
        const cles = phrases.map(cleFichierVoix);
        if (cles.length && cles.every((cle) => prets[cle])) {
            return cles.map((cle) => "voix/" + catalogue.langue + "/" + dossier + "/" + cle + "." + (catalogue.format || "m4a"));
        }
    }
    return null;
}

function catalogueVoixPret(catalogue, personnage = "femme") {
    return TONS_VOIX.some((ton) => Object.keys(fichiersDeLaVoix(catalogue, personnage + "-" + ton)).length > 0);
}

// --- La lecture (dans la page) ---

const lecteurVoixHumaine = {
    audio: null,
    file: [],
    enCours: false,
};

function voixHumaineOccupee() {
    return lecteurVoixHumaine.enCours;
}

function arreterVoixHumaine() {
    lecteurVoixHumaine.file = [];
    lecteurVoixHumaine.enCours = false;
    if (lecteurVoixHumaine.audio) {
        lecteurVoixHumaine.audio.pause();
        lecteurVoixHumaine.audio.onended = null;
        lecteurVoixHumaine.audio.onerror = null;
    }
}

// Version 43 : dans l'appli iPhone / Android, les fichiers de voix ne sont pas rangés dans
// l'appli (près de 250 Mo : trop lourd pour Google Play, limité à 200 Mo) ; ils viennent du
// site, au moment où la phrase est dite. Sans réseau, la voix du téléphone prend le relais.
function adresseFichierVoix(chemin, dansLAppli, site) {
    if (!dansLAppli || !site || /^https?:/.test(chemin)) return chemin;
    return site.replace(/\/?$/, "/") + chemin.replace(/^\.?\//, "");
}

// Joue les fichiers ; si l'un d'eux ne se charge pas, la voix du téléphone dit le texte.
function jouerVoixHumaine(fichiers, texte, secours) {
    arreterVoixHumaine();
    if (!lecteurVoixHumaine.audio) lecteurVoixHumaine.audio = new Audio();
    const audio = lecteurVoixHumaine.audio;
    lecteurVoixHumaine.file = fichiers.slice();
    lecteurVoixHumaine.enCours = true;
    const suivant = () => {
        const fichier = lecteurVoixHumaine.file.shift();
        if (!fichier) {
            lecteurVoixHumaine.enCours = false;
            return;
        }
        audio.src = adresseFichierVoix(fichier,
            typeof dansAppli === "function" && dansAppli(),
            typeof ADRESSE_SITE === "string" ? ADRESSE_SITE : "");
        audio.play().catch(() => echec());
    };
    const echec = () => {
        arreterVoixHumaine();
        if (secours) secours(texte);
    };
    audio.onended = suivant;
    audio.onerror = echec;
    suivant();
}

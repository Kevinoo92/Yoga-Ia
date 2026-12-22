// « Alignment Check-up » (version 35, idée de Kevin) : 3 ou 4 postures à la suite devant
// la caméra, 30 secondes chacune, puis un récapitulatif.
//
// Ce fichier contient les règles, en fonctions « pures » (testées) : elles ne touchent ni
// à la page, ni à la caméra, ni à l'horloge. La page est dans circuit.js.

const REGLAGES_CIRCUIT = {
    NOMBRES: [3, 4],     // le nombre de postures, au choix
    NOMBRE: 4,           // par défaut
    TENUE: 30,           // secondes par posture
    PREPARATION: 8,      // au moins 8 secondes pour se mettre en place
    STABLE: 1,           // bien placé pendant 1 seconde : la tenue commence
    AIDE: 25,            // toujours pas bien vu après 25 secondes : on explique quoi faire
    CHANGEMENT_COTE: 5,  // après « Switch sides », 5 secondes sans mesurer
    TENUE_MIN: 5,        // seulement des postures qui se tiennent (5 respirations ou plus)
};

// Des postures de repos ou trop simples : rien d'utile à corriger pendant 30 secondes.
const HORS_CIRCUIT = ["samasthiti", "balasana", "sukhasana", "viparita-karani"]; // viparita-karani : il faut un mur

const ORDRE_NIVEAUX_CIRCUIT = ["Beginner", "Intermediate", "Advanced"];
const ORDRE_POSITIONS_CIRCUIT = ["Standing", "Floor", "Seated"]; // debout d'abord, puis au sol

// --- Choisir les postures ---

// Les postures possibles pour ce niveau : des règles d'alignement, jamais experte ni à
// risque, et rien qui demande de la prudence pour une zone à ménager.
function posturesPourCircuit(niveau, zones = []) {
    const plafond = Math.max(0, ORDRE_NIVEAUX_CIRCUIT.indexOf(niveau)); // sans profil : débutant
    return POSTURES.filter((p) => Array.isArray(p.alignement) && p.alignement.length > 0 &&
        !jamaisProposee(p) && !p.dynamique && p.tenue >= REGLAGES_CIRCUIT.TENUE_MIN &&
        !HORS_CIRCUIT.includes(p.id) &&
        ORDRE_NIVEAUX_CIRCUIT.indexOf(p.niveau) <= plafond &&
        zonesAMenagerPour(p, zones).length === 0);
}

function familleCircuit(posture) {
    const famille = FAMILLES_POSTURES.find((f) => f.postures.includes(posture.id));
    return famille ? famille.nom : posture.id;
}

function melanger(liste, hasard) {
    const copie = [...liste];
    for (let i = copie.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [copie[i], copie[j]] = [copie[j], copie[i]];
    }
    return copie;
}

// Compose un circuit. tendances : celles de toutesLesTendances (historique-alignement.js).
// hasard : Math.random, ou une fonction fixe dans les tests.
// - toutes les postures se filment du même côté : le téléphone ne bouge pas ;
// - 2 postures au plus où la personne a un point habituel ;
// - puis des postures de son niveau, de familles différentes.
// Renvoie { vue, postures, habituelles (les ids) } ; postures est vide si le choix est trop petit.
function composerCircuit({ niveau = null, zones = [], tendances = [], nombre = REGLAGES_CIRCUIT.NOMBRE, hasard = Math.random } = {}) {
    const possibles = posturesPourCircuit(niveau, zones);
    const avecHabitude = new Set(tendances.filter((t) => t.defaut).map((t) => t.posture));
    const minimum = Math.min(...REGLAGES_CIRCUIT.NOMBRES);

    // Sans répéter une famille (Chaise et Chaise…), combien de postures par vue ?
    const parVue = ["profil", "face"].map((vue) => {
        const postures = possibles.filter((p) => vueCameraPour(p) === vue);
        return { vue, postures, familles: new Set(postures.map(familleCircuit)).size };
    }).filter((v) => v.familles >= minimum);
    if (parVue.length === 0) return { vue: null, postures: [], habituelles: [] };
    const habitudes = (v) => v.postures.filter((p) => avecHabitude.has(p.id)).length;
    const avec = parVue.filter((v) => habitudes(v) > 0);
    const choix = avec.length > 0 ? avec : parVue;
    const { vue, postures } = choix[Math.floor(hasard() * choix.length)];

    const choisies = [];
    const prendre = (liste, maximum) => {
        for (const posture of liste) {
            if (choisies.length >= maximum) return;
            if (choisies.some((p) => familleCircuit(p) === familleCircuit(posture))) continue;
            choisies.push(posture);
        }
    };
    const melangees = melanger(postures, hasard);
    prendre(melangees.filter((p) => avecHabitude.has(p.id)), Math.min(2, nombre));
    const habituelles = choisies.map((p) => p.id);
    // Au moins la moitié du circuit au niveau de la personne, si possible.
    prendre(melangees.filter((p) => p.niveau === niveau), Math.max(choisies.length, Math.ceil(nombre / 2)));
    prendre(melangees, nombre);

    choisies.sort((a, b) => ORDRE_POSITIONS_CIRCUIT.indexOf(a.position) - ORDRE_POSITIONS_CIRCUIT.indexOf(b.position));
    return { vue, postures: choisies, habituelles };
}

// --- Le déroulé ---
// etat : { index, phase ("preparation", "tenue" ou "fini"), temps, stable, cote, sansMesure, aideDite }

function creerEtatCircuit() {
    return { index: 0, phase: "preparation", temps: 0, stable: 0, cote: null, sansMesure: 0, aideDite: false };
}

function commencerPreparation(etat, index) {
    Object.assign(etat, creerEtatCircuit(), { index });
}

function commencerTenueCircuit(etat, posture) {
    Object.assign(etat, { phase: "tenue", temps: 0, cote: posture.deuxCotes ? "R" : null, sansMesure: 0 });
}

// Passe à la posture suivante, ou termine. Renvoie l'événement.
function postureSuivanteCircuit(etat, postures) {
    if (etat.index + 1 < postures.length) {
        commencerPreparation(etat, etat.index + 1);
        return "preparation";
    }
    etat.phase = "fini";
    return "fini";
}

// À appeler régulièrement. secondes : le temps passé ; vu : la caméra voit la personne ;
// bienPlace : tout le corps est là, du bon côté. Le temps d'une tenue s'arrête si on sort
// de l'image. Renvoie la liste des événements : "aide", "tenue", "cote", "fin-posture",
// "preparation", "fini".
function avancerCircuit(etat, postures, secondes, { vu, bienPlace }) {
    const evenements = [];
    const posture = postures[etat.index];
    if (etat.phase === "preparation") {
        etat.temps += secondes;
        etat.stable = bienPlace ? etat.stable + secondes : 0;
        if (etat.temps >= REGLAGES_CIRCUIT.PREPARATION && etat.stable >= REGLAGES_CIRCUIT.STABLE) {
            commencerTenueCircuit(etat, posture);
            evenements.push("tenue");
        } else if (etat.temps >= REGLAGES_CIRCUIT.AIDE && !etat.aideDite) {
            etat.aideDite = true;
            evenements.push("aide");
        }
    } else if (etat.phase === "tenue" && vu) {
        etat.temps += secondes;
        etat.sansMesure = Math.max(0, etat.sansMesure - secondes);
        if (etat.cote === "R" && etat.temps >= REGLAGES_CIRCUIT.TENUE / 2) {
            etat.cote = "L";
            etat.sansMesure = REGLAGES_CIRCUIT.CHANGEMENT_COTE;
            evenements.push("cote");
        }
        if (etat.temps >= REGLAGES_CIRCUIT.TENUE) {
            evenements.push("fin-posture", postureSuivanteCircuit(etat, postures));
        }
    }
    return evenements;
}

// Mesure-t-on l'alignement à cet instant ? (Pas pendant qu'on s'installe ou qu'on change de côté.)
function mesureEnCoursCircuit(etat) {
    return etat.phase === "tenue" && etat.sansMesure <= 0;
}

// --- Le récapitulatif ---
// mesures : { idPosture: [{ regles: [{ mesure, angle }], note }] } ; notesAvant : { idPosture: 72 }.
// Renvoie { lignes: [{ posture, note, avant, point }], moyenne, priorite, meilleure } :
// point = la règle la moins souvent dans sa zone ({ message, partOk }), ou null si tout va bien ;
// priorite = la ligne à travailler en premier ; meilleure = celle qui a la meilleure note.
function bilanCircuit(postures, mesures, notesAvant = {}) {
    const lignes = postures.map((posture) => {
        const trace = resumerVerification(posture, mesures[posture.id] || [], 0, "circuit");
        if (!trace) return { posture, note: null, avant: null, point: null, mesuree: false };
        const pire = trace.regles.filter((r) => r.sens !== null).sort((a, b) => a.partOk - b.partOk)[0];
        return {
            posture,
            note: trace.note,
            avant: typeof notesAvant[posture.id] === "number" ? notesAvant[posture.id] : null,
            point: pire ? { mesure: pire.mesure, message: messageDefaut(posture, pire.mesure, pire.sens), partOk: pire.partOk } : null,
            mesuree: true,
        };
    });
    const notees = lignes.filter((l) => typeof l.note === "number");
    const aTravailler = lignes.filter((l) => l.point);
    const plusPetit = (liste, valeur) => liste.reduce((a, b) => (valeur(b) < valeur(a) ? b : a), liste[0]);
    return {
        lignes,
        moyenne: notees.length ? Math.round(notees.reduce((s, l) => s + l.note, 0) / notees.length) : null,
        priorite: aTravailler.length ? plusPetit(aTravailler, (l) => l.point.partOk) : null,
        meilleure: notees.length > 1 ? plusPetit(notees, (l) => -l.note) : null,
    };
}

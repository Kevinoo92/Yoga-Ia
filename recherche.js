// La recherche de postures (page Poses), en fonctions « pures » (testées dans tests.js).
//
// Elle cherche dans le nom anglais, le nom sanskrit, les catégories, le niveau,
// les parties du corps (« zones ») et les bienfaits. Elle comprend quelques mots
// de tous les jours (« back » → la colonne, « legs » → les ischios et les genoux),
// et, si rien ne correspond, elle propose le mot le plus proche (« warior » → Warrior).

// Les mots courants → les mots de nos données (les zones sont dans ZONES, donnees.js).
const SYNONYMES_RECHERCHE = {
    back: ["spine", "backbend"],
    spine: ["spine"],
    legs: ["hamstrings", "knees"],
    leg: ["hamstrings", "knees"],
    belly: ["core"],
    abs: ["core"],
    stomach: ["core"],
    tummy: ["core"],
    arms: ["shoulders", "wrists"],
    arm: ["shoulders", "wrists"],
    hands: ["wrists"],
    hip: ["hips"],
    shoulder: ["shoulders"],
    knee: ["knees"],
    wrist: ["wrists"],
    hamstring: ["hamstrings"],
    relax: ["relax", "calm", "rest"],
    calm: ["calm", "relax", "rest"],
    sleep: ["calm", "relax", "rest"],
    stress: ["calm", "relax"],
    strength: ["strength", "strong", "core"],
    strong: ["strength", "strong"],
    upside: ["inversion"],
    // V42 : les noms Yin des postures (Butterfly, Dragon, Swan…).
    butterfly: ["bound angle"],
    dragon: ["equestrian lunge", "low lunge"],
    swan: ["pigeon"],
    caterpillar: ["seated forward bend"],
    shoelace: ["cow face"],
    saddle: ["reclining hero"],
    square: ["fire log"],
    dragonfly: ["wide-angle seated"],
    melting: ["puppy"],
    seal: ["sphinx", "cobra"],
    snail: ["plow"],
};

// Ces mots ne disent rien sur la posture : on les ignore (« a pose for my back » → « back »).
const MOTS_VIDES_RECHERCHE = ["a", "an", "the", "for", "my", "and", "to", "of", "with", "pose", "poses", "yoga", "posture", "asana", "pain", "sore", "tight", "stiff"];

// Minuscules et sans accents : « Śavāsana » et « savasana » se ressemblent.
function normaliserTexte(texte) {
    return String(texte || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "");
}

// Tout le texte où l'on cherche, pour une posture.
function texteRecherchePosture(posture) {
    return normaliserTexte([
        posture.nom, posture.nomSanskrit, posture.niveau, posture.position,
        ...(posture.types || []), ...(posture.zones || []), ...(posture.bienfaits || []),
        posture.dynamique ? "dynamic" : "static",
    ].join(" "));
}

// Les mots utiles de la recherche.
function motsRecherche(texte) {
    return normaliserTexte(texte).split(/[^a-z0-9-]+/)
        .filter((mot) => mot.length >= 2 && !MOTS_VIDES_RECHERCHE.includes(mot));
}

// Un mot correspond si lui-même, ou un de ses synonymes, est dans le texte de la posture.
function motCorrespond(mot, texte) {
    return [mot, ...(SYNONYMES_RECHERCHE[mot] || [])].some((variante) => texte.includes(variante));
}

// Renvoie les postures qui correspondent à la recherche.
// Tous les mots doivent correspondre ; si aucune posture n'a tous les mots,
// on garde celles qui en ont au moins un (« hips and back » trouve les deux).
function rechercherPostures(postures, texte) {
    const mots = motsRecherche(texte);
    if (mots.length === 0) return postures;
    // Version 30 : les postures qui ont un de ces mots dans leur nom d'abord, et celles à risque
    // en dernier. Un besoin (« sleep », « back ») n'est pas un nom : sinon « sleep » montrait
    // d'abord Yogi's Sleep, une posture extrême. (sort garde l'ordre des autres.)
    const motsDeNom = mots.filter((mot) => !SYNONYMES_RECHERCHE[mot]);
    const rang = (posture) => {
        const nom = normaliserTexte(posture.nom + " " + posture.nomSanskrit);
        if (motsDeNom.some((mot) => nom.includes(mot))) return 0;
        return jamaisProposee(posture) ? 2 : 1;
    };
    const trier = (liste) => [...liste].sort((a, b) => rang(a) - rang(b));
    const textes = postures.map(texteRecherchePosture);
    const tous = postures.filter((posture, i) => mots.every((mot) => motCorrespond(mot, textes[i])));
    if (tous.length > 0 || mots.length === 1) return trier(tous);
    return trier(postures.filter((posture, i) => mots.some((mot) => motCorrespond(mot, textes[i]))));
}

// Le nombre de lettres à changer pour passer d'un mot à l'autre (« distance d'édition »).
// « warior » → « warrior » : 1 (une lettre ajoutée).
function distanceEdition(a, b) {
    const ligne = Array.from({ length: b.length + 1 }, (_, j) => j);
    for (let i = 1; i <= a.length; i++) {
        let diagonale = ligne[0];
        ligne[0] = i;
        for (let j = 1; j <= b.length; j++) {
            const avant = ligne[j];
            ligne[j] = Math.min(ligne[j] + 1, ligne[j - 1] + 1, diagonale + (a[i - 1] === b[j - 1] ? 0 : 1));
            diagonale = avant;
        }
    }
    return ligne[b.length];
}

// Quand rien ne correspond : le mot connu le plus proche de ce qui a été tapé
// (dans les noms, les catégories et les zones), ou null s'il n'y en a pas d'assez proche.
function suggestionRecherche(texte, postures) {
    const mots = motsRecherche(texte);
    if (mots.length === 0) return null;
    const connus = new Set();
    for (const posture of postures) {
        for (const morceau of [posture.nom, posture.nomSanskrit, ...(posture.types || []), ...(posture.zones || [])]) {
            for (const mot of normaliserTexte(morceau).split(/[^a-z0-9]+/)) {
                if (mot.length >= 4) connus.add(mot);
            }
        }
    }
    let meilleure = null;
    let distanceMin = Infinity;
    for (const mot of mots) {
        if (mot.length < 3) continue;
        const permis = mot.length <= 5 ? 1 : 2; // un mot court : une seule faute permise
        for (const connu of connus) {
            const distance = distanceEdition(mot, connu);
            if (distance > 0 && distance <= permis && distance < distanceMin) {
                distanceMin = distance;
                meilleure = connu;
            }
        }
    }
    return meilleure ? meilleure.charAt(0).toUpperCase() + meilleure.slice(1) : null;
}

// Calcule les angles du corps à partir des 33 points de MediaPipe,
// puis les compare aux angles attendus de la posture choisie.

// Les numéros des points MediaPipe dont on a besoin.
// (Les numéros 1 à 10 sont sur le visage : on ne s'en sert pas.)
const POINTS = {
    nez: 0,
    epauleGauche: 11, epauleDroite: 12,
    coudeGauche: 13, coudeDroit: 14,
    poignetGauche: 15, poignetDroit: 16,
    hancheGauche: 23, hancheDroite: 24,
    genouGauche: 25, genouDroit: 26,
    chevilleGauche: 27, chevilleDroite: 28,
    talonGauche: 29, talonDroit: 30,
    piedGauche: 31, piedDroit: 32,
};

// Les « os » du corps, sans le visage.
const CONNEXIONS_CORPS = [
    [11, 12], [11, 13], [13, 15], [12, 14], [14, 16],
    [11, 23], [12, 24], [23, 24],
    [23, 25], [25, 27], [27, 29], [29, 31], [27, 31],
    [24, 26], [26, 28], [28, 30], [30, 32], [28, 32],
];

// En dessous de cette note, on considère qu'un point n'est pas assez visible.
const VISIBILITE_MINIMUM = 0.5;

function estVisible(point) {
    return point !== undefined && (point.visibility ?? 1) >= VISIBILITE_MINIMUM;
}

// V42 : « se taire plutôt que se tromper ». Pour CORRIGER, on demande plus : chaque point
// d'une mesure doit être vu avec au moins cette note. Entre 0,5 et 0,65, la caméra devine
// plus qu'elle ne voit (un bras caché derrière le corps, une jambe repliée) : la règle est
// alors « invisible » (ni dite par le coach, ni comptée dans la note).
const VISIBILITE_CORRECTION = 0.65;

function visibilite(point) {
    return point === undefined ? 0 : (point.visibility ?? 1);
}

// L'angle au point B, formé par les segments B→A et B→C, en degrés.
// Exemple : hanche (A), genou (B), cheville (C) donne l'angle du genou.
// « largeur » et « hauteur » corrigent les proportions de l'image.
function calculerAngle(a, b, c, largeur = 1, hauteur = 1) {
    const angleBA = Math.atan2((a.y - b.y) * hauteur, (a.x - b.x) * largeur);
    const angleBC = Math.atan2((c.y - b.y) * hauteur, (c.x - b.x) * largeur);
    let degres = Math.abs((angleBA - angleBC) * 180 / Math.PI);
    if (degres > 180) {
        degres = 360 - degres;
    }
    return degres;
}

// Mesure un angle d'un côté du corps. Renvoie null si un point est caché.
function angleCote(points, indexA, indexB, indexC, largeur, hauteur) {
    const a = points[indexA], b = points[indexB], c = points[indexC];
    if (!estVisible(a) || !estVisible(b) || !estVisible(c)) {
        return null;
    }
    return {
        angle: calculerAngle(a, b, c, largeur, hauteur),
        sommet: indexB,
        visibilite: (a.visibility ?? 1) + (b.visibility ?? 1) + (c.visibility ?? 1),
        visibiliteMin: Math.min(visibilite(a), visibilite(b), visibilite(c)),
    };
}

// De profil, on garde le côté le mieux vu par la caméra.
function meilleurCote(gauche, droite) {
    if (gauche === null) return droite;
    if (droite === null) return gauche;
    return gauche.visibilite >= droite.visibilite ? gauche : droite;
}

// Toutes les mesures possibles. Chacune renvoie { angle, sommet } ou null.
const P = POINTS;
const MESURES = {
    genou: (pts, l, h) => meilleurCote(
        angleCote(pts, P.hancheGauche, P.genouGauche, P.chevilleGauche, l, h),
        angleCote(pts, P.hancheDroite, P.genouDroit, P.chevilleDroite, l, h)),
    hanche: (pts, l, h) => meilleurCote(
        angleCote(pts, P.epauleGauche, P.hancheGauche, P.genouGauche, l, h),
        angleCote(pts, P.epauleDroite, P.hancheDroite, P.genouDroit, l, h)),
    coude: (pts, l, h) => meilleurCote(
        angleCote(pts, P.epauleGauche, P.coudeGauche, P.poignetGauche, l, h),
        angleCote(pts, P.epauleDroite, P.coudeDroit, P.poignetDroit, l, h)),
    epaule: (pts, l, h) => meilleurCote(
        angleCote(pts, P.hancheGauche, P.epauleGauche, P.coudeGauche, l, h),
        angleCote(pts, P.hancheDroite, P.epauleDroite, P.coudeDroit, l, h)),
    // Pour le Guerrier : le genou le plus plié (devant) et le plus tendu (derrière).
    genouLePlusPlie: (pts, l, h) => lesDeuxGenoux(pts, l, h, "min"),
    genouLePlusTendu: (pts, l, h) => lesDeuxGenoux(pts, l, h, "max"),
    // --- Version 21 : des mesures par rapport au sol (la verticale de l'image) ---
    // Le buste : 0° = droit, 90° = parallèle au sol, 180° = tête en bas.
    buste: (pts, l, h) => inclinaisonBuste(pts, l, h),
    // Les bras : 0° = parallèles au sol (Guerrier 2), 90° = verticaux. Le bras le moins bien placé.
    brasHorizontaux: (pts, l, h) => brasParRapportAuSol(pts, l, h, "horizontal"),
    // Les bras : 0° = verticaux, vers le ciel ou vers le sol (Triangle, planche).
    brasVerticaux: (pts, l, h) => brasParRapportAuSol(pts, l, h, "vertical"),
    // Le tibia de la jambe pliée : 0° = vertical, le genou juste au-dessus de la cheville.
    tibiaAvant: (pts, l, h) => tibiaDeLaJambePliee(pts, l, h),
    // De face : les épaules et les hanches à la même hauteur (0° = bien à niveau).
    epaulesNiveau: (pts, l, h) => penteLigne(pts, P.epauleGauche, P.epauleDroite, l, h),
    hanchesNiveau: (pts, l, h) => penteLigne(pts, P.hancheGauche, P.hancheDroite, l, h),
};

// L'angle (0 à 180°) entre le segment a → b et la verticale vers le haut.
function angleAvecVerticale(a, b, largeur, hauteur) {
    const dx = (b.x - a.x) * largeur;
    const dy = (b.y - a.y) * hauteur;
    // Dans une image, y augmente vers le bas : « vers le haut » = dy négatif.
    return Math.atan2(Math.abs(dx), -dy) * 180 / Math.PI;
}

// Le milieu de deux points visibles (ou le seul visible, ou null).
function milieuVisible(a, b) {
    const va = estVisible(a), vb = estVisible(b);
    if (va && vb) return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
    if (va) return a;
    if (vb) return b;
    return null;
}

function inclinaisonBuste(pts, l, h) {
    const epaules = milieuVisible(pts[P.epauleGauche], pts[P.epauleDroite]);
    const hanches = milieuVisible(pts[P.hancheGauche], pts[P.hancheDroite]);
    if (epaules === null || hanches === null) return null;
    const vues = [P.epauleGauche, P.epauleDroite, P.hancheGauche, P.hancheDroite].map((i) => pts[i]).filter(estVisible);
    return { angle: angleAvecVerticale(hanches, epaules, l, h), sommet: P.hancheGauche, visibiliteMin: Math.min(...vues.map(visibilite)) };
}

function brasParRapportAuSol(pts, l, h, reference) {
    const bras = [[P.epauleGauche, P.poignetGauche], [P.epauleDroite, P.poignetDroit]]
        .filter(([epaule, poignet]) => estVisible(pts[epaule]) && estVisible(pts[poignet]))
        .map(([epaule, poignet]) => {
            const verticale = angleAvecVerticale(pts[epaule], pts[poignet], l, h);
            // 0 à 90° : l'écart avec la verticale (vers le haut ou vers le bas).
            const ecartVerticale = Math.min(verticale, 180 - verticale);
            return { angle: reference === "vertical" ? ecartVerticale : 90 - ecartVerticale, sommet: epaule,
                visibiliteMin: Math.min(visibilite(pts[epaule]), visibilite(pts[poignet])) };
        });
    if (bras.length === 0) return null;
    // Un bras bien vu suffit : on ne juge pas un bras que la caméra devine.
    const bienVus = bras.filter((b) => b.visibiliteMin >= VISIBILITE_CORRECTION);
    return (bienVus.length ? bienVus : bras).reduce((pire, b) => (b.angle > pire.angle ? b : pire));
}

function tibiaDeLaJambePliee(pts, l, h) {
    const plie = lesDeuxGenoux(pts, l, h, "min") || meilleurCote(
        angleCote(pts, P.hancheGauche, P.genouGauche, P.chevilleGauche, l, h),
        angleCote(pts, P.hancheDroite, P.genouDroit, P.chevilleDroite, l, h));
    if (plie === null) return null;
    const cheville = plie.sommet === P.genouGauche ? P.chevilleGauche : P.chevilleDroite;
    const verticale = angleAvecVerticale(pts[cheville], pts[plie.sommet], l, h);
    return { angle: verticale, sommet: plie.sommet, visibiliteMin: Math.min(plie.visibiliteMin ?? 1, visibilite(pts[cheville])) };
}

function penteLigne(pts, indexA, indexB, l, h) {
    const a = pts[indexA], b = pts[indexB];
    if (!estVisible(a) || !estVisible(b)) return null;
    const degres = Math.atan2(Math.abs((b.y - a.y) * h), Math.abs((b.x - a.x) * l)) * 180 / Math.PI;
    return { angle: degres, sommet: indexA, visibiliteMin: Math.min(visibilite(a), visibilite(b)) };
}

function lesDeuxGenoux(pts, l, h, choix) {
    const gauche = angleCote(pts, P.hancheGauche, P.genouGauche, P.chevilleGauche, l, h);
    const droite = angleCote(pts, P.hancheDroite, P.genouDroit, P.chevilleDroite, l, h);
    if (gauche === null || droite === null) return null;
    const plusPetit = gauche.angle <= droite.angle ? gauche : droite;
    const plusGrand = gauche.angle <= droite.angle ? droite : gauche;
    return choix === "min" ? plusPetit : plusGrand;
}

// Version 21 : juste en dehors de la zone attendue (8° au plus), c'est « presque » :
// affiché en orange, compté dans la note, mais le coach vocal ne le reproche pas.
const TOLERANCE_PRESQUE = 8;

// Compare le corps de l'utilisateur aux règles d'une posture.
// Renvoie une liste de résultats, un par règle.
// Version 33 (correction personnalisée) : « options » = { marge, defaut }.
// - marge : des degrés de plus de chaque côté de la zone (selon le niveau : plus de marge
//   pour un débutant). La règle d'origine (« regle ») ne change pas : la note reste comparable ;
// - defaut : le défaut habituel de la personne ({ mesure }) : son résultat porte « habituel ».
function verifierPosture(points, posture, largeur = 1, hauteur = 1, options = {}) {
    const marge = Math.max(0, Number(options.marge) || 0);
    const defaut = options.defaut || null;
    return posture.alignement.map((regle) => {
        const habituel = Boolean(defaut && defaut.mesure === regle.mesure);
        const mesure = MESURES[regle.mesure](points, largeur, hauteur);
        if (mesure === null || (mesure.visibiliteMin ?? 1) < VISIBILITE_CORRECTION) {
            return { regle, statut: "invisible", message: "I can't see this side of your body well enough", habituel };
        }
        const angle = Math.round(mesure.angle);
        const min = regle.min - marge, max = regle.max + marge;
        const message = angle < min ? (regle.siTropPetit || regle.siTropGrand) : regle.siTropGrand;
        const ecart = angle < min ? min - angle : angle - max;
        if (ecart <= 0) {
            return { regle, angle, sommet: mesure.sommet, statut: "ok", message: "Well done!", habituel };
        }
        if (ecart <= TOLERANCE_PRESQUE) {
            return { regle, angle, sommet: mesure.sommet, statut: "presque", message: "Almost: " + lettreMinuscule(message), habituel };
        }
        return { regle, angle, sommet: mesure.sommet, statut: "a-corriger", message, habituel };
    });
}

function lettreMinuscule(texte) {
    return texte.charAt(0).toLowerCase() + texte.slice(1);
}

// --- Version 21 : la note d'alignement, de 0 à 100 ---
// Chaque règle vaut 100 dans la zone attendue, puis perd des points avec l'écart
// (0 à 30° d'écart ou plus). La note est la moyenne des règles mesurées.
const ECART_NOTE_ZERO = 30;

function noteAlignement(resultats) {
    const mesures = (resultats || []).filter((r) => typeof r.angle === "number");
    if (mesures.length === 0) return null;
    const total = mesures.reduce((somme, r) => {
        const ecart = r.angle < r.regle.min ? r.regle.min - r.angle : Math.max(0, r.angle - r.regle.max);
        return somme + Math.max(0, 100 - (ecart * 100) / ECART_NOTE_ZERO);
    }, 0);
    return Math.round(total / mesures.length);
}

// --- Version 21 : bien se placer devant la caméra ---
// Une posture se vérifie de profil (la plupart) ou de face (posture.vueCamera = "face").
function vueCameraPour(posture) {
    return posture && posture.vueCamera === "face" ? "face" : "profil";
}

function distanceImage(a, b, l, h) {
    return Math.hypot((a.x - b.x) * l, (a.y - b.y) * h);
}

// Comment la personne se tient face à la caméra : « face », « profil », « trois-quarts »,
// ou null si on ne voit pas assez. On compare la largeur des épaules à la longueur du buste.
function orientationCorps(points, l = 1, h = 1) {
    const eg = points[P.epauleGauche], ed = points[P.epauleDroite];
    const hg = points[P.hancheGauche], hd = points[P.hancheDroite];
    if (![eg, ed, hg, hd].every(estVisible)) return null;
    const milieuEpaules = milieuVisible(eg, ed), milieuHanches = milieuVisible(hg, hd);
    const buste = distanceImage(milieuEpaules, milieuHanches, l, h);
    if (buste === 0) return null;
    const rapport = Math.max(distanceImage(eg, ed, l, h), distanceImage(hg, hd, l, h)) / buste;
    if (rapport < 0.3) return "profil";
    if (rapport > 0.5) return "face";
    return "trois-quarts";
}

// Le cadrage : tout le corps dans l'image, ni trop loin ni trop près.
// Renvoie un message à dire, ou null si tout va bien.
function verifierCadrage(points, l = 1, h = 1) {
    const essentiels = [P.epauleGauche, P.epauleDroite, P.hancheGauche, P.hancheDroite];
    if (!essentiels.some((i) => estVisible(points[i]))) return "Step back so your whole body is in the picture.";
    if (!estVisible(points[P.chevilleGauche]) && !estVisible(points[P.chevilleDroite])) {
        return "Step back a little: I need to see your feet.";
    }
    const visibles = Object.values(POINTS).map((i) => points[i]).filter(estVisible);
    // Version 32 : on dit de quel côté aller. L'image est affichée en miroir : un point coupé
    // à droite de l'image de la caméra (x > 0,99) apparaît à GAUCHE de l'écran.
    if (visibles.some((p) => p.y < 0.01 || p.y > 0.99)) return "Step back: part of your body is out of the picture.";
    // Les pieds sous le bas de l'image : MediaPipe devine leur place même quand il ne les
    // voit pas (visibilité faible) ; s'ils sont sous l'image, la personne est trop près.
    const pieds = [P.talonGauche, P.talonDroit, P.piedGauche, P.piedDroit].map((i) => points[i]).filter(Boolean);
    if (pieds.some((p) => p.y > 0.99)) return "Step back: part of your body is out of the picture.";
    if (visibles.some((p) => p.x > 0.99)) return "Move a little to your right: you're cut off on the left.";
    if (visibles.some((p) => p.x < 0.01)) return "Move a little to your left: you're cut off on the right.";
    const xs = visibles.map((p) => p.x * l), ys = visibles.map((p) => p.y * h);
    const taille = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (taille < 0.3 * Math.max(l, h)) return "Come a little closer to the camera.";
    return null;
}

// --- Version 32 : le cadre de la caméra en couleur (idée de Kevin) ---
// D'un coup d'œil, la personne sait si la caméra voit bien tout son corps :
// « visible » (vert), « partiel » (orange : on la voit, mais pas en entier, ou trop loin)
// ou « absent » (rouge : personne). Avec un texte très court pour la pastille.
const TEXTES_CADRAGE_COURTS = {
    "Step back so your whole body is in the picture.": "Step back",
    "Step back a little: I need to see your feet.": "Step back",
    "Step back: part of your body is out of the picture.": "Step back",
    "Move a little to your right: you're cut off on the left.": "Move right",
    "Move a little to your left: you're cut off on the right.": "Move left",
    "Come a little closer to the camera.": "Come closer",
};

// « sombre » : true s'il manque de lumière (voir manqueDeLumiere) : rouge, même si
// quelqu'un est détecté, car les mesures deviennent alors peu fiables.
function cadrageCourt(points, l = 1, h = 1, sombre = false) {
    if (sombre) return { etat: "absent", texte: "More light needed" };
    if (!points || points.length === 0) return { etat: "absent", texte: "No one in view" };
    const conseil = verifierCadrage(points, l, h);
    if (conseil === null) return { etat: "visible", texte: "Whole body in view" };
    return { etat: "partiel", texte: TEXTES_CADRAGE_COURTS[conseil] || "Adjust your position" };
}

// La lumière : la moyenne de la luminosité d'une toute petite copie de l'image
// (données RGBA d'un canvas, de 0 à 255). En dessous de SEUIL_LUMIERE, la pièce est trop sombre.
const SEUIL_LUMIERE = 45;

function luminositeMoyenne(donnees) {
    if (!donnees || donnees.length < 4) return 255;
    let total = 0;
    for (let i = 0; i < donnees.length; i += 4) {
        total += 0.2126 * donnees[i] + 0.7152 * donnees[i + 1] + 0.0722 * donnees[i + 2];
    }
    return total / (donnees.length / 4);
}

function manqueDeLumiere(luminosite) {
    return luminosite < SEUIL_LUMIERE;
}

// Les points du corps qu'on ne voit pas (cachés ou hors de l'image), pour les faire
// clignoter. Leur position est celle que devine MediaPipe, ramenée au bord de l'image :
// la personne voit de quel côté il manque quelque chose. Renvoie [{ nom, x, y }].
const POINTS_A_MONTRER = ["epauleGauche", "epauleDroite", "coudeGauche", "coudeDroit", "poignetGauche", "poignetDroit",
    "hancheGauche", "hancheDroite", "genouGauche", "genouDroit", "chevilleGauche", "chevilleDroite", "piedGauche", "piedDroit"];

function pointsManquants(points) {
    if (!points || points.length === 0) return [];
    const borne = (valeur) => Math.min(0.97, Math.max(0.03, valeur));
    return POINTS_A_MONTRER
        .map((nom) => ({ nom, point: points[POINTS[nom]] }))
        .filter(({ point }) => point && (!estVisible(point) || point.x < 0.01 || point.x > 0.99 || point.y < 0.01 || point.y > 0.99))
        .map(({ nom, point }) => ({ nom, x: borne(point.x), y: borne(point.y) }));
}

// Faut-il dire « You're in frame » (avec un petit son) ? Quand on passe au vert,
// mais pas plus d'une fois toutes les 8 secondes (sinon ça devient pénible).
const PAUSE_ANNONCE_CADRAGE = 8;

function doitAnnoncerCadrage(precedent, nouveau, temps, derniereAnnonce = -Infinity) {
    return nouveau === "visible" && precedent !== "visible" && temps - derniereAnnonce >= PAUSE_ANNONCE_CADRAGE;
}

// La couleur ne change que si le nouvel état dure un peu (0,4 s par défaut) :
// sinon le cadre clignoterait à chaque petit tremblement de la détection.
// suivre(cle, temps en secondes) renvoie la clé à afficher.
function creerSuiviCadrage(delai = 0.4) {
    let affichee = null;
    let candidate = null;
    let depuis = 0;
    return function suivre(cle, temps) {
        if (affichee === null) {
            affichee = candidate = cle;
            depuis = temps;
            return affichee;
        }
        if (cle !== candidate) {
            candidate = cle;
            depuis = temps;
        }
        if (candidate !== affichee && temps - depuis >= delai) affichee = candidate;
        return affichee;
    };
}

// Tout le bilan d'une image : d'abord le placement (cadrage, puis orientation),
// ensuite les règles de la posture et la note.
// Renvoie { placement: message ou null, resultats, note }.
function analyserAlignement(points, posture, l = 1, h = 1, options = {}) {
    if (!posture || !posture.alignement) return { placement: null, resultats: [], note: null };
    let placement = verifierCadrage(points, l, h);
    if (placement === null) {
        const orientation = orientationCorps(points, l, h);
        const attendue = vueCameraPour(posture);
        if (attendue === "profil" && orientation === "face") placement = "Turn sideways to the camera for this pose.";
        if (attendue === "face" && orientation === "profil") placement = "Face the camera for this pose.";
    }
    if (placement !== null) {
        const resultat = { regle: { mesure: "placement", min: 0, max: 0 }, statut: "a-corriger", message: placement };
        return { placement, resultats: [resultat], note: null };
    }
    const resultats = verifierPosture(points, posture, l, h, options);
    return { placement: null, resultats, note: noteAlignement(resultats) };
}

// --- 27 décembre 2026 : la correction visuelle ---
// Pour une règle à corriger, où devrait être le membre ? guideVisuel renvoie de quoi dessiner :
// - « membre » : le segment tel qu'il est (sommet → actuel) et tel qu'il devrait être (sommet → ideal),
//   en coordonnées de l'image (0 à 1). correcteur.js dessine le membre idéal en pointillés et une
//   flèche courbe de l'un à l'autre ;
// - « niveau » : deux points (épaules ou hanches) et la ligne horizontale où ils devraient être.
// null si la règle n'a pas de dessin, ou si un point n'est pas vu.
const MARGE_GUIDE = 3; // on vise un peu à l'intérieur de la zone, pas sur son bord

function cibleDuGuide(regle, angle) {
    if (angle > regle.max) return Math.max(regle.min, regle.max - MARGE_GUIDE);
    if (angle < regle.min) return Math.min(regle.max, regle.min + MARGE_GUIDE);
    return null;
}

// Les trois points d'un angle d'articulation, d'après la mesure et son sommet :
// [point fixe, sommet, point qui bouge].
function pointsDeLAngle(mesure, sommet) {
    const gauche = [P.epauleGauche, P.coudeGauche, P.hancheGauche, P.genouGauche].includes(sommet);
    const c = gauche
        ? { epaule: P.epauleGauche, coude: P.coudeGauche, poignet: P.poignetGauche, hanche: P.hancheGauche, genou: P.genouGauche, cheville: P.chevilleGauche }
        : { epaule: P.epauleDroite, coude: P.coudeDroit, poignet: P.poignetDroit, hanche: P.hancheDroite, genou: P.genouDroit, cheville: P.chevilleDroite };
    // Le pied reste au sol : c'est la cuisse (la hanche) qui descend ou remonte.
    if (mesure === "genou" || mesure === "genouLePlusPlie" || mesure === "genouLePlusTendu") return [c.cheville, c.genou, c.hanche];
    if (mesure === "hanche") return [c.genou, c.hanche, c.epaule];
    if (mesure === "coude") return [c.epaule, c.coude, c.poignet];
    if (mesure === "epaule") return [c.hanche, c.epaule, c.coude];
    return null;
}

// Un segment base → bout, tourné pour faire « cible » degrés avec la verticale (du même côté).
function boutSelonVerticale(base, bout, cible, l, h, versLeBas = false) {
    const dx = (bout.x - base.x) * l, dy = (bout.y - base.y) * h;
    const longueur = Math.hypot(dx, dy);
    const cote = dx < 0 ? -1 : 1;
    const a = (versLeBas ? 180 - cible : cible) * Math.PI / 180;
    return { x: base.x + (cote * Math.sin(a) * longueur) / l, y: base.y - (Math.cos(a) * longueur) / h };
}

function guideVisuel(resultat, points, l = 1, h = 1) {
    if (!resultat || resultat.angle === undefined || !points) return null;
    const { regle, angle, sommet } = resultat;
    const cible = cibleDuGuide(regle, angle);
    if (cible === null) return null;
    const vu = (...pts) => pts.every(estVisible);

    // 1. Un angle d'articulation : on fait tourner le segment qui bouge autour du sommet.
    const trio = pointsDeLAngle(regle.mesure, sommet);
    if (trio) {
        const [fixe, centre, mobile] = trio.map((i) => points[i]);
        if (!vu(fixe, centre, mobile)) return null;
        const ux = (fixe.x - centre.x) * l, uy = (fixe.y - centre.y) * h;
        const vx = (mobile.x - centre.x) * l, vy = (mobile.y - centre.y) * h;
        const sens = ux * vy - uy * vx >= 0 ? 1 : -1; // de quel côté du segment fixe est le segment qui bouge
        const a = Math.atan2(uy, ux) + sens * cible * Math.PI / 180;
        const longueur = Math.hypot(vx, vy);
        return { type: "membre", mesure: regle.mesure, sommet: centre, actuel: mobile,
            ideal: { x: centre.x + (Math.cos(a) * longueur) / l, y: centre.y + (Math.sin(a) * longueur) / h } };
    }

    // 2. Des mesures par rapport au sol.
    if (regle.mesure === "buste") {
        const epaules = milieuVisible(points[P.epauleGauche], points[P.epauleDroite]);
        const hanches = milieuVisible(points[P.hancheGauche], points[P.hancheDroite]);
        if (!epaules || !hanches) return null;
        return { type: "membre", mesure: "buste", sommet: hanches, actuel: epaules, ideal: boutSelonVerticale(hanches, epaules, cible, l, h) };
    }
    if (regle.mesure === "tibiaAvant") {
        const cheville = points[sommet === P.genouGauche ? P.chevilleGauche : P.chevilleDroite];
        const genou = points[sommet];
        if (!vu(cheville, genou)) return null;
        return { type: "membre", mesure: "tibiaAvant", sommet: cheville, actuel: genou, ideal: boutSelonVerticale(cheville, genou, cible, l, h) };
    }
    if (regle.mesure === "brasHorizontaux" || regle.mesure === "brasVerticaux") {
        const epaule = points[sommet];
        const poignet = points[sommet === P.epauleGauche ? P.poignetGauche : P.poignetDroit];
        if (!vu(epaule, poignet)) return null;
        const versLeBas = poignet.y > epaule.y; // le bras garde son sens (vers le ciel ou vers le sol)
        const depuisVerticale = regle.mesure === "brasVerticaux" ? cible : 90 - cible;
        return { type: "membre", mesure: regle.mesure, sommet: epaule, actuel: poignet, ideal: boutSelonVerticale(epaule, poignet, depuisVerticale, l, h, versLeBas) };
    }
    if (regle.mesure === "epaulesNiveau" || regle.mesure === "hanchesNiveau") {
        const [ia, ib] = regle.mesure === "epaulesNiveau" ? [P.epauleGauche, P.epauleDroite] : [P.hancheGauche, P.hancheDroite];
        const a = points[ia], b = points[ib];
        if (!vu(a, b)) return null;
        const y = (a.y + b.y) / 2;
        return { type: "niveau", mesure: regle.mesure, a, b, idealA: { x: a.x, y }, idealB: { x: b.x, y } };
    }
    return null;
}

// Les guides à dessiner : les règles « à corriger » d'abord (le point habituel en premier),
// puis « presque », 2 au plus pour garder l'image lisible.
function guidesVisuels(resultats, points, l = 1, h = 1, maximum = 2) {
    const rang = (r) => (r.statut === "a-corriger" ? 0 : 1) - (r.habituel ? 0.5 : 0);
    return (resultats || [])
        .filter((r) => r.statut === "a-corriger" || r.statut === "presque")
        .sort((a, b) => rang(a) - rang(b))
        .map((r) => ({ statut: r.statut, guide: guideVisuel(r, points, l, h) }))
        .filter((g) => g.guide !== null)
        .slice(0, maximum);
}

// --- Version 21 : des mesures plus stables ---
// La caméra tremble un peu d'une image à l'autre : on « lisse » chaque point en le
// mélangeant avec sa position précédente (moyenne glissante). Après une coupure de
// plus d'une demi-seconde, on repart des nouvelles positions.
function creerLisseur(force = 0.6) {
    let precedents = null;
    let tempsPrecedent = -Infinity;
    return function lisser(points, temps) {
        if (precedents === null || points.length !== precedents.length || temps - tempsPrecedent > 0.5) {
            precedents = points.map((p) => ({ ...p }));
        } else {
            precedents = points.map((p, i) => {
                const avant = precedents[i];
                return {
                    ...p,
                    x: avant.x * force + p.x * (1 - force),
                    y: avant.y * force + p.y * (1 - force),
                    visibility: (avant.visibility ?? 1) * force + (p.visibility ?? 1) * (1 - force),
                };
            });
        }
        tempsPrecedent = temps;
        return precedents;
    };
}

// Tous les angles, des deux côtés du corps, arrondis (null si le côté est caché).
// Ils servent au bilan par IA (version 17) : ce sont ces nombres, et seulement eux,
// qui partent sur internet, jamais l'image.
function mesuresCompletes(points, largeur = 1, hauteur = 1) {
    const angle = (a, b, c) => {
        const mesure = angleCote(points, a, b, c, largeur, hauteur);
        return mesure === null ? null : Math.round(mesure.angle);
    };
    return {
        genouGauche: angle(P.hancheGauche, P.genouGauche, P.chevilleGauche),
        genouDroit: angle(P.hancheDroite, P.genouDroit, P.chevilleDroite),
        hancheGauche: angle(P.epauleGauche, P.hancheGauche, P.genouGauche),
        hancheDroite: angle(P.epauleDroite, P.hancheDroite, P.genouDroit),
        coudeGauche: angle(P.epauleGauche, P.coudeGauche, P.poignetGauche),
        coudeDroit: angle(P.epauleDroite, P.coudeDroit, P.poignetDroit),
        epauleGauche: angle(P.hancheGauche, P.epauleGauche, P.coudeGauche),
        epauleDroite: angle(P.hancheDroite, P.epauleDroite, P.coudeDroit),
    };
}

// Les postures qui ont des règles d'alignement : seules celles-ci peuvent être corrigées.
function posturesCorrigeables() {
    return POSTURES.filter((posture) => posture.alignement);
}

// La posture à vérifier sur la page Alignment. Si l'id est inconnu, ou si la
// posture n'a pas de règles, on prend la première posture corrigeable.
function posturePourAlignement(id) {
    const posture = trouverPosture(id);
    return posture && posture.alignement ? posture : posturesCorrigeables()[0];
}

// Version 39 : la forme du cadre de la caméra (largeur / hauteur), bornée pour qu'une image
// très étirée ne casse pas la page. 4 / 3 si la taille est inconnue.
function ratioCamera(largeur, hauteur) {
    if (!(largeur > 0) || !(hauteur > 0)) return 4 / 3;
    return Math.min(16 / 9, Math.max(9 / 16, largeur / hauteur));
}

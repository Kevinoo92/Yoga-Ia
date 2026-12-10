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
    return { angle: angleAvecVerticale(hanches, epaules, l, h), sommet: P.hancheGauche };
}

function brasParRapportAuSol(pts, l, h, reference) {
    const bras = [[P.epauleGauche, P.poignetGauche], [P.epauleDroite, P.poignetDroit]]
        .filter(([epaule, poignet]) => estVisible(pts[epaule]) && estVisible(pts[poignet]))
        .map(([epaule, poignet]) => {
            const verticale = angleAvecVerticale(pts[epaule], pts[poignet], l, h);
            // 0 à 90° : l'écart avec la verticale (vers le haut ou vers le bas).
            const ecartVerticale = Math.min(verticale, 180 - verticale);
            return { angle: reference === "vertical" ? ecartVerticale : 90 - ecartVerticale, sommet: epaule };
        });
    if (bras.length === 0) return null;
    return bras.reduce((pire, b) => (b.angle > pire.angle ? b : pire));
}

function tibiaDeLaJambePliee(pts, l, h) {
    const plie = lesDeuxGenoux(pts, l, h, "min") || meilleurCote(
        angleCote(pts, P.hancheGauche, P.genouGauche, P.chevilleGauche, l, h),
        angleCote(pts, P.hancheDroite, P.genouDroit, P.chevilleDroite, l, h));
    if (plie === null) return null;
    const cheville = plie.sommet === P.genouGauche ? P.chevilleGauche : P.chevilleDroite;
    const verticale = angleAvecVerticale(pts[cheville], pts[plie.sommet], l, h);
    return { angle: verticale, sommet: plie.sommet };
}

function penteLigne(pts, indexA, indexB, l, h) {
    const a = pts[indexA], b = pts[indexB];
    if (!estVisible(a) || !estVisible(b)) return null;
    const degres = Math.atan2(Math.abs((b.y - a.y) * h), Math.abs((b.x - a.x) * l)) * 180 / Math.PI;
    return { angle: degres, sommet: indexA };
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
function verifierPosture(points, posture, largeur = 1, hauteur = 1) {
    return posture.alignement.map((regle) => {
        const mesure = MESURES[regle.mesure](points, largeur, hauteur);
        if (mesure === null) {
            return { regle, statut: "invisible", message: "I can't see this side of your body well enough" };
        }
        const angle = Math.round(mesure.angle);
        const message = angle < regle.min ? (regle.siTropPetit || regle.siTropGrand) : regle.siTropGrand;
        const ecart = angle < regle.min ? regle.min - angle : angle - regle.max;
        if (ecart <= 0) {
            return { regle, angle, sommet: mesure.sommet, statut: "ok", message: "Well done!" };
        }
        if (ecart <= TOLERANCE_PRESQUE) {
            return { regle, angle, sommet: mesure.sommet, statut: "presque", message: "Almost: " + lettreMinuscule(message) };
        }
        return { regle, angle, sommet: mesure.sommet, statut: "a-corriger", message };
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
    const horsImage = visibles.some((p) => p.x < 0.01 || p.x > 0.99 || p.y < 0.01 || p.y > 0.99);
    if (horsImage) return "Move back to the middle: part of your body is out of the picture.";
    const xs = visibles.map((p) => p.x * l), ys = visibles.map((p) => p.y * h);
    const taille = Math.max(Math.max(...xs) - Math.min(...xs), Math.max(...ys) - Math.min(...ys));
    if (taille < 0.3 * Math.max(l, h)) return "Come a little closer to the camera.";
    return null;
}

// Tout le bilan d'une image : d'abord le placement (cadrage, puis orientation),
// ensuite les règles de la posture et la note.
// Renvoie { placement: message ou null, resultats, note }.
function analyserAlignement(points, posture, l = 1, h = 1) {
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
    const resultats = verifierPosture(points, posture, l, h);
    return { placement: null, resultats, note: noteAlignement(resultats) };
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

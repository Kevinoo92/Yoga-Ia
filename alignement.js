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
};

function lesDeuxGenoux(pts, l, h, choix) {
    const gauche = angleCote(pts, P.hancheGauche, P.genouGauche, P.chevilleGauche, l, h);
    const droite = angleCote(pts, P.hancheDroite, P.genouDroit, P.chevilleDroite, l, h);
    if (gauche === null || droite === null) return null;
    const plusPetit = gauche.angle <= droite.angle ? gauche : droite;
    const plusGrand = gauche.angle <= droite.angle ? droite : gauche;
    return choix === "min" ? plusPetit : plusGrand;
}

// Compare le corps de l'utilisateur aux règles d'une posture.
// Renvoie une liste de résultats, un par règle.
function verifierPosture(points, posture, largeur = 1, hauteur = 1) {
    return posture.alignement.map((regle) => {
        const mesure = MESURES[regle.mesure](points, largeur, hauteur);
        if (mesure === null) {
            return { regle, statut: "invisible", message: "I can't see this side of your body well enough" };
        }
        const angle = Math.round(mesure.angle);
        if (angle < regle.min) {
            return { regle, angle, sommet: mesure.sommet, statut: "a-corriger", message: regle.siTropPetit || regle.siTropGrand };
        }
        if (angle > regle.max) {
            return { regle, angle, sommet: mesure.sommet, statut: "a-corriger", message: regle.siTropGrand };
        }
        return { regle, angle, sommet: mesure.sommet, statut: "ok", message: "Well done!" };
    });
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

// Dessine le personnage d'une posture (une femme ou un homme, version 23) à partir
// de ses articulations : tete, epaule, coude, main, hanche, genou, cheville, pied
// (et les mêmes avec « 2 » pour le bras et la jambe de l'autre côté).

// Le SVG est un format d'image fait de formes (lignes, cercles...).
// Il faut cette adresse pour créer des éléments SVG en JavaScript.
const SVG_NS = "http://www.w3.org/2000/svg";

function creerForme(type, attributs) {
    const forme = document.createElementNS(SVG_NS, type);
    for (const nom in attributs) {
        forme.setAttribute(nom, attributs[nom]);
    }
    return forme;
}

// Si le second bras ou la seconde jambe n'est pas précisé, on reprend la
// position du premier. De profil, les deux épaules (et les deux hanches)
// sont au même endroit ; de face, epaule2 et hanche2 sont précisées.
function completerPoints(avatar) {
    // « tient » (version 21) n'est pas une articulation : on le met de côté.
    // « miroir » (version 23) dit seulement de quel côté regarde le personnage.
    // « coussin » (version 42) : un accessoire posé au sol, pas une articulation.
    // « brasDedans » (version 43) : l'ordre du dessin, pas une articulation.
    const { tient, miroir, coussin, brasDedans, ...articulations } = avatar;
    const points = {
        ...articulations,
        // La taille (version 21) : le milieu du dos. Sans précision, elle est à mi-chemin
        // entre les hanches et les épaules (dos droit) ; une posture peut la décaler
        // pour arrondir ou creuser le dos (flexion arrière, enroulement).
        taille: avatar.taille || milieu(milieu(avatar.epaule, avatar.epaule2 || avatar.epaule), milieu(avatar.hanche, avatar.hanche2 || avatar.hanche)),
        epaule2: avatar.epaule2 || avatar.epaule,
        hanche2: avatar.hanche2 || avatar.hanche,
        genou2: avatar.genou2 || avatar.genou,
        cheville2: avatar.cheville2 || avatar.cheville,
        pied2: avatar.pied2 || avatar.pied,
    };
    // La main qui tient un pied (ou une cheville, un genou…) : on la pose dessus et
    // on replace le coude. Le bras de derrière suit celui de devant s'il n'est pas
    // précisé, donc on s'occupe d'abord du bras de devant.
    if (tient && tient.main) attraper(points, "epaule", "coude", "main", points[tient.main]);
    points.coude2 = avatar.coude2 || points.coude;
    points.main2 = avatar.main2 || points.main;
    if (tient && tient.main2) attraper(points, "epaule2", "coude2", "main2", points[tient.main2]);
    return points;
}

// --- La main qui tient le pied (version 21) ---
// Une posture peut dire quelle main tient quoi : tient: { main: "pied2" } veut dire
// « la main de devant tient le pied de derrière ». Le pantin pose alors la main
// exactement sur ce point, et le coude se place tout seul (comme un vrai bras,
// avec deux os de longueur fixe : c'est la « cinématique inverse »). Le coude reste
// du même côté que dans le dessin d'origine. Si le point est trop loin, le bras
// s'allonge un peu, tout droit, plutôt que de lâcher le pied.
const LONGUEUR_BRAS = 13;
const LONGUEUR_AVANT_BRAS = 12;

function attraper(points, nomEpaule, nomCoude, nomMain, cible) {
    if (!cible) return;
    const epaule = points[nomEpaule];
    const coudeAvant = points[nomCoude] || epaule;
    const dx = cible[0] - epaule[0];
    const dy = cible[1] - epaule[1];
    const distance = Math.hypot(dx, dy) || 0.001;
    const total = LONGUEUR_BRAS + LONGUEUR_AVANT_BRAS;
    let coude;
    if (distance >= total) {
        // Bras tendu : le coude est sur la ligne épaule → main.
        const part = LONGUEUR_BRAS / total;
        coude = [epaule[0] + dx * part, epaule[1] + dy * part];
    } else {
        // Le coude est à LONGUEUR_BRAS de l'épaule et LONGUEUR_AVANT_BRAS de la main
        // (théorème d'Al-Kashi pour la distance le long de la ligne, puis la hauteur).
        const a = (LONGUEUR_BRAS ** 2 - LONGUEUR_AVANT_BRAS ** 2 + distance ** 2) / (2 * distance);
        const h = Math.sqrt(Math.max(0, LONGUEUR_BRAS ** 2 - a ** 2));
        const ux = dx / distance;
        const uy = dy / distance;
        // De quel côté de la ligne était le coude du dessin d'origine ?
        const cote = Math.sign(ux * (coudeAvant[1] - epaule[1]) - uy * (coudeAvant[0] - epaule[0])) || 1;
        coude = [epaule[0] + ux * a - uy * h * cote, epaule[1] + uy * a + ux * h * cote];
    }
    points[nomCoude] = [Math.round(coude[0] * 10) / 10, Math.round(coude[1] * 10) / 10];
    points[nomMain] = [cible[0], cible[1]];
}

// Le milieu de deux points.
function milieu(a, b) {
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
}

// Calcule une position « entre deux postures » : t = 0 donne la première,
// t = 1 donne la seconde, t = 0.5 le milieu. C'est ce qui anime le personnage.
//
// Version 23 (remarque de Kevin : des transitions plus belles) : au lieu de faire
// glisser chaque articulation en ligne droite (les bras et les jambes rétrécissaient
// puis s'allongeaient), on fait TOURNER chaque os autour de son articulation, comme
// un vrai corps. Le squelette part des hanches : chaque os a un parent (la cuisse
// part de la hanche, le tibia du genou…). On mélange l'angle de chaque os (par le
// plus court chemin) et sa longueur, puis on reconstruit le corps os par os.
const SQUELETTE = [
    // [parent, enfant] : dans l'ordre, chaque parent est placé avant ses enfants.
    ["hanche", "hanche2"], ["hanche", "taille"], ["taille", "epaule"],
    ["epaule", "epaule2"], ["epaule", "tete"],
    ["epaule", "coude"], ["coude", "main"], ["epaule2", "coude2"], ["coude2", "main2"],
    ["hanche", "genou"], ["genou", "cheville"], ["cheville", "pied"],
    ["hanche2", "genou2"], ["genou2", "cheville2"], ["cheville2", "pied2"],
];

// Le mélange de deux angles par le plus court chemin (de 350° à 10°, on passe par 0°).
function melangerAngles(a, b, t) {
    let ecart = b - a;
    while (ecart > Math.PI) ecart -= 2 * Math.PI;
    while (ecart < -Math.PI) ecart += 2 * Math.PI;
    return a + ecart * t;
}

// Le point le plus bas du corps (le plus grand y : le sol est en bas).
function pointLePlusBas(points) {
    return Math.max(...Object.values(points).filter(Array.isArray).map((point) => point[1]));
}

// La durée d'une transition, en millisecondes : selon le plus grand déplacement
// d'une articulation (un petit geste 0,7 s, un grand changement 1,4 s au plus).
function dureeTransition(avatarDepart, avatarArrivee) {
    const depart = completerPoints(avatarDepart);
    const arrivee = completerPoints(avatarArrivee);
    let plusGrand = 0;
    for (const nom in arrivee) {
        if (depart[nom]) plusGrand = Math.max(plusGrand, Math.hypot(arrivee[nom][0] - depart[nom][0], arrivee[nom][1] - depart[nom][1]));
    }
    return Math.round(Math.min(1400, 700 + plusGrand * 10));
}

function melangerPostures(avatarDepart, avatarArrivee, t) {
    const depart = completerPoints(avatarDepart);
    const arrivee = completerPoints(avatarArrivee);
    const resultat = {};
    if (t <= 0 || t >= 1) {
        const fin = t <= 0 ? depart : arrivee;
        for (const nom in fin) resultat[nom] = [fin[nom][0], fin[nom][1]];
    } else {
        // Les hanches glissent, le reste tourne.
        resultat.hanche = entre(depart.hanche, arrivee.hanche, t);
        for (const [parent, enfant] of SQUELETTE) {
            const osA = moinsP(depart[enfant], depart[parent]);
            const osB = moinsP(arrivee[enfant], arrivee[parent]);
            const longueurA = Math.hypot(osA[0], osA[1]);
            const longueurB = Math.hypot(osB[0], osB[1]);
            // Un os de longueur nulle (de profil, l'épaule 2 est sur l'épaule) n'a pas
            // d'angle : on prend celui de l'autre posture.
            const angleA = longueurA > 0.01 ? Math.atan2(osA[1], osA[0]) : Math.atan2(osB[1], osB[0]);
            const angleB = longueurB > 0.01 ? Math.atan2(osB[1], osB[0]) : angleA;
            const angle = melangerAngles(angleA, angleB, t);
            const longueur = longueurA + (longueurB - longueurA) * t;
            resultat[enfant] = plusP(resultat[parent], [Math.cos(angle) * longueur, Math.sin(angle) * longueur]);
        }
        // Le corps ne passe jamais sous le sol : s'il descend plus bas que prévu,
        // on le remonte d'un bloc.
        const basPrevu = pointLePlusBas(depart) + (pointLePlusBas(arrivee) - pointLePlusBas(depart)) * t;
        const depassement = pointLePlusBas(resultat) - basPrevu;
        if (depassement > 0) {
            for (const nom in resultat) resultat[nom] = [resultat[nom][0], resultat[nom][1] - depassement];
        }
    }
    const sens = (t < 0.5 ? avatarDepart : avatarArrivee).miroir;
    if (sens) resultat.miroir = true;
    const coussin = (t < 0.5 ? avatarDepart : avatarArrivee).coussin;
    if (coussin) resultat.coussin = coussin;
    if ((t < 0.5 ? avatarDepart : avatarArrivee).brasDedans) resultat.brasDedans = true;
    return resultat;
}

// --- Le dessin du personnage (version 23, demande de Kevin) ---
// Une femme ou un homme en 2D, habillés pour le yoga : peau, cheveux, visage,
// haut, legging ou pantalon, mains et pieds. Le personnage est calculé à partir
// des mêmes articulations que l'ancien pantin : toutes les postures, l'animation,
// le côté gauche et les zones travaillées marchent sans rien changer aux données.
// Les couleurs sont des variables (--peau, --haut, --bas, --cheveux) dans style.css.

// Petits calculs sur des points [x, y]
function plusP(a, b) { return [a[0] + b[0], a[1] + b[1]]; }
function moinsP(a, b) { return [a[0] - b[0], a[1] - b[1]]; }
function foisP(a, k) { return [a[0] * k, a[1] * k]; }
function unitaire(v) {
    const longueur = Math.hypot(v[0], v[1]) || 1;
    return [v[0] / longueur, v[1] / longueur];
}
function entre(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
// Le vecteur tourné d'un quart de tour (vers l'avant du corps quand v va vers le haut du dos).
function quartDeTour(v) { return [-v[1], v[0]]; }
function nombre(n) { return Number(n.toFixed(2)); }

// Un segment arrondi : un cercle de rayon ra en a, un de rayon rb en b, reliés.
// C'est la brique de base des membres (une cuisse, un avant-bras, un doigt…).
function cheminSegment(a, b, ra, rb) {
    const d = unitaire(moinsP(b, a));
    const u = quartDeTour(d);
    const a1 = plusP(a, foisP(u, ra));
    const a2 = plusP(a, foisP(u, -ra));
    const b1 = plusP(b, foisP(u, rb));
    const b2 = plusP(b, foisP(u, -rb));
    return "M" + nombre(a1[0]) + " " + nombre(a1[1]) + " L" + nombre(b1[0]) + " " + nombre(b1[1]) +
        " A" + rb + " " + rb + " 0 0 0 " + nombre(b2[0]) + " " + nombre(b2[1]) +
        " L" + nombre(a2[0]) + " " + nombre(a2[1]) +
        " A" + ra + " " + ra + " 0 0 0 " + nombre(a1[0]) + " " + nombre(a1[1]) + " Z";
}

// Une courbe fermée et lisse qui passe par tous les points (pour le buste).
function cheminLisse(points) {
    const n = points.length;
    let chemin = "M" + nombre(points[0][0]) + " " + nombre(points[0][1]);
    for (let i = 0; i < n; i++) {
        const p0 = points[(i - 1 + n) % n];
        const p1 = points[i];
        const p2 = points[(i + 1) % n];
        const p3 = points[(i + 2) % n];
        const c1 = plusP(p1, foisP(moinsP(p2, p0), 1 / 6));
        const c2 = moinsP(p2, foisP(moinsP(p3, p1), 1 / 6));
        chemin += " C" + nombre(c1[0]) + " " + nombre(c1[1]) + " " + nombre(c2[0]) + " " + nombre(c2[1]) +
            " " + nombre(p2[0]) + " " + nombre(p2[1]);
    }
    return chemin + " Z";
}

function cheminCercle(centre, rayon) {
    return "M" + nombre(centre[0] + rayon) + " " + nombre(centre[1]) +
        " a" + rayon + " " + rayon + " 0 1 0 " + nombre(-2 * rayon) + " 0" +
        " a" + rayon + " " + rayon + " 0 1 0 " + nombre(2 * rayon) + " 0 Z";
}

// Les silhouettes : les rayons des membres et la forme du buste (de profil :
// [devant, derrière] aux hanches, à la taille, à la poitrine et aux épaules).
const SILHOUETTES = {
    femme: {
        cuisse: [4.5, 2.9], mollet: 3.1, cheville: 1.45, bras: [2.1, 1.6], avantBras: [1.5, 1.1],
        main: 1.25, tete: 5.7, cou: 1.75, manche: 0,
        buste: [[3.9, 5.4], [2.9, 3], [5.3, 3.7], [3.3, 3.5]], ceinture: 0.6,
    },
    homme: {
        cuisse: [4.8, 3.3], mollet: 3.4, cheville: 1.75, bras: [2.7, 2.1], avantBras: [2, 1.5],
        main: 1.5, tete: 5.9, cou: 2.2, manche: 0.5,
        buste: [[4.3, 4.5], [4.3, 3.8], [5.6, 4.5], [4.3, 4.6]], ceinture: 0.42,
    },
};

// De quel côté regarde le personnage ? Par convention, de profil, il a la poitrine
// vers la droite quand il est debout. Une posture dessinée dans l'autre sens a
// « miroir: true » dans ses données (par exemple la Chandelle).
function sensDuCorps(avatar) {
    return avatar && avatar.miroir ? -1 : 1;
}

// L'avant du corps (la direction de la poitrine), de profil.
function avantDuCorps(points, sens) {
    const dos = unitaire(moinsP(entre(points.epaule, points.epaule2, 0.5), entre(points.hanche, points.hanche2, 0.5)));
    return foisP(quartDeTour(dos), sens);
}

// L'avant de la tête (la direction du visage) : perpendiculaire à l'axe cou → tête.
function avantDeLaTete(points, sens) {
    const cou = entre(points.epaule, points.epaule2, 0.5);
    return foisP(quartDeTour(unitaire(moinsP(points.tete, cou))), sens);
}

// De face, les deux épaules (ou les deux hanches) sont à des endroits différents.
// On compare les positions, pas les objets : pendant l'animation (melangerPostures),
// les points sont recopiés.
function estDeFace(points) {
    const ecart = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
    return ecart(points.epaule, points.epaule2) > 1 || ecart(points.hanche, points.hanche2) > 1;
}

// Le personnage choisi : « femme » ou « homme » (lu sur la page, voir PANTINS plus bas).
function genreActuel() {
    if (typeof document === "undefined") return "femme";
    return pantinValide(document.documentElement.dataset.pantin);
}

// Chaque groupe de formes est dessiné deux fois : d'abord avec un contour
// épais, puis sans, par-dessus. Les morceaux d'un même membre se fondent
// alors sans couture, et seul le contour extérieur reste. Les « détails »
// (reflets, ceinture…) viennent ensuite, sans contour.
function couche(parent, formes, details = []) {
    const contour = creerForme("g", { class: "avec-contour" });
    const plein = creerForme("g", { class: "plein" });
    for (const [chemin, classe] of formes) {
        contour.append(creerForme("path", { d: chemin, class: classe }));
        plein.append(creerForme("path", { d: chemin, class: classe }));
    }
    parent.append(contour, plein);
    for (const [chemin, classe] of details) parent.append(creerForme("path", { d: chemin, class: classe }));
}

function dessinerAvatar(avatar, genre = genreActuel(), coupe) {
    const svg = creerForme("svg", { viewBox: "0 0 100 100", class: "avatar", "aria-hidden": "true" });
    remplirAvatar(svg, avatar, genre, coupe);
    return svg;
}

// Dessine le personnage dans un SVG (déjà affiché ou non). On garde les points
// sur le SVG : quand on change de personnage, la page le redessine sur place.
function remplirAvatar(svg, avatar, genre = genreActuel(), coupe) {
    svg.replaceChildren();
    svg.dataset.points = JSON.stringify(avatar);
    svg.dataset.genre = genre;
    coupe = coupeValide(genre, coupe || lireCoupe(genre));
    svg.dataset.coupe = coupe;
    const P = completerPoints(avatar);
    const g = SILHOUETTES[genre] || SILHOUETTES.femme;
    const sens = sensDuCorps(avatar);
    const deFace = estDeFace(P);
    const cou = entre(P.epaule, P.epaule2, 0.5);
    const bassin = entre(P.hanche, P.hanche2, 0.5);
    const dos = unitaire(moinsP(cou, bassin));
    const avant = deFace ? [0, 0] : avantDuCorps(P, sens);
    const corps = creerForme("g", { class: "corps corps-" + genre });
    svg.append(creerForme("line", { x1: 5, y1: 95, x2: 95, y2: 95, class: "sol" }));
    // Version 42 : un coussin (bolster) sous le corps, pour les postures Yin soutenues.
    // coussin: [x de début, x de fin, y du dessus] ; il repose sur le sol (y = 95).
    if (avatar.coussin) {
        const [debut, fin, dessus] = avatar.coussin;
        const hauteur = 95 - dessus;
        svg.append(creerForme("rect", { x: debut, y: dessus, width: fin - debut, height: hauteur, rx: hauteur / 2, class: "coussin" }));
    }
    svg.append(corps);

    // Un reflet clair le long d'un membre, pour lui donner du volume.
    function reflet(a, b, ra, rb) {
        const d = unitaire(moinsP(b, a));
        let u = quartDeTour(d);
        if (u[1] > 0) u = foisP(u, -1); // le reflet est du côté du haut (la lumière vient d'en haut)
        return [cheminSegment(plusP(a, foisP(u, ra * 0.45)), plusP(b, foisP(u, rb * 0.45)), ra * 0.32, rb * 0.32), "reflet"];
    }

    function jambe(hanche, genou, cheville, pied, nom) {
        const mollet = entre(genou, cheville, 0.3);
        const directionPied = unitaire(moinsP(pied, cheville));
        const talon = moinsP(cheville, foisP(directionPied, 1.3));
        const formes = [
            [cheminSegment(hanche, genou, g.cuisse[0], g.cuisse[1]), "bas cuisse " + nom],
            [cheminSegment(genou, mollet, g.cuisse[1], g.mollet), "bas tibia " + nom],
            [cheminSegment(mollet, cheville, g.mollet, g.cheville), "bas tibia " + nom],
            [cheminSegment(talon, pied, 1.65, 0.95), "peau pied " + nom],
        ];
        // L'homme : un pantalon avec un revers à la cheville.
        if (genre === "homme") formes.push([cheminSegment(entre(mollet, cheville, 0.72), cheville, g.cheville + 0.45, g.cheville + 0.35), "bas revers tibia " + nom]);
        const details = [reflet(hanche, genou, g.cuisse[0], g.cuisse[1]), reflet(mollet, cheville, g.mollet, g.cheville)];
        return [formes, details];
    }

    function bras(epaule, coude, main, nom) {
        const direction = unitaire(moinsP(main, coude));
        const cotePouce = quartDeTour(direction);
        const formes = [
            [cheminSegment(epaule, coude, g.bras[0], g.bras[1]), "peau bras " + nom],
            [cheminSegment(coude, main, g.avantBras[0], g.avantBras[1]), "peau avant-bras " + nom],
            // la main : la paume et les doigts serrés, puis le pouce
            [cheminSegment(moinsP(main, foisP(direction, 0.5)), plusP(main, foisP(direction, 1.9)), g.main, g.main * 0.78), "peau main " + nom],
            [cheminSegment(plusP(main, foisP(cotePouce, g.main * 0.7)), plusP(plusP(main, foisP(direction, 1.1)), foisP(cotePouce, g.main * 1.15)), 0.5, 0.42), "peau main " + nom],
        ];
        // L'homme : la manche du t-shirt sur le haut du bras.
        if (g.manche) formes.push([cheminSegment(epaule, entre(epaule, coude, g.manche), g.bras[0] + 0.4, g.bras[0] + 0.3), "haut manche bras " + nom]);
        return [formes, [reflet(epaule, coude, g.bras[0], g.bras[1])]];
    }

    // 1. Le côté éloigné (un peu plus sombre)
    const loin = creerForme("g", { class: deFace ? "cote-loin de-face" : "cote-loin" });
    couche(loin, ...jambe(P.hanche2, P.genou2, P.cheville2, P.pied2, "loin"));
    couche(loin, ...bras(P.epaule2, P.coude2, P.main2, "loin"));
    corps.append(loin);

    // 2. Le buste, le bassin et le cou
    let formeBuste;
    let formeBassin;
    let ligneCeinture;
    if (deFace) {
        const contour = contoursBusteDeFace(P)[genre === "homme" ? "homme" : "femme"];
        formeBuste = cheminLisse(contour);
        formeBassin = cheminSegment(P.hanche, P.hanche2, 3.4, 3.4);
        const gauche = entre(P.hanche, P.epaule, 0.18);
        const droite = entre(P.hanche2, P.epaule2, 0.18);
        ligneCeinture = cheminSegment(gauche, droite, 0.55, 0.55);
    } else {
        const poitrine = entre(P.taille, P.epaule, 0.55);
        const appuis = [P.hanche, P.taille, poitrine, P.epaule];
        // la direction de l'avant à chaque appui, en suivant la courbe du dos
        const normale = (i) => {
            const a = appuis[Math.max(i - 1, 0)];
            const b = appuis[Math.min(i + 1, 3)];
            return foisP(quartDeTour(unitaire(moinsP(b, a))), sens);
        };
        const devant = appuis.map((p, i) => plusP(p, foisP(normale(i), g.buste[i][0])));
        const derriere = appuis.map((p, i) => plusP(p, foisP(normale(i), -g.buste[i][1])));
        const bas = moinsP(P.hanche, foisP(dos, 2.2));
        const haut = plusP(P.epaule, foisP(dos, 1.3));
        formeBuste = cheminLisse([bas, ...devant, haut, ...derriere.reverse()]);
        const ceinture = entre(P.hanche, P.taille, g.ceinture);
        const ceintureDevant = plusP(ceinture, foisP(normale(1), g.buste[1][0] + 0.25));
        const ceintureDerriere = plusP(ceinture, foisP(normale(1), -g.buste[1][1] - 0.25));
        formeBassin = cheminLisse([bas, plusP(P.hanche, foisP(normale(0), g.buste[0][0])), ceintureDevant,
            ceintureDerriere, plusP(P.hanche, foisP(normale(0), -g.buste[0][1]))]);
        ligneCeinture = cheminSegment(ceintureDevant, ceintureDerriere, 0.5, 0.5);
    }
    const axeTete = unitaire(moinsP(P.tete, cou));
    const buste = creerForme("g", { class: "tronc" });
    couche(buste, [
        [cheminSegment(plusP(cou, foisP(axeTete, 0.6)), entre(cou, P.tete, 0.72), g.cou, g.cou * 0.92), "peau cou"],
        [formeBuste, "haut torse"],
        [formeBassin, "bas torse bassin"],
    ], [
        [ligneCeinture, "ceinture"],
        // le col (t-shirt) ou l'encolure (débardeur), de profil
        ...(deFace ? [] : [[cheminSegment(plusP(cou, foisP(dos, 0.4)), plusP(plusP(cou, foisP(dos, -0.3)), foisP(avant, 1.6)), 0.7, 0.55), "col"]]),
    ]);
    corps.append(buste);

    // 3. La tête
    corps.append(dessinerTete(P, axeTete, sens, deFace, genre, g.tete, coupe));

    // 4. Le côté proche. Version 43 (remarque de Kevin) : quand les mains sont posées à
    // l'intérieur des pieds ou des genoux (Lizard, Malasana, Crow, écart jambes tendues…),
    // le bras proche passe derrière la jambe proche (« brasDedans: true » dans les données).
    const proche = creerForme("g", { class: "cote-proche" });
    const brasDedans = Boolean(avatar.brasDedans) && !deFace;
    if (brasDedans) couche(proche, ...bras(P.epaule, P.coude, P.main, "proche"));
    couche(proche, ...jambe(P.hanche, P.genou, P.cheville, P.pied, "proche"));
    if (!brasDedans) couche(proche, ...bras(P.epaule, P.coude, P.main, "proche"));
    corps.append(proche);
    return svg;
}

// La tête : de profil (un œil, le nez, l'oreille, les cheveux vers l'arrière)
// ou de face (deux yeux, la bouche, les cheveux des deux côtés).
// Les coiffures (version 23, choix de Kevin). La première de chaque liste est
// celle par défaut : des cheveux longs et lâchés pour elle, courts pour lui.
// Chacun peut changer dans Practice (liste « Hair »), le choix est gardé dans
// le navigateur (iaYoga.coiffure), une coiffure pour chaque personnage.
const COIFFURES = {
    femme: [
        { valeur: "longs", texte: "Long" },
        { valeur: "queue", texte: "Ponytail" },
        { valeur: "chignon", texte: "Bun" },
        { valeur: "tresse", texte: "Braid" },
        { valeur: "carre", texte: "Bob" },
    ],
    homme: [
        { valeur: "court", texte: "Short" },
        { valeur: "houppe", texte: "Quiff" },
        { valeur: "chignon-homme", texte: "Man bun" },
        { valeur: "boucle", texte: "Curly" },
    ],
};
const COUPES = {
    femme: COIFFURES.femme.map((coiffure) => coiffure.valeur),
    homme: COIFFURES.homme.map((coiffure) => coiffure.valeur),
};
const CLE_COIFFURE = "iaYoga.coiffure";

function coupeValide(genre, coupe) {
    const liste = COUPES[genre] || COUPES.femme;
    return liste.includes(coupe) ? coupe : liste[0];
}

// Les coiffures choisies, par personnage : { femme: "longs", homme: "court" }.
// Gardées aussi en mémoire : Practice redessine le personnage à chaque image
// de l'animation, inutile de relire le navigateur à chaque fois.
let coiffuresEnMemoire = null;

function lireCoiffures() {
    if (coiffuresEnMemoire) return { ...coiffuresEnMemoire };
    let gardees = {};
    try {
        gardees = JSON.parse(localStorage.getItem(CLE_COIFFURE)) || {};
    } catch (erreur) {
        gardees = {};
    }
    coiffuresEnMemoire = { femme: coupeValide("femme", gardees.femme), homme: coupeValide("homme", gardees.homme) };
    return { ...coiffuresEnMemoire };
}

function lireCoupe(genre) {
    return lireCoiffures()[genre === "homme" ? "homme" : "femme"];
}

function changerCoupe(genre, coupe) {
    const coiffures = lireCoiffures();
    const cle = genre === "homme" ? "homme" : "femme";
    coiffures[cle] = coupeValide(cle, coupe);
    coiffuresEnMemoire = coiffures;
    try {
        localStorage.setItem(CLE_COIFFURE, JSON.stringify(coiffures));
    } catch (erreur) {
        // Navigation privée : le choix vaut seulement pour cette page.
    }
    // Les personnages de ce genre déjà affichés sont redessinés.
    if (typeof document !== "undefined") {
        for (const svg of document.querySelectorAll("svg.avatar[data-points]")) {
            if (svg.dataset.genre === cle && svg.dataset.coupe !== coiffures[cle]) {
                remplirAvatar(svg, JSON.parse(svg.dataset.points), cle);
            }
        }
    }
    return coiffures[cle];
}

function dessinerTete(P, haut, sens, deFace, genre, R, coupe) {
    coupe = coupeValide(genre, coupe);
    const groupe = creerForme("g", { class: "tete-humain coupe-" + coupe });
    const centre = P.tete;
    const cote = deFace ? quartDeTour(haut) : foisP(quartDeTour(haut), sens);
    // un point sur le cercle de la tête : angle 0 = le sommet, 90° = le visage (ou le côté)
    const degre = Math.PI / 180;
    const point = (angle, rayon) => plusP(centre, plusP(foisP(haut, Math.cos(angle * degre) * rayon), foisP(cote, Math.sin(angle * degre) * rayon)));
    const formes = [];
    const elastiques = [];
    // Version 38 : allongé, les cheveux se posent au sol (y = 95) au lieu de passer dessous.
    const auSol = ([x, y], rayon) => [x, Math.min(y, 94.8 - rayon)];

    // 1. Les cheveux derrière la tête (dessinés avant le visage)
    if (coupe === "longs") {
        if (deFace) {
            // de chaque côté du visage, jusque sous les épaules
            for (const s of [-1, 1]) {
                const depart = point(s * 72, R * 0.92);
                const bas = plusP(point(s * 112, R * 1.05), foisP(haut, -7.5));
                formes.push([cheminSegment(depart, bas, 2.2, 1.7), "cheveux"]);
            }
        } else {
            // des cheveux lâchés qui tombent dans le dos (la longueur de la tresse)
            const direction = unitaire(plusP(foisP(haut, -1), foisP(cote, -0.3)));
            const depart = point(-100, R * 0.62);
            const bas = plusP(depart, foisP(direction, 10.5));
            formes.push([cheminSegment(auSol(depart, R * 0.72), auSol(bas, 1.5), R * 0.72, 1.5), "cheveux"]);
            // une mèche un peu plus en arrière, pour le volume
            const depart2 = point(-125, R * 0.75);
            formes.push([cheminSegment(auSol(depart2, 1.9), auSol(plusP(depart2, plusP(foisP(direction, 8.5), foisP(cote, -0.6))), 1.1), 1.9, 1.1), "cheveux"]);
        }
    } else if (coupe === "queue") {
        if (deFace) {
            for (const s of [-1, 1]) formes.push([cheminSegment(point(s * 68, R * 0.95), point(s * 128, R * 1.02), 1.9, 1.3), "cheveux"]);
        } else {
            // une queue de cheval, attachée haut
            const attache = point(-72, R * 0.98);
            const pointe = plusP(attache, plusP(foisP(cote, -2.6), foisP(haut, -4.4)));
            formes.push([cheminSegment(attache, entre(attache, pointe, 0.5), 1.9, 1.75), "cheveux"]);
            formes.push([cheminSegment(entre(attache, pointe, 0.5), pointe, 1.75, 0.8), "cheveux"]);
            elastiques.push(cheminSegment(point(-72, R * 0.92), point(-76, R * 1.12), 0.75, 0.75));
        }
    } else if (coupe === "chignon") {
        // un chignon rond, haut sur la tête
        const position = deFace ? point(0, R * 1.12) : point(-48, R * 1.1);
        formes.push([cheminCercle(position, 2.5), "cheveux chignon"]);
        if (!deFace) elastiques.push(cheminSegment(point(-48, R * 0.9), point(-50, R * 1.0), 0.7, 0.7));
    } else if (coupe === "tresse") {
        if (deFace) {
            for (const s of [-1, 1]) formes.push([cheminSegment(point(s * 70, R * 0.95), point(s * 112, R * 1.0), 1.6, 1.2), "cheveux"]);
        } else {
            // une tresse qui tombe dans le dos : des maillons de plus en plus petits
            const direction = unitaire(plusP(foisP(haut, -1), foisP(cote, -0.35)));
            let maillon = point(-112, R * 0.9);
            for (const rayon of [1.6, 1.45, 1.3, 1.15, 0.95]) {
                formes.push([cheminCercle(maillon, rayon), "cheveux maillon"]);
                maillon = plusP(maillon, foisP(direction, rayon * 1.55));
            }
            elastiques.push(cheminSegment(maillon, plusP(maillon, foisP(direction, -0.4)), 0.65, 0.65));
        }
    } else if (coupe === "carre") {
        // un carré : les cheveux descendent jusqu'au menton
        if (deFace) {
            for (const s of [-1, 1]) formes.push([cheminSegment(point(s * 66, R * 0.98), point(s * 132, R * 1.08), 2.3, 2.1), "cheveux"]);
        } else {
            formes.push([cheminSegment(point(-70, R * 0.55), point(-150, R * 0.75), R * 0.75, R * 0.55), "cheveux"]);
        }
    } else if (coupe === "chignon-homme") {
        const position = deFace ? point(0, R * 1.1) : point(-62, R * 1.12);
        formes.push([cheminCercle(position, 1.8), "cheveux chignon"]);
    }

    // Le visage et les oreilles
    formes.push([cheminCercle(centre, R), "peau visage"]);
    if (deFace) {
        for (const s of [-1, 1]) formes.push([cheminCercle(point(s * 92, R * 0.98), 1.05), "peau oreille"]);
    } else {
        const nez = point(96, R - 0.35);
        formes.push([cheminSegment(nez, plusP(nez, plusP(foisP(cote, 1.05), foisP(haut, -0.65))), 0.85, 0.45), "peau nez"]);
        formes.push([cheminCercle(point(-12, R * 0.12), 1.15), "peau oreille"]);
    }
    couche(groupe, formes);

    // La coupe : une calotte de cheveux sur le haut (et l'arrière) de la tête
    const ANGLES_CALOTTE = { longs: [64, -150], queue: [62, -128], chignon: [62, -128], tresse: [62, -128], carre: [66, -160],
        court: [58, -104], houppe: [58, -104], "chignon-homme": [60, -118], boucle: [60, -112] };
    const [debut, fin] = deFace ? (coupe === "carre" || coupe === "longs" ? [70, -70] : [64, -64]) : ANGLES_CALOTTE[coupe];
    // Des boucles (avant la calotte, qui les recouvre à moitié) ou une houppe sur le devant
    if (coupe === "boucle") {
        const [de, a] = deFace ? [-78, 78] : [fin, debut];
        for (let angle = de; angle <= a; angle += 24) {
            groupe.append(creerForme("path", { d: cheminCercle(point(angle, R + 0.25), 1.55), class: "cheveux calotte boucle" }));
        }
    }
    if (coupe === "houppe") {
        groupe.append(creerForme("path", { d: cheminCercle(deFace ? point(24, R + 0.1) : point(40, R + 0.1), 2.2), class: "cheveux calotte houppe" }));
    }
    const Rc = R + 0.35;
    const p1 = point(debut, Rc);
    const p2 = point(fin, Rc);
    const determinant = haut[0] * cote[1] - haut[1] * cote[0];
    const balayage = determinant > 0 ? 0 : 1;
    const grandArc = Math.abs(debut - fin) > 180 ? 1 : 0;
    // La limite des cheveux sur le front : de face, une raie sur le côté (deux arrondis) ;
    // de profil, elle passe au-dessus de l'oreille.
    const ecrire = (p) => nombre(p[0]) + " " + nombre(p[1]);
    let retour;
    if (deFace) {
        const raie = point(-22, R * 0.74);
        retour = " Q" + ecrire(point(-48, R * 0.5)) + " " + ecrire(raie) + " Q" + ecrire(point(30, R * 0.45)) + " " + ecrire(p1);
    } else {
        retour = " Q" + ecrire(plusP(point(-35, R * 0.2), foisP(haut, 0.4))) + " " + ecrire(p1);
    }
    groupe.append(creerForme("path", {
        d: "M" + ecrire(p1) + " A" + Rc + " " + Rc + " 0 " + grandArc + " " + balayage + " " + ecrire(p2) + retour + " Z",
        class: "cheveux calotte",
    }));
    // une mèche, pour la texture
    const m1 = point(deFace ? 30 : 40, R * 0.9);
    const m2 = point(deFace ? -40 : -60, R * 0.78);
    const mc = point(deFace ? 0 : -10, R * 1.05);
    groupe.append(creerForme("path", { d: "M" + nombre(m1[0]) + " " + nombre(m1[1]) + " Q" + nombre(mc[0]) + " " + nombre(mc[1]) + " " + nombre(m2[0]) + " " + nombre(m2[1]), class: "meche" }));
    for (const elastique of elastiques) groupe.append(creerForme("path", { d: elastique, class: "elastique" }));
    if (coupe === "queue" && deFace) groupe.append(creerForme("path", { d: cheminCercle(point(0, R * 1.08), 2.1), class: "cheveux chignon" }));

    // Les yeux, les sourcils, la bouche
    const yeux = deFace ? [point(-32, R * 0.45), point(32, R * 0.45)].map((p) => plusP(p, foisP(haut, -R * 0.42)))
        : [point(66, R * 0.58)];
    for (const oeil of yeux) {
        groupe.append(creerForme("circle", { cx: nombre(oeil[0]), cy: nombre(oeil[1]), r: 0.6, class: "oeil" }));
        const sourcil = plusP(oeil, foisP(haut, 1.25));
        groupe.append(creerForme("path", { d: cheminSegment(plusP(sourcil, foisP(cote, -0.8)), plusP(sourcil, foisP(cote, 0.7)), 0.22, 0.18), class: "sourcil" }));
    }
    const bouche = deFace ? plusP(centre, foisP(haut, -R * 0.55)) : point(118, R * 0.82);
    const largeurBouche = deFace ? 1.1 : 0.6;
    groupe.append(creerForme("path", { d: cheminSegment(plusP(bouche, foisP(cote, -largeurBouche)), plusP(bouche, foisP(cote, largeurBouche)), 0.22, 0.22), class: "bouche" }));
    if (genre === "femme") {
        const joues = deFace ? [-1, 1].map((s) => plusP(point(s * 50, R * 0.6), foisP(haut, -R * 0.3))) : [point(95, R * 0.45)];
        for (const joue of joues) groupe.append(creerForme("circle", { cx: nombre(joue[0]), cy: nombre(joue[1]), r: 1.1, class: "joue" }));
    }
    return groupe;
}

function contoursBusteDeFace(points) {
    const { epaule, epaule2, hanche, hanche2 } = points;
    // Écarte (ou rapproche, si quantite < 0) deux points l'un de l'autre.
    function ecarter(a, b, quantite) {
        const dx = b[0] - a[0];
        const dy = b[1] - a[1];
        const longueur = Math.hypot(dx, dy) || 1;
        const ux = (dx / longueur) * quantite;
        const uy = (dy / longueur) * quantite;
        return [[a[0] - ux, a[1] - uy], [b[0] + ux, b[1] + uy]];
    }
    const [tailleA, tailleB] = ecarter(milieu(epaule, hanche), milieu(epaule2, hanche2), -1.4);
    const [hancheF, hanche2F] = ecarter(hanche, hanche2, 1.4);
    const [epauleH, epaule2H] = ecarter(epaule, epaule2, 1.6);
    const [hancheH, hanche2H] = ecarter(hanche, hanche2, -0.8);
    return {
        neutre: [epaule, epaule2, hanche2, hanche],
        femme: [epaule, epaule2, tailleB, hanche2F, hancheF, tailleA],
        homme: [epauleH, epaule2H, hanche2H, hancheH],
    };
}

// --- Le personnage choisi : femme ou homme (version 21, sans neutre depuis la version 23) ---
// Le choix est gardé dans le navigateur (iaYoga.pantin) et écrit sur la page
// (<html data-pantin="femme">). Changer de personnage redessine ceux de la page.
// Version 23 (décision de Kevin) : plus de personnage neutre. Un ancien choix
// « neutre » devient « femme », le personnage par défaut.
const PANTINS = [
    { valeur: "femme", texte: "Woman" },
    { valeur: "homme", texte: "Man" },
];
const CLE_PANTIN = "iaYoga.pantin";

function pantinValide(valeur) {
    return PANTINS.some((pantin) => pantin.valeur === valeur) ? valeur : "femme";
}

function lirePantin() {
    try {
        return pantinValide(localStorage.getItem(CLE_PANTIN));
    } catch (erreur) {
        return "femme";
    }
}

function appliquerPantin(valeur = lirePantin()) {
    if (typeof document !== "undefined") document.documentElement.dataset.pantin = pantinValide(valeur);
}

function changerPantin(valeur) {
    const propre = pantinValide(valeur);
    try {
        localStorage.setItem(CLE_PANTIN, propre);
    } catch (erreur) {
        // Navigation privée : le choix vaut seulement pour cette page.
    }
    appliquerPantin(propre);
    // Les personnages déjà affichés sont redessinés avec le nouveau choix.
    if (typeof document !== "undefined") {
        for (const svg of document.querySelectorAll("svg.avatar[data-points]")) {
            if (svg.dataset.genre !== propre) remplirAvatar(svg, JSON.parse(svg.dataset.points), propre);
        }
    }
    return propre;
}

appliquerPantin();

// --- Le côté gauche (version 19) ---
// Avant, le pantin du côté gauche était retourné (en miroir) : il regardait alors
// de l'autre côté, et l'enchaînement perdait sa logique. Maintenant :
// - de profil, il regarde toujours du même côté : on échange seulement ses deux
//   jambes et ses deux bras (la jambe de devant passe derrière, et l'inverse),
//   comme si on regardait la personne du même endroit ;
// - de face, on le retourne (une image miroir), ce qui est juste de face.
const PAIRES_MEMBRES = [["coude", "coude2"], ["main", "main2"], ["genou", "genou2"], ["cheville", "cheville2"], ["pied", "pied2"]];

function avatarEstDeFace(avatar) {
    return Boolean(avatar && (avatar.epaule2 || avatar.hanche2));
}

function avatarPourCote(avatar, cote) {
    if (cote !== "L" || !avatar) return avatar;
    const points = completerPoints(avatar);
    if (avatarEstDeFace(avatar)) {
        const miroir = {};
        for (const nom in points) miroir[nom] = [100 - points[nom][0], points[nom][1]];
        if (avatar.coussin) miroir.coussin = [100 - avatar.coussin[1], 100 - avatar.coussin[0], avatar.coussin[2]];
        return miroir;
    }
    const echange = { ...points };
    for (const [un, deux] of PAIRES_MEMBRES) {
        echange[un] = points[deux];
        echange[deux] = points[un];
    }
    if (avatar.miroir) echange.miroir = true;
    if (avatar.coussin) echange.coussin = avatar.coussin;
    return echange;
}

// La même posture, avec ses dessins préparés pour ce côté (« R », « L » ou null).
function posturePourCote(posture, cote) {
    if (cote !== "L" || !posture) return posture;
    return {
        ...posture,
        avatar: avatarPourCote(posture.avatar, cote),
        avatarB: posture.avatarB ? avatarPourCote(posture.avatarB, cote) : posture.avatarB,
        avatarFace: posture.avatarFace ? avatarPourCote(posture.avatarFace, cote) : posture.avatarFace,
    };
}

// --- Les parties du corps travaillées (version 19) ---
// On écrit les zones de la posture (« hips hamstrings ») sur le cadre qui contient
// le pantin : style.css colore alors en pêche les membres concernés. Comme c'est
// le cadre qui porte l'information, elle reste quand le pantin est redessiné.
function marquerZonesTravaillees(cadre, posture) {
    cadre.dataset.zones = (posture && posture.zones || []).join(" ");
    cadre.classList.add("avec-zones");
}

// --- Les deux vues : de profil et de face ---

// La posture peut-elle se voir de face ?
function aUneVueDeFace(posture) {
    return Boolean(posture.avatarFace);
}

// La vue affichée d'abord pour cette posture.
function vueParDefaut(posture) {
    return aUneVueDeFace(posture) && posture.vueParDefaut === "face" ? "face" : "profil";
}

// Le pantin à dessiner pour cette vue (de profil s'il n'y a pas de vue de face).
function avatarSelonVue(posture, vue) {
    return vue === "face" && aUneVueDeFace(posture) ? posture.avatarFace : posture.avatar;
}

// Le petit bouton « Side / Front » : deux boutons, celui de la vue choisie est enfoncé.
// surChangement(vue) est appelée quand on clique sur l'autre vue.
function creerChoixVue(vueInitiale, surChangement) {
    const zone = document.createElement("div");
    zone.className = "choix-vue";
    zone.setAttribute("role", "group");
    zone.setAttribute("aria-label", "View");
    const boutons = [["profil", "Side"], ["face", "Front"]].map(([vue, texte]) => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.textContent = texte;
        bouton.dataset.vue = vue;
        bouton.addEventListener("click", () => {
            choisir(vue);
            surChangement(vue);
        });
        return bouton;
    });
    function choisir(vue) {
        for (const bouton of boutons) bouton.setAttribute("aria-pressed", bouton.dataset.vue === vue);
    }
    choisir(vueInitiale);
    zone.append(...boutons);
    zone.choisir = choisir; // pour changer la vue affichée depuis l'extérieur
    return zone;
}

// --- Les postures dynamiques ---
// Une posture dynamique a deux formes (avatar et avatarB). Pour les petites
// cartes, on dessine les deux formes l'une sur l'autre, et le CSS les fait
// apparaître tour à tour (voir .avatar-dynamique dans style.css) : une forme
// à l'inspiration, l'autre à l'expiration.
// Si la personne a demandé moins d'animations, le CSS les met côte à côte.

// La durée d'une respiration vient de flows.js (2,5 s), quand il est chargé.
function dureeCycleDynamique() {
    return typeof DUREE_RESPIRATION === "number" ? DUREE_RESPIRATION : 2.5;
}

function dessinerAvatarDynamique(posture) {
    const zone = document.createElement("div");
    zone.className = "avatar-dynamique";
    zone.style.setProperty("--cycle", dureeCycleDynamique() + "s");
    zone.setAttribute("role", "img");
    zone.setAttribute("aria-label", posture.phases.join(", "));
    const formeA = dessinerAvatar(posture.avatar);
    formeA.classList.add("forme-a");
    const formeB = dessinerAvatar(posture.avatarB);
    formeB.classList.add("forme-b");
    zone.append(formeA, formeB);
    return zone;
}

// Dessine n'importe quelle posture : fixe ou dynamique, dans sa vue par défaut.
function dessinerPosture(posture, vue = vueParDefaut(posture)) {
    return posture.dynamique ? dessinerAvatarDynamique(posture) : dessinerAvatar(avatarSelonVue(posture, vue));
}

// --- Dessiner seulement ce qui se voit (version 38, pour les téléphones lents) ---
// Dans les longues listes (la bibliothèque, les flows), on pose d'abord un cadre vide de la
// bonne taille ; le personnage est dessiné juste avant d'arriver à l'écran. Avant, la page
// Flows dessinait d'un coup plus de 1 000 personnages, même cachés.
let guetteurDessins = null;

function dessinerPlusTard(posture, vue = vueParDefaut(posture)) {
    if (typeof IntersectionObserver !== "function" || posture.dynamique) return dessinerPosture(posture, vue);
    if (!guetteurDessins) {
        guetteurDessins = new IntersectionObserver((vus) => {
            for (const { isIntersecting, target } of vus) {
                if (!isIntersecting) continue;
                guetteurDessins.unobserve(target);
                remplirAvatar(target, target.avatarADessiner);
            }
        }, { rootMargin: "400px", scrollMargin: "300px" }); // scrollMargin : les bandes qui défilent de côté
    }
    const svg = creerForme("svg", { viewBox: "0 0 100 100", class: "avatar", "aria-hidden": "true" });
    svg.avatarADessiner = avatarSelonVue(posture, vue);
    guetteurDessins.observe(svg);
    return svg;
}

// Dessine un petit bonhomme (un « pantin ») à partir des articulations
// d'une posture. C'est la base du futur pantin animé de l'appli.

// Les « os » du squelette : chaque paire relie deux articulations.
// On dessine d'abord les membres « de derrière » (plus clairs),
// puis ceux « de devant », pour donner un effet de profondeur.
const OS = [
    ["epaule", "coude2", "arriere"],    // bras de derrière
    ["coude2", "main2", "arriere"],
    ["hanche", "genou2", "arriere"],    // jambe de derrière
    ["genou2", "cheville2", "arriere"],
    ["cheville2", "pied2", "arriere"],
    ["epaule", "hanche", "devant"],     // le tronc
    ["epaule", "tete", "devant"],       // le cou
    ["hanche", "genou", "devant"],      // jambe de devant
    ["genou", "cheville", "devant"],
    ["cheville", "pied", "devant"],
    ["epaule", "coude", "devant"],      // bras de devant
    ["coude", "main", "devant"],
];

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

// Si le second bras ou la seconde jambe n'est pas précisé,
// on reprend la position du premier.
function completerPoints(avatar) {
    return {
        ...avatar,
        coude2: avatar.coude2 || avatar.coude,
        main2: avatar.main2 || avatar.main,
        genou2: avatar.genou2 || avatar.genou,
        cheville2: avatar.cheville2 || avatar.cheville,
        pied2: avatar.pied2 || avatar.pied,
    };
}

// Calcule une position « entre deux postures » : t = 0 donne la première,
// t = 1 donne la seconde, t = 0.5 le milieu. C'est ce qui anime le pantin.
function melangerPostures(avatarDepart, avatarArrivee, t) {
    const depart = completerPoints(avatarDepart);
    const arrivee = completerPoints(avatarArrivee);
    const resultat = {};
    for (const articulation in arrivee) {
        const a = depart[articulation];
        const b = arrivee[articulation];
        resultat[articulation] = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    }
    return resultat;
}

function dessinerAvatar(avatar) {
    const points = completerPoints(avatar);

    const svg = creerForme("svg", { viewBox: "0 0 100 100", class: "avatar" });

    // Le sol
    svg.append(creerForme("line", { x1: 5, y1: 95, x2: 95, y2: 95, class: "sol" }));

    // Les os
    for (const [debut, fin, cote] of OS) {
        const a = points[debut];
        const b = points[fin];
        svg.append(creerForme("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "os " + cote }));
    }

    // La tête
    svg.append(creerForme("circle", { cx: points.tete[0], cy: points.tete[1], r: 6, class: "tete" }));

    return svg;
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

// Dessine n'importe quelle posture : fixe ou dynamique.
function dessinerPosture(posture) {
    return posture.dynamique ? dessinerAvatarDynamique(posture) : dessinerAvatar(posture.avatar);
}

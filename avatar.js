// Dessine un petit bonhomme (un « pantin ») à partir des articulations
// d'une posture : un buste en forme de capsule, des membres arrondis
// (les bras plus fins que les jambes), des mains, des pieds et une tête.

// Les membres : chaque ligne relie deux articulations. Le 3e mot dit si le
// membre est « derrière » (plus clair) ou « devant », le 4e quelle partie
// du corps c'est (pour son épaisseur, voir .avatar dans style.css).
// On dessine d'abord les membres de derrière, puis le buste, puis ceux de
// devant, pour donner un effet de profondeur.
const MEMBRES_DERRIERE = [
    ["hanche2", "genou2", "arriere", "cuisse"],      // jambe de derrière
    ["genou2", "cheville2", "arriere", "tibia"],
    ["cheville2", "pied2", "arriere", "pied"],
    ["epaule2", "coude2", "arriere", "bras"],        // bras de derrière
    ["coude2", "main2", "arriere", "avant-bras"],
];
const MEMBRES_DEVANT = [
    ["hanche", "genou", "devant", "cuisse"],         // jambe de devant
    ["genou", "cheville", "devant", "tibia"],
    ["cheville", "pied", "devant", "pied"],
    ["epaule", "coude", "devant", "bras"],           // bras de devant
    ["coude", "main", "devant", "avant-bras"],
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

// Si le second bras ou la seconde jambe n'est pas précisé, on reprend la
// position du premier. De profil, les deux épaules (et les deux hanches)
// sont au même endroit ; de face, epaule2 et hanche2 sont précisées.
function completerPoints(avatar) {
    return {
        ...avatar,
        epaule2: avatar.epaule2 || avatar.epaule,
        hanche2: avatar.hanche2 || avatar.hanche,
        coude2: avatar.coude2 || avatar.coude,
        main2: avatar.main2 || avatar.main,
        genou2: avatar.genou2 || avatar.genou,
        cheville2: avatar.cheville2 || avatar.cheville,
        pied2: avatar.pied2 || avatar.pied,
    };
}

// Le milieu de deux points.
function milieu(a, b) {
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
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

    function dessinerMembres(liste) {
        for (const [debut, fin, cote, partie] of liste) {
            const a = points[debut];
            const b = points[fin];
            svg.append(creerForme("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: "os " + cote + " " + partie }));
        }
    }
    function dessinerMain(point, cote) {
        svg.append(creerForme("circle", { cx: point[0], cy: point[1], r: 2.6, class: "main " + cote }));
    }

    dessinerMembres(MEMBRES_DERRIERE);
    dessinerMain(points.main2, "arriere");

    // Le buste : un polygone épaule → épaule 2 → hanche 2 → hanche, avec un
    // trait épais aux bords arrondis. De profil, il devient une « capsule ».
    const contour = [points.epaule, points.epaule2, points.hanche2, points.hanche]
        .map((p) => p[0] + "," + p[1]).join(" ");
    // De face, le polygone a déjà de la largeur : on lui met un contour plus fin.
    const deFace = points.epaule2 !== points.epaule || points.hanche2 !== points.hanche;
    svg.append(creerForme("polygon", { points: contour, class: deFace ? "torse de-face" : "torse" }));

    // Le cou et la tête
    const cou = milieu(points.epaule, points.epaule2);
    svg.append(creerForme("line", { x1: cou[0], y1: cou[1], x2: points.tete[0], y2: points.tete[1], class: "os devant cou" }));
    svg.append(creerForme("circle", { cx: points.tete[0], cy: points.tete[1], r: 6.5, class: "tete" }));

    dessinerMembres(MEMBRES_DEVANT);
    dessinerMain(points.main, "devant");

    return svg;
}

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
        return miroir;
    }
    const echange = { ...points };
    for (const [un, deux] of PAIRES_MEMBRES) {
        echange[un] = points[deux];
        echange[deux] = points[un];
    }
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

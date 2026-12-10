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
    // « tient » (version 21) n'est pas une articulation : on le met de côté.
    const { tient, ...articulations } = avatar;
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

    // Version 22 (remarque de Kevin : « brouillon » quand les membres se croisent) :
    // chaque membre peut avoir un « contour », un trait un peu plus large de la couleur
    // du fond, dessiné juste avant lui. Là où un bras passe devant le buste ou une
    // jambe, on voit alors une fine séparation, comme dans un dessin au trait.
    // Les contours d'un groupe sont dessinés tous ensemble avant ses membres, pour ne
    // pas couper le genou ou le coude du même membre.
    // « main » : le point de la main au bout de ce groupe (un bras), ou rien (une jambe).
    function dessinerMembres(liste, avecContour, main = null) {
        if (avecContour) {
            liste.forEach(([debut, fin, , partie], numero) => {
                if (partie === "pied") {
                    svg.append(formePied(points[debut], points[fin], "contour contour-pied"));
                } else if (numero === 0) {
                    // Contre le buste (hanche, épaule), pas de contour : il le couperait.
                    svg.append(trait(pointVers(points[debut], points[fin], 6), points[fin], "contour racine " + partie));
                } else {
                    svg.append(trait(points[debut], points[fin], "contour " + partie));
                }
            });
            if (main) svg.append(creerForme("circle", { cx: main[0], cy: main[1], r: 3.8, class: "contour-main" }));
        }
        for (const [debut, fin, cote, partie] of liste) {
            // Le pied : une forme plus large au talon qu'aux orteils, pour voir où il pointe.
            if (partie === "pied") svg.append(formePied(points[debut], points[fin], "pied-forme " + cote));
            else svg.append(trait(points[debut], points[fin], "os " + cote + " " + partie));
        }
    }
    function trait(a, b, classe) {
        return creerForme("line", { x1: a[0], y1: a[1], x2: b[0], y2: b[1], class: classe });
    }
    function dessinerMain(point, cote) {
        svg.append(creerForme("circle", { cx: point[0], cy: point[1], r: 2.6, class: "main " + cote }));
    }

    // Derrière (teinte claire) : la jambe, puis le bras, séparé de la jambe par son contour.
    dessinerMembres(MEMBRES_DERRIERE.slice(0, 3), false);
    dessinerMembres(MEMBRES_DERRIERE.slice(3), true, points.main2);
    dessinerMain(points.main2, "arriere");

    // Le buste. De face : un polygone épaule → épaule 2 → hanche 2 → hanche, avec un
    // contour arrondi. De profil (version 21) : deux parties, le bassin (hanche → taille)
    // et la poitrine (taille → épaule), pour que le dos puisse se creuser ou s'arrondir.
    // Leurs épaisseurs changent avec le pantin choisi (femme, homme, neutre : style.css).
    const deFace = points.epaule2 !== points.epaule || points.hanche2 !== points.hanche;
    if (deFace) {
        // Trois silhouettes de buste ; style.css montre celle du pantin choisi.
        for (const [forme, contour] of Object.entries(contoursBusteDeFace(points))) {
            svg.append(creerForme("polygon", {
                points: contour.map((p) => p[0] + "," + p[1]).join(" "),
                class: "torse de-face forme-" + forme,
            }));
        }
    } else {
        const { hanche, taille, epaule } = points;
        svg.append(creerForme("line", { x1: hanche[0], y1: hanche[1], x2: taille[0], y2: taille[1], class: "torse torse-bas" }));
        svg.append(creerForme("line", { x1: taille[0], y1: taille[1], x2: epaule[0], y2: epaule[1], class: "torse torse-haut" }));
    }

    // Le cou et la tête
    const cou = milieu(points.epaule, points.epaule2);
    svg.append(creerForme("line", { x1: cou[0], y1: cou[1], x2: points.tete[0], y2: points.tete[1], class: "os devant cou" }));
    svg.append(creerForme("circle", { cx: points.tete[0], cy: points.tete[1], r: 6.5, class: "tete" }));
    dessinerCheveux(svg, cou, points.tete);

    // Devant (teinte foncée) : la jambe, puis le bras, chacun avec son contour.
    dessinerMembres(MEMBRES_DEVANT.slice(0, 3), true);
    dessinerMembres(MEMBRES_DEVANT.slice(3), true, points.main);
    dessinerMain(points.main, "devant");

    return svg;
}

// Le point à « distance » de a, en allant vers b (au plus à mi-chemin).
function pointVers(a, b, distance) {
    const longueur = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    const t = Math.min(distance / longueur, 0.5);
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
}

// Le pied (version 22) : une forme effilée de la cheville (le talon, plus large et un
// peu en arrière) jusqu'aux orteils (plus fins). Testée : la pointe est bien sur « pied ».
function contourPied(cheville, pied) {
    const dx = pied[0] - cheville[0];
    const dy = pied[1] - cheville[1];
    const longueur = Math.hypot(dx, dy) || 1;
    const ux = dx / longueur;
    const uy = dy / longueur;
    const talon = [cheville[0] - ux * 1.2, cheville[1] - uy * 1.2];
    const largeurTalon = 1.9;
    const largeurOrteils = 1.0;
    return [
        [talon[0] - uy * largeurTalon, talon[1] + ux * largeurTalon],
        [pied[0] - uy * largeurOrteils, pied[1] + ux * largeurOrteils],
        [pied[0] + uy * largeurOrteils, pied[1] - ux * largeurOrteils],
        [talon[0] + uy * largeurTalon, talon[1] - ux * largeurTalon],
    ];
}

function formePied(cheville, pied, classe) {
    return creerForme("polygon", { points: contourPied(cheville, pied).map((p) => p[0] + "," + p[1]).join(" "), class: classe });
}

// Le buste vu de face, pour chaque pantin : neutre (comme avant), femme (taille
// plus fine, hanches plus larges) et homme (épaules plus larges, hanches plus étroites).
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

// --- Les cheveux (version 21) ---
// Ils suivent l'axe cou → tête, sans avoir besoin de savoir de quel côté le pantin
// regarde : un chignon au sommet de la tête (pantin femme) et des cheveux courts
// (pantin homme). Les deux sont toujours dessinés ; style.css montre seulement
// ceux du pantin choisi (aucun pour le pantin neutre).
function dessinerCheveux(svg, cou, tete) {
    const dx = tete[0] - cou[0];
    const dy = tete[1] - cou[1];
    const longueur = Math.hypot(dx, dy) || 1;
    const axe = [dx / longueur, dy / longueur];
    const rayon = 6.5;
    const chignon = [tete[0] + axe[0] * (rayon + 1.6), tete[1] + axe[1] * (rayon + 1.6)];
    svg.append(creerForme("circle", { cx: chignon[0], cy: chignon[1], r: 3.5, class: "cheveux cheveux-femme" }));
    // Les cheveux courts : la moitié haute de la tête, un peu plus large qu'elle.
    const angle = Math.atan2(axe[1], axe[0]);
    const r = rayon + 0.6;
    const point = (decalage) => [tete[0] + Math.cos(angle + decalage) * r, tete[1] + Math.sin(angle + decalage) * r];
    const debut = point(-1.35);
    const fin = point(1.35);
    const chemin = "M " + debut[0] + " " + debut[1] + " A " + r + " " + r + " 0 0 1 " + fin[0] + " " + fin[1] + " Z";
    svg.append(creerForme("path", { d: chemin, class: "cheveux cheveux-homme" }));
}

// --- Le pantin choisi : femme, homme ou neutre (version 21) ---
// Le choix est gardé dans le navigateur (iaYoga.pantin) et écrit sur la page
// (<html data-pantin="femme">) : style.css change alors la silhouette de tous
// les pantins de la page, sans les redessiner.
const PANTINS = [
    { valeur: "neutre", texte: "Neutral" },
    { valeur: "femme", texte: "Woman" },
    { valeur: "homme", texte: "Man" },
];
const CLE_PANTIN = "iaYoga.pantin";

function pantinValide(valeur) {
    return PANTINS.some((pantin) => pantin.valeur === valeur) ? valeur : "neutre";
}

function lirePantin() {
    try {
        return pantinValide(localStorage.getItem(CLE_PANTIN));
    } catch (erreur) {
        return "neutre";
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

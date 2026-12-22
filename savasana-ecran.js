// L'écran de Savasana (version 21, idée de Kevin) : pendant la relaxation finale,
// l'écran se change en un paysage calme (crépuscule sur un lac, mer de nuit, montagnes
// dans la brume), dessiné en SVG ici même (aucune image à télécharger, rien de copié),
// qui change en fondu toutes les 45 secondes. La musique douce vient de sons.js.
// Les couleurs sont des variables CSS (--scene-…) dans le :root de style.css.
// Avec « réduire les animations » (prefers-reduced-motion), tout reste immobile.

const SCENES_SAVASANA = [
    { id: "lac", nom: "Dusk lake" },
    { id: "mer", nom: "Night sea" },
    { id: "montagnes", nom: "Misty mountains" },
];
const DUREE_SCENE_SAVASANA = 45; // secondes avant de passer au paysage suivant

const PHRASES_ECRAN_SAVASANA = [
    "Let your whole body rest.",
    "Nothing to do. Just breathe.",
    "Let the floor hold you.",
    "Soft face, soft shoulders, soft belly.",
];

// Fonctions pures (testées) : quel paysage, quelle phrase, à quel moment.
// « depart » change d'un jour à l'autre, pour ne pas toujours commencer par le même.
function sceneSavasana(depart, ecoule) {
    const tour = Math.floor(Math.max(0, ecoule) / DUREE_SCENE_SAVASANA);
    const total = SCENES_SAVASANA.length;
    return SCENES_SAVASANA[(((depart + tour) % total) + total) % total];
}

function departSceneSavasana(date) {
    const jour = Math.floor(new Date(date).getTime() / 86400000);
    return jour % SCENES_SAVASANA.length;
}

function phraseEcranSavasana(ecoule) {
    const numero = Math.floor(Math.max(0, ecoule) / 20) % PHRASES_ECRAN_SAVASANA.length;
    return PHRASES_ECRAN_SAVASANA[numero];
}

// --- Le dessin des paysages ---
const ESPACE_SVG = "http://www.w3.org/2000/svg";

function elementSvg(type, attributs = {}) {
    const element = document.createElementNS(ESPACE_SVG, type);
    for (const [nom, valeur] of Object.entries(attributs)) element.setAttribute(nom, valeur);
    return element;
}

// Un dégradé vertical, avec des couleurs prises dans les variables CSS.
function degradeVertical(id, couleurs) {
    const degrade = elementSvg("linearGradient", { id, x1: "0", y1: "0", x2: "0", y2: "1" });
    couleurs.forEach((variable, numero) => {
        const arret = elementSvg("stop", { offset: String(numero / (couleurs.length - 1)) });
        arret.style.stopColor = "var(" + variable + ")";
        degrade.append(arret);
    });
    return degrade;
}

// Une ligne de collines ou de montagnes, de gauche à droite, fermée en bas.
function relief(points, classe) {
    const chemin = "M0 " + points[0] + points.map((y, i) => " L" + (i * 1000 / (points.length - 1)) + " " + y).join("") + " L1000 600 L0 600 Z";
    return elementSvg("path", { d: chemin, class: classe });
}

function dessinerScene(id) {
    const svg = elementSvg("svg", { viewBox: "0 0 1000 600", preserveAspectRatio: "xMidYMid slice", class: "paysage paysage-" + id, "aria-hidden": "true" });
    const defs = elementSvg("defs");
    svg.append(defs);
    if (id === "lac") {
        defs.append(degradeVertical("ciel-lac", ["--scene-lac-ciel-haut", "--scene-lac-ciel-milieu", "--scene-lac-ciel-bas"]));
        svg.append(elementSvg("rect", { width: "1000", height: "600", fill: "url(#ciel-lac)" }));
        svg.append(elementSvg("circle", { cx: "620", cy: "352", r: "46", class: "astre soleil-couchant" }));
        svg.append(relief([360, 330, 300, 320, 345, 330, 350], "relief relief-loin"));
        svg.append(relief([380, 372, 360, 378, 370, 382, 376], "relief relief-pres"));
        svg.append(elementSvg("rect", { y: "380", width: "1000", height: "220", class: "eau" }));
        // Le reflet du soleil sur l'eau : quelques traits qui scintillent doucement.
        for (let i = 0; i < 6; i++) {
            svg.append(elementSvg("rect", { x: String(580 + (i % 2) * 18 - i * 4), y: String(400 + i * 22), width: String(80 - i * 8), height: "3", rx: "1.5", class: "reflet", style: "animation-delay:" + (i * 0.7) + "s" }));
        }
    } else if (id === "mer") {
        defs.append(degradeVertical("ciel-mer", ["--scene-mer-ciel-haut", "--scene-mer-ciel-bas"]));
        svg.append(elementSvg("rect", { width: "1000", height: "600", fill: "url(#ciel-mer)" }));
        // Les étoiles, toujours au même endroit (pas de hasard : le dessin est stable).
        for (let i = 0; i < 40; i++) {
            const x = (i * 137) % 1000;
            const y = (i * 71) % 300;
            svg.append(elementSvg("circle", { cx: String(x), cy: String(y), r: i % 5 === 0 ? "2" : "1.2", class: "etoile", style: "animation-delay:" + ((i % 7) * 0.9) + "s" }));
        }
        svg.append(elementSvg("circle", { cx: "760", cy: "140", r: "34", class: "astre lune" }));
        svg.append(elementSvg("rect", { y: "360", width: "1000", height: "240", class: "eau eau-nuit" }));
        // Les vagues : de longues courbes qui glissent lentement.
        for (let i = 0; i < 4; i++) {
            const y = 390 + i * 50;
            svg.append(elementSvg("path", { d: "M-200 " + y + " Q-100 " + (y - 12) + " 0 " + y + " T200 " + y + " T400 " + y + " T600 " + y + " T800 " + y + " T1000 " + y + " T1200 " + y, class: "vague", style: "animation-delay:" + (i * 1.5) + "s" }));
        }
    } else {
        defs.append(degradeVertical("ciel-montagnes", ["--scene-mont-ciel-haut", "--scene-mont-ciel-bas"]));
        // La brume : une bande douce, transparente en haut et en bas.
        defs.append(degradeVertical("brume-douce", ["--scene-brume-transparente", "--scene-brume", "--scene-brume-transparente"]));
        svg.append(elementSvg("rect", { width: "1000", height: "600", fill: "url(#ciel-montagnes)" }));
        svg.append(relief([300, 220, 260, 180, 240, 200, 280], "montagne montagne-1"));
        svg.append(elementSvg("rect", { x: "-100", y: "230", width: "1200", height: "120", fill: "url(#brume-douce)", class: "brume" }));
        svg.append(relief([380, 320, 350, 300, 340, 310, 360], "montagne montagne-2"));
        svg.append(elementSvg("rect", { x: "-100", y: "340", width: "1200", height: "110", fill: "url(#brume-douce)", class: "brume brume-2" }));
        svg.append(relief([460, 430, 450, 420, 445, 425, 455], "montagne montagne-3"));
    }
    return svg;
}

// --- L'écran lui-même ---
// creerEcranSavasana({ surPause }) renvoie { suivre(actif, ecoule, restant), cacher() }.
// « suivre » est appelé à chaque étape et 10 fois par seconde : l'écran s'ouvre quand
// Savasana tourne, se ferme sinon. « Hide » le ferme jusqu'au prochain Savasana.
function creerEcranSavasana({ surPause }) {
    const ecran = document.createElement("div");
    ecran.className = "ecran-savasana";
    ecran.hidden = true;
    ecran.tabIndex = -1; // pour recevoir Échap (et Espace, qui met en pause)

    const fonds = document.createElement("div");
    fonds.className = "fonds-savasana";
    const paysages = new Map();
    for (const scene of SCENES_SAVASANA) {
        const dessin = dessinerScene(scene.id);
        paysages.set(scene.id, dessin);
        fonds.append(dessin);
    }

    const contenu = document.createElement("div");
    contenu.className = "contenu-savasana";
    const titre = document.createElement("p");
    titre.className = "titre-savasana";
    titre.textContent = "Savasana";
    const phrase = document.createElement("p");
    phrase.className = "phrase-savasana";
    const souffle = document.createElement("span");
    souffle.className = "souffle-savasana";
    souffle.setAttribute("aria-hidden", "true");
    const temps = document.createElement("p");
    temps.className = "temps-savasana";
    temps.setAttribute("aria-label", "Time left");

    const actions = document.createElement("div");
    actions.className = "actions-savasana";
    const boutonPause = document.createElement("button");
    boutonPause.type = "button";
    boutonPause.textContent = "Pause";
    boutonPause.addEventListener("click", () => surPause());
    const boutonCacher = document.createElement("button");
    boutonCacher.type = "button";
    boutonCacher.textContent = "Hide";
    boutonCacher.addEventListener("click", () => cacher(true));
    actions.append(boutonPause, boutonCacher);

    contenu.append(titre, souffle, phrase, temps, actions);
    ecran.append(fonds, contenu);
    document.body.append(ecran);

    let cacheParLaPersonne = false;
    let depart = departSceneSavasana(new Date());
    let sceneActuelle = null;

    function cacher(parLaPersonne = false) {
        if (parLaPersonne) cacheParLaPersonne = true;
        if (ecran.hidden) return;
        ecran.hidden = true;
        document.body.classList.remove("savasana-ouvert");
    }

    function suivre(actif, ecoule, restant) {
        if (!actif) {
            // Fin de Savasana (ou pause) : au prochain, l'écran pourra revenir.
            cacher();
            cacheParLaPersonne = false;
            return;
        }
        if (cacheParLaPersonne) return;
        if (ecran.hidden) {
            ecran.hidden = false;
            document.body.classList.add("savasana-ouvert");
            depart = departSceneSavasana(new Date());
            ecran.focus({ preventScroll: true });
        }
        const scene = sceneSavasana(depart, ecoule);
        if (scene.id !== sceneActuelle) {
            sceneActuelle = scene.id;
            for (const [id, dessin] of paysages) dessin.classList.toggle("visible", id === scene.id);
        }
        const texte = phraseEcranSavasana(ecoule);
        // dataset : le texte affiché peut être traduit (traduction.js), on compare avec l'original.
        if (phrase.dataset.texte !== texte) {
            phrase.dataset.texte = texte;
            phrase.textContent = texte;
        }
        temps.textContent = formaterChrono(restant);
    }

    // Échap ferme l'écran (la séance continue).
    ecran.addEventListener("keydown", (evenement) => {
        if (evenement.key === "Escape") cacher(true);
    });

    return { suivre, cacher };
}

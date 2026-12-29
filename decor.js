// Les décorations de YogaVela (version 27) : le logo (un lotus), le Om, les sept chakras,
// le petit paysage des en-têtes de page (un lotus sur l'eau, le ciel selon l'heure) et les
// ronds dans l'eau quand on appuie sur un bouton.
// Tout est décoratif : caché aux lecteurs d'écran, et immobile si la personne a demandé
// moins d'animations (voir « Version 27 » dans style.css).

// Le moment de la journée, qui choisit les couleurs du ciel. heure : de 0 à 23.
function momentDuJour(heure) {
    if (heure >= 5 && heure < 11) return "matin";
    if (heure >= 11 && heure < 17) return "jour";
    if (heure >= 17 && heure < 21) return "soir";
    return "nuit";
}

// Le logo : un lotus posé sur une vague, dans un carré de 100 × 100.
// Les mêmes courbes sont dans icone.svg et dans scripts/creer-icones.js.
const DESSIN_LOGO =
    '<path class="petale-clair" d="M50 69C58 56 71 50 88 51C83 65 68 73 50 69Z"/>' +
    '<path class="petale-clair" d="M50 69C42 56 29 50 12 51C17 65 32 73 50 69Z"/>' +
    '<path class="petale-peche" d="M50 69C51 50 60 38 76 32C81 49 69 65 50 69Z"/>' +
    '<path class="petale-peche" d="M50 69C49 50 40 38 24 32C19 49 31 65 50 69Z"/>' +
    '<path class="petale-clair" d="M50 20C63 34 63 55 50 69C37 55 37 34 50 20Z"/>' +
    '<path class="vague-logo" d="M30 80Q40 74 50 80T70 80"/>';

// --- Les sept chakras (les « roues » de la tradition du yoga) ---
// Chaque symbole : un lotus avec son nombre de pétales, un cercle et une forme au centre.
// Les couleurs sont dans style.css (--chakra-1 à --chakra-7). Dessins à nous, simplifiés.
const CHAKRAS = [
    { nom: "Root", sanskrit: "Muladhara", petales: 4, centre: '<path d="M34 34H66V66H34Z"/><path d="M38 38H62L50 60Z"/>' },
    { nom: "Sacral", sanskrit: "Svadhisthana", petales: 6, centre: '<path d="M30 52A20 20 0 0 0 70 52A24 24 0 0 1 30 52Z"/>' },
    { nom: "Solar plexus", sanskrit: "Manipura", petales: 10, centre: '<path d="M31 39H69L50 70Z"/>' },
    { nom: "Heart", sanskrit: "Anahata", petales: 12, centre: '<path d="M32 40H68L50 71Z"/><path d="M32 60H68L50 29Z"/>' },
    { nom: "Throat", sanskrit: "Vishuddha", petales: 16, centre: '<path d="M30 38H70L50 72Z"/><circle cx="50" cy="49" r="8"/>' },
    { nom: "Third eye", sanskrit: "Ajna", petales: 2, centre: '<path d="M32 40H68L50 71Z"/><circle cx="50" cy="50" r="4"/>' },
    { nom: "Crown", sanskrit: "Sahasrara", petales: 24, centre: '<circle cx="50" cy="50" r="19"/><circle cx="50" cy="50" r="9"/>' },
];

// Le chakra de chaque page : chacun va bien avec ce qu'on y fait.
const CHAKRA_DES_PAGES = {
    "index.html": 1,      // Poses : la base, la terre
    "flow.html": 2,       // Flows : l'eau, le mouvement
    "dashboard.html": 3,  // Progress : le feu, l'élan
    "seance.html": 4,     // Practice : l'air, le souffle
    "respiration.html": 4, // Breathe : le souffle
    "privacy.html": 5,    // les textes : la parole
    "terms.html": 5,
    "help.html": 5,
    "camera.html": 6,     // Alignment : le regard
    "circuit.html": 6,
};

function chakraDeLaPage(chemin) {
    return CHAKRA_DES_PAGES[chemin.split("/").pop()] || 7; // Today et le questionnaire : la couronne
}

// Les pétales d'un lotus vu de dessus : le même pétale, tourné tout autour du centre.
function dessinPetales(nombre) {
    const demi = Math.min(17, 125 / nombre); // moins il y a de pétales, plus ils sont larges
    const petale = "M" + (50 - demi) + " 21C" + (50 - demi) + " 11 " + (50 - demi / 3) + " 6 50 2C" +
        (50 + demi / 3) + " 6 " + (50 + demi) + " 11 " + (50 + demi) + " 21";
    const depart = nombre === 2 ? 90 : 0; // les deux pétales du troisième œil sont sur les côtés
    let dessin = "";
    for (let i = 0; i < nombre; i++) {
        dessin += '<path d="' + petale + '" transform="rotate(' + (depart + (i * 360) / nombre) + ' 50 50)"/>';
    }
    return dessin;
}

function dessinChakra(numero) {
    const chakra = CHAKRAS[numero - 1];
    return dessinPetales(chakra.petales) + '<circle cx="50" cy="50" r="30"/>' + chakra.centre;
}

function creerChakra(numero) {
    return creerDessinDecoratif("chakra chakra-" + numero, "0 0 100 100", dessinChakra(numero));
}

// Le Om : la vraie lettre, dessinée par la police de l'appareil.
function creerOm() {
    const om = document.createElement("span");
    om.className = "om";
    om.setAttribute("aria-hidden", "true");
    om.textContent = "ॐ";
    return om;
}

// --- Le paysage des en-têtes : un lotus sur l'eau, devant le chakra de la page ---
function petaleDeProfil(angle, longueur, demi, classe) {
    return '<path class="' + classe + '" transform="translate(153 116) rotate(' + angle + ')" d="M0 0C' +
        -demi + " " + -longueur * 0.4 + " " + -demi * 0.8 + " " + -longueur * 0.75 + " 0 " + -longueur + "C" +
        demi * 0.8 + " " + -longueur * 0.75 + " " + demi + " " + -longueur * 0.4 + ' 0 0Z"/>';
}

function dessinEntete(numeroChakra) {
    const petales = [[-74, 50, 12], [74, 50, 12], [-50, 56, 14], [50, 56, 14], [-26, 62, 15], [26, 62, 15]];
    return '<circle class="halo" cx="206" cy="48" r="44"/>' +
        '<svg class="astre chakra-' + numeroChakra + '" x="168" y="10" width="76" height="76" viewBox="0 0 100 100">' +
        dessinChakra(numeroChakra) + "</svg>" +
        '<path class="lune" d="M112 16a13 13 0 1 0 7 19a11 11 0 0 1-7-19Z"/>' +
        '<path class="etoiles" d="M140 14v6M137 17h6M84 40v5M81.500 42.500h5M150 44v4M148 46h4"/>' +
        '<g class="lotus"><ellipse class="feuille" cx="153" cy="118" rx="54" ry="8"/>' +
        petales.map(([angle, longueur, demi], i) =>
            petaleDeProfil(angle, longueur, demi, i % 4 < 2 ? "petale-peche" : "petale-clair")).join("") +
        petaleDeProfil(0, 64, 15, "petale-peche") + "</g>";
}

// Fabrique un dessin SVG décoratif. Les dessins sont écrits par nous (jamais par un
// visiteur) : innerHTML ne présente pas de risque ici.
function creerDessinDecoratif(classe, cadre, dessin) {
    const boite = document.createElement("span");
    boite.className = classe;
    boite.setAttribute("aria-hidden", "true");
    boite.innerHTML = '<svg viewBox="' + cadre + '" focusable="false">' + dessin + "</svg>";
    return boite;
}

function creerLogo() {
    return creerDessinDecoratif("logo", "0 0 100 100", DESSIN_LOGO);
}

function decorerEntetes(heure = new Date().getHours(), chemin = location.pathname) {
    document.documentElement.dataset.moment = momentDuJour(heure);
    for (const entete of document.querySelectorAll(".entete-page")) {
        if (entete.querySelector(".decor-entete")) continue;
        entete.prepend(creerDessinDecoratif("decor-entete", "0 0 260 140", dessinEntete(chakraDeLaPage(chemin))));
    }
}

// Les sept chakras, de la racine à la couronne, et le Om : en bas de chaque page et, sur un
// grand écran, dans les marges (la couronne en haut, comme le long de la colonne vertébrale).
function creerLigneChakras(classe, ordre = [1, 2, 3, 4, 5, 6, 7]) {
    const ligne = document.createElement("div");
    ligne.className = classe;
    ligne.setAttribute("aria-hidden", "true");
    ligne.append(...ordre.map(creerChakra));
    return ligne;
}

function decorerPage() {
    if (document.querySelector(".marge-om")) return;
    const margeOm = document.createElement("div");
    margeOm.className = "marge-om";
    margeOm.setAttribute("aria-hidden", "true");
    margeOm.append(creerChakra(7), creerOm());
    const guide = document.querySelector(".guide-respiration"); // Practice : le souffle
    if (guide) guide.append(creerChakra(4));
    document.body.append(creerLigneChakras("marge-chakras", [7, 6, 5, 4, 3, 2, 1]), margeOm);
}

// Des ronds dans l'eau, à l'endroit où l'on appuie. Un seul écouteur pour toute la page :
// les boutons créés plus tard en profitent aussi.
const BOUTONS_A_ONDES = ".bouton-principal, .bouton-secondaire, .puce, .onglet-mobile, .menu a";

function faireUneOnde(evenement) {
    const bouton = evenement.target.closest ? evenement.target.closest(BOUTONS_A_ONDES) : null;
    if (!bouton || bouton.disabled || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cadre = bouton.getBoundingClientRect();
    const taille = Math.max(cadre.width, cadre.height) * 2;
    const bassin = document.createElement("span"); // garde l'onde à l'intérieur du bouton
    bassin.className = "bassin-onde";
    bassin.setAttribute("aria-hidden", "true");
    const onde = document.createElement("span");
    onde.className = "onde";
    onde.style.width = onde.style.height = taille + "px";
    onde.style.left = evenement.clientX - cadre.left - taille / 2 + "px";
    onde.style.top = evenement.clientY - cadre.top - taille / 2 + "px";
    bassin.append(onde);
    bouton.append(bassin);
    setTimeout(() => bassin.remove(), 650);
}

document.addEventListener("pointerdown", faireUneOnde);

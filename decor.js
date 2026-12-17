// Les décorations de YogaVela (version 27) : le logo en forme de voile, le petit paysage
// des en-têtes de page (un bateau, une vague, le soleil ou la lune selon l'heure) et les
// ronds dans l'eau quand on appuie sur un bouton.
// « Vela » veut dire « voile » en italien et en espagnol.
// Tout est décoratif : caché aux lecteurs d'écran, et immobile si la personne a demandé
// moins d'animations (voir « Version 27 » dans style.css).

// Le moment de la journée, qui choisit les couleurs du ciel. heure : de 0 à 23.
function momentDuJour(heure) {
    if (heure >= 5 && heure < 11) return "matin";
    if (heure >= 11 && heure < 17) return "jour";
    if (heure >= 17 && heure < 21) return "soir";
    return "nuit";
}

// Le logo : deux voiles et une vague, dans un carré de 100 × 100.
// Les mêmes courbes sont dans icone.svg et dans scripts/creer-icones.js.
const DESSIN_LOGO =
    '<path class="voile-avant" d="M53 19C67 30 77 47 79 64H53Z"/>' +
    '<path class="voile-arriere" d="M47 30C45 45 38 57 25 64H47Z"/>' +
    '<path class="vague-logo" d="M24 76Q37 67 50 76T76 76"/>';

// Le paysage des en-têtes : l'astre et le bateau. Les vagues sont dans le CSS.
const DESSIN_ENTETE =
    '<circle class="halo" cx="212" cy="46" r="40"/>' +
    '<circle class="soleil" cx="212" cy="46" r="23"/>' +
    '<path class="lune" d="M222 24a24 24 0 1 0 12 35a20 20 0 0 1-12-35Z"/>' +
    '<path class="oiseaux" d="M60 40q5-6 10 0q5-6 10 0M92 26q4-5 8 0q4-5 8 0"/>' +
    '<g class="bateau">' +
    '<path class="mat" d="M151 38V108"/>' +
    '<path class="grande-voile" d="M154 40C172 56 183 78 185 100H154Z"/>' +
    '<path class="petite-voile" d="M148 52C145 74 136 90 120 100H148Z"/>' +
    '<path class="coque" d="M112 106H194C189 119 181 124 170 124H134C123 124 116 117 112 106Z"/>' +
    "</g>";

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

function decorerEntetes(heure = new Date().getHours()) {
    document.documentElement.dataset.moment = momentDuJour(heure);
    for (const entete of document.querySelectorAll(".entete-page")) {
        if (entete.querySelector(".decor-entete")) continue;
        entete.prepend(creerDessinDecoratif("decor-entete", "0 0 260 140", DESSIN_ENTETE));
    }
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

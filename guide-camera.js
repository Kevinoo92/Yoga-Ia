// Comment poser le téléphone pour la caméra (version 38) : un dessin et quelques conseils,
// montrés dans la bienvenue, sur la page publique et dans l'aide (help.html#camera).
// Il a besoin de donnees.js et avatar.js (le personnage du dessin est le nôtre).

const CONSEILS_CAMERA = [
    ["On the floor, against a wall", "Lean your phone against a wall or a water bottle, screen towards you."],
    ["2 to 3 metres away", "That's 7 to 10 feet. Your whole body should fit, hands and feet included."],
    ["Light in front of you", "Avoid a bright window behind you."],
    ["Turn your side to the phone", "Most poses are checked from the side. The app tells you when to face it instead."],
];

function creerDessinGuide() {
    const svg = creerForme("svg", {
        viewBox: "0 0 320 174", class: "dessin-guide", role: "img",
        "aria-label": "A phone leaning against a wall on the floor, 2 to 3 metres from a person whose whole body is in view, with the light behind the phone.",
    });
    svg.append(
        creerForme("rect", { x: 0, y: 8, width: 12, height: 136, class: "mur-guide" }),
        // la lumière, du côté du téléphone
        creerForme("circle", { cx: 54, cy: 30, r: 10, class: "lampe-guide" }),
        creerForme("path", { d: "M54 12v-6M54 54v-6M72 30h6M30 30h6M67 17l4-4M67 43l4 4M41 17l-4-4M41 43l-4 4", class: "rayons-guide" }),
        // ce que voit la caméra
        creerForme("path", { d: "M27 122L292 10V144H27Z", class: "champ-guide" }),
        creerForme("line", { x1: 0, y1: 144, x2: 320, y2: 144, class: "sol-guide" }),
        creerForme("rect", { x: 14, y: 108, width: 9, height: 36, rx: 2.5, transform: "rotate(-8 18 144)", class: "telephone-guide" }),
        creerForme("path", { d: "M34 156H224M34 152v8M224 152v8", class: "mesure-guide" }),
    );
    const personne = dessinerPosture(trouverPosture("virabhadrasana-2"));
    for (const [nom, valeur] of Object.entries({ x: 160, y: 20, width: 130, height: 130 })) personne.setAttribute(nom, valeur);
    svg.append(personne);
    const distance = creerForme("text", { x: 129, y: 172, "text-anchor": "middle", class: "texte-guide" });
    distance.textContent = "2–3 m · 7–10 ft";
    svg.append(distance);
    return svg;
}

function creerGuideCamera() {
    const zone = document.createElement("div");
    zone.className = "guide-camera";
    const liste = document.createElement("ol");
    for (const [titre, texte] of CONSEILS_CAMERA) {
        const element = document.createElement("li");
        const fort = document.createElement("strong");
        fort.textContent = titre;
        const detail = document.createElement("span");
        detail.textContent = texte;
        element.append(fort, detail);
        liste.append(element);
    }
    zone.append(creerDessinGuide(), liste);
    return zone;
}

// Les pages posent seulement <div data-guide-camera></div> à l'endroit voulu.
for (const place of document.querySelectorAll("[data-guide-camera]")) place.replaceWith(creerGuideCamera());

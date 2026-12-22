// La page publique (version 38) : le dessin du haut et les prix, lus au même endroit que
// l'écran « Unlock YogaVela » (credits.js), pour ne jamais annoncer un ancien prix.

const dessinPresentation = document.getElementById("dessin-presentation");
for (const id of ["vrksasana", "virabhadrasana-2", "padmasana"]) {
    const posture = trouverPosture(id);
    if (posture) dessinPresentation.append(dessinerPosture(posture));
}

for (const place of document.querySelectorAll("[data-prix]")) {
    const offre = OFFRES_YOGAVELA.premium.find((o) => o.id === place.dataset.prix);
    if (offre) place.textContent = offre.prix;
}

// Les liens vers nos réseaux (version 40), seulement ceux remplis dans config.js.
const liens = liensReseaux(RESEAUX_YOGAVELA);
if (liens.length) {
    const liste = document.getElementById("liste-reseaux");
    for (const lien of liens) {
        const element = document.createElement("li");
        const a = document.createElement("a");
        a.className = "lien-reseau";
        a.href = lien.adresse;
        a.target = "_blank";
        a.rel = "noopener";
        a.append(creerElement("strong", "", lien.nom), creerElement("span", "", lien.compte));
        a.setAttribute("aria-label", lien.nom + ", " + lien.compte + " (opens in a new tab)");
        element.append(a);
        liste.append(element);
    }
    document.getElementById("reseaux-presentation").hidden = false;
}

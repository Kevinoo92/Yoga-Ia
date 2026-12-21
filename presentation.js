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

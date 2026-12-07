// La fiche détaillée d'une posture : une fenêtre (<dialog>) qui s'ouvre
// par-dessus la page, avec tout ce qu'il faut savoir sur la posture.
// Elle est utilisée par les pages Poses, Flows et Practice.

// Fabrique une petite section : un titre et une liste de phrases.
function creerSectionFiche(titre, phrases, classe) {
    const section = document.createElement("section");
    section.className = "section-fiche " + (classe || "");
    const h3 = document.createElement("h3");
    h3.textContent = titre;
    const liste = document.createElement("ul");
    for (const phrase of phrases) {
        const element = document.createElement("li");
        element.textContent = phrase;
        liste.append(element);
    }
    section.append(h3, liste);
    return section;
}

// Le dessin : un grand pantin, ou les deux formes côte à côte pour une posture dynamique.
function creerDessinFiche(posture) {
    const zone = document.createElement("div");
    zone.className = "dessin-fiche";
    if (!posture.dynamique) {
        zone.append(dessinerPosture(posture));
        return zone;
    }
    zone.classList.add("deux-formes");
    [posture.avatar, posture.avatarB].forEach((avatar, index) => {
        const forme = document.createElement("figure");
        const legende = document.createElement("figcaption");
        legende.textContent = (index + 1) + ". " + posture.phases[index];
        forme.append(dessinerAvatar(avatar), legende);
        zone.append(forme);
    });
    return zone;
}

// options.surFermeture : une fonction appelée quand la fiche se ferme
// (la page Practice s'en sert pour relancer la séance).
// options.ajout : une fonction ; s'il y en a une, la fiche montre un bouton
// « + Add to my flow » (le sélecteur de postures du créateur de flow).
function ouvrirFiche(idPosture, options = {}) {
    const posture = trouverPosture(idPosture);
    if (!posture) return;

    const fenetre = document.createElement("dialog");
    fenetre.className = "fenetre fiche-posture";
    fenetre.setAttribute("aria-labelledby", "titre-fiche");

    const fermer = document.createElement("button");
    fermer.type = "button";
    fermer.className = "bouton-fermer";
    fermer.textContent = "✕";
    fermer.setAttribute("aria-label", "Close");
    fermer.addEventListener("click", () => fenetre.close());

    // L'en-tête : noms, niveau et catégories
    const titre = document.createElement("h2");
    titre.id = "titre-fiche";
    titre.textContent = posture.nom;
    const sanskrit = document.createElement("p");
    sanskrit.className = "traduction";
    sanskrit.textContent = posture.nomSanskrit;

    const etiquettes = document.createElement("div");
    etiquettes.className = "etiquettes";
    const textesEtiquettes = [posture.niveau, posture.position, ...posture.types];
    if (posture.dynamique) textesEtiquettes.unshift("Dynamic");
    for (const texte of textesEtiquettes) {
        const badge = document.createElement("span");
        badge.className = texte === "Dynamic" ? "badge badge-dynamique" : texte === posture.niveau ? "badge niveau" : "badge clair";
        badge.textContent = texte;
        etiquettes.append(badge);
    }

    const description = document.createElement("p");
    description.className = "description-fiche";
    description.textContent = posture.description;

    const tenue = document.createElement("p");
    tenue.className = "compteur";
    tenue.textContent = posture.dynamique
        ? "Usually repeated " + posture.tenue + " times, one movement per breath."
        : posture.tenue === 1
            ? "Usually a transition: one breath."
            : "Usually held for " + posture.tenue + " breaths" + (posture.deuxCotes ? " on each side." : ".");

    const colonnes = document.createElement("div");
    colonnes.className = "colonnes-fiche";
    colonnes.append(
        creerSectionFiche("Benefits", posture.bienfaits),
        creerSectionFiche("How to do it", posture.conseils),
        creerSectionFiche("Alignment points", posture.alignementCles),
        creerSectionFiche("Take care", posture.precautions, "precautions"));

    const dessin = creerDessinFiche(posture);
    fenetre.append(fermer, dessin);
    // Les postures qui ont une vue de face : un bouton « Side / Front ».
    if (aUneVueDeFace(posture) && !posture.dynamique) {
        const choix = creerChoixVue(vueParDefaut(posture), (vue) => {
            const nouveau = dessinerPosture(posture, vue);
            nouveau.classList.add("apparition");
            dessin.replaceChildren(nouveau);
        });
        const ligneVue = document.createElement("div");
        ligneVue.className = "ligne-vue";
        ligneVue.append(choix);
        fenetre.append(ligneVue);
    }
    fenetre.append(titre, sanskrit, etiquettes, description, tenue, colonnes);

    if (options.ajout) {
        const ajouter = document.createElement("button");
        ajouter.type = "button";
        ajouter.className = "bouton-principal bouton-ajout-fiche";
        ajouter.textContent = "+ Add to my flow";
        ajouter.addEventListener("click", options.ajout);
        fenetre.append(ajouter);
    }

    // Les postures avec des règles d'alignement peuvent être vérifiées à la caméra
    // (pas depuis le sélecteur du créateur de flow, pour ne pas quitter la création).
    if (posture.alignement && !options.ajout) {
        const lien = document.createElement("a");
        lien.className = "bouton-secondaire";
        lien.href = "camera.html?posture=" + encodeURIComponent(posture.id);
        lien.textContent = "🎯 Check alignment with the camera";
        fenetre.append(lien);
    }

    const avertissement = document.createElement("p");
    avertissement.className = "compteur avertissement-demo";
    avertissement.textContent = "These tips don't replace the advice of a teacher or a doctor. Listen to your body.";
    fenetre.append(avertissement);

    // Un clic sur le fond grisé (en dehors de la fenêtre) la ferme aussi.
    // On vérifie que le clic est bien en dehors du rectangle de la fenêtre.
    fenetre.addEventListener("click", (evenement) => {
        const cadre = fenetre.getBoundingClientRect();
        const dehors = evenement.clientX < cadre.left || evenement.clientX > cadre.right ||
            evenement.clientY < cadre.top || evenement.clientY > cadre.bottom;
        if (evenement.target === fenetre && dehors) fenetre.close();
    });
    fenetre.addEventListener("close", () => {
        fenetre.remove();
        if (options.surFermeture) options.surFermeture();
    });
    document.body.append(fenetre);
    fenetre.showModal();
}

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

// Les noms des zones à ménager, pour la note de la fiche.
const NOMS_ZONES_A_MENAGER = { genoux: "knees", dos: "lower back", poignets: "wrists", cou: "neck", grossesse: "pregnancy" };

function creerNoteZonesAMenager(posture) {
    if (typeof lireStockage !== "function" || typeof cleUtilisateur !== "function") return null;
    const profil = lireStockage(cleUtilisateur("iaYoga.quiz"), null);
    const zones = zonesAMenagerPour(posture, profil && Array.isArray(profil.zones) ? profil.zones : []);
    if (zones.length === 0) return null;
    const noms = zones.map((zone) => NOMS_ZONES_A_MENAGER[zone]);
    const texte = zones.includes("grossesse")
        ? "You told us you're pregnant: check the precautions below and ask your doctor or midwife before trying this pose."
        : "You asked to go easy on your " + noms.join(" and ") + ": read the precautions, go gently" +
            (variantesDePosture(posture.id) && variantesDePosture(posture.id).plusFaciles.length > 0 ? ", or try an easier variation below." : ".");
    const note = document.createElement("p");
    note.className = "note-zones-a-menager";
    note.textContent = "💛 " + texte;
    return note;
}

// La mention « ⚠️ High risk » (version 29), la même sur les cartes, la fiche et Practice.
function creerBadgeRisque() {
    const badge = document.createElement("span");
    badge.className = "badge badge-risque";
    badge.textContent = "⚠️ High risk";
    return badge;
}

// Le badge « ⚠️ Expert » (version 31) : cartes, fiche, variantes, créateur de flow.
function creerBadgeExpert() {
    const badge = document.createElement("span");
    badge.className = "badge badge-expert";
    badge.textContent = "⚠️ Expert";
    return badge;
}

// Les badges de prudence d'une posture : Expert, puis High risk (une posture peut avoir les deux).
function badgesPrudence(posture) {
    const badges = [];
    if (estExperte(posture)) badges.push(creerBadgeExpert());
    if (estARisque(posture)) badges.push(creerBadgeRisque());
    return badges;
}

// Le petit texte des listes compactes : « · ⚠️ Expert · ⚠️ High risk ».
function textePrudence(posture) {
    return (estExperte(posture) ? " · ⚠️ Expert" : "") + (estARisque(posture) ? " · ⚠️ High risk" : "");
}

// L'encadré « Expert pose » de la fiche (version 31) : l'avertissement, puis les
// variantes plus faciles à essayer d'abord (un clic ouvre leur fiche avec allerA).
function creerNoteExperte(posture, allerA) {
    if (!estExperte(posture)) return null;
    const note = document.createElement("div");
    note.className = "note-experte";
    note.setAttribute("role", "note");
    const titre = document.createElement("strong");
    titre.textContent = "⚠️ Expert pose · " + categorieExperte(posture);
    const avertissement = document.createElement("p");
    avertissement.textContent = AVERTISSEMENT_EXPERT;
    note.append(titre, avertissement);
    const faciles = variantesPlusFacilesSures(posture);
    if (faciles.length > 0) {
        const ligne = document.createElement("div");
        ligne.className = "faciles-experte";
        const texte = document.createElement("span");
        texte.textContent = "Start with:";
        ligne.append(texte);
        for (const autre of faciles) {
            if (typeof allerA === "function") {
                const bouton = document.createElement("button");
                bouton.type = "button";
                bouton.className = "bouton-secondaire bouton-facile";
                bouton.textContent = autre.nom;
                bouton.setAttribute("aria-label", "Easier variation: " + autre.nom);
                bouton.addEventListener("click", () => allerA(autre.id));
                ligne.append(bouton);
            } else {
                const nom = document.createElement("span");
                nom.className = "badge clair";
                nom.textContent = autre.nom;
                ligne.append(nom);
            }
        }
        note.append(ligne);
    }
    return note;
}

// L'encadré de la fiche : pourquoi cette posture est à risque, et quoi faire.
function creerNoteRisque(posture) {
    const raisons = raisonsRisque(posture);
    if (raisons.length === 0) return null;
    const note = document.createElement("div");
    note.className = "note-risque";
    note.setAttribute("role", "note");
    const titre = document.createElement("strong");
    titre.textContent = "⚠️ High-risk pose";
    const liste = document.createElement("ul");
    for (const raison of raisons) {
        const element = document.createElement("li");
        element.textContent = raison;
        liste.append(element);
    }
    const conseil = document.createElement("p");
    conseil.textContent = "For experienced practitioners only. Learn it in person with a qualified teacher, never from an app alone, and stop at the first pain.";
    note.append(titre, liste, conseil);
    return note;
}

// La section « Variations » : les postures de la même famille (FAMILLES_POSTURES),
// en deux rangées, « Easier » et « More challenging ». Chaque carte ouvre la fiche
// de la variante (allerA). Renvoie null si la posture n'a pas de famille.
function creerSectionVariantes(posture, allerA) {
    const variantes = variantesDePosture(posture.id);
    if (!variantes || typeof allerA !== "function") return null;
    const section = document.createElement("section");
    section.className = "section-fiche variantes-fiche";
    const titre = document.createElement("h3");
    titre.textContent = "Variations · " + variantes.famille;
    section.append(titre);
    const groupes = [["Easier", variantes.plusFaciles], ["More challenging", variantes.plusDifficiles]];
    for (const [nomGroupe, postures] of groupes) {
        if (postures.length === 0) continue;
        const sousTitre = document.createElement("p");
        sousTitre.className = "compteur titre-groupe-variantes";
        sousTitre.textContent = nomGroupe;
        const rangee = document.createElement("div");
        rangee.className = "rangee-variantes";
        for (const autre of postures) {
            const carte = document.createElement("button");
            carte.type = "button";
            carte.className = "carte-variante";
            carte.setAttribute("aria-label", autre.nom + ", " + autre.niveau + " (" + nomGroupe.toLowerCase() + ")");
            const nom = document.createElement("span");
            nom.className = "nom-variante";
            nom.textContent = autre.nom;
            const niveau = document.createElement("span");
            niveau.className = "badge niveau";
            niveau.textContent = autre.niveau;
            carte.append(dessinerPosture(autre), nom, niveau);
            carte.append(...badgesPrudence(autre));
            if (estExperte(autre)) carte.setAttribute("aria-label", carte.getAttribute("aria-label") + ", expert");
            if (estARisque(autre)) carte.setAttribute("aria-label", carte.getAttribute("aria-label") + ", high risk");
            carte.addEventListener("click", () => allerA(autre.id));
            rangee.append(carte);
        }
        section.append(sousTitre, rangee);
    }
    return section;
}

// Le dessin : un grand pantin, ou les deux formes côte à côte pour une posture dynamique.
function creerDessinFiche(posture) {
    const zone = document.createElement("div");
    zone.className = "dessin-fiche";
    marquerZonesTravaillees(zone, posture);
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
// options.liste : les ids des postures voisines (page Poses) : les flèches ‹ ›
// (et les flèches du clavier) passent à la posture précédente ou suivante.
// options.sansActions : pas de boutons qui quittent la page (pendant une séance).
function ouvrirFiche(idPosture, options = {}) {
    if (!trouverPosture(idPosture)) return;

    const fenetre = document.createElement("dialog");
    fenetre.className = "fenetre fiche-posture";
    fenetre.setAttribute("aria-labelledby", "titre-fiche");

    const fermer = document.createElement("button");
    fermer.type = "button";
    fermer.className = "bouton-fermer";
    fermer.textContent = "✕";
    fermer.setAttribute("aria-label", "Close");
    fermer.addEventListener("click", () => fenetre.close());

    // Le contenu change quand on passe à la posture voisine : il est dans sa propre boîte.
    const contenu = document.createElement("div");
    contenu.className = "contenu-fiche";
    fenetre.append(fermer, contenu);

    const liste = Array.isArray(options.liste) ? options.liste : [];
    let idActuel = idPosture;

    function voisine(decalage) {
        const index = liste.indexOf(idActuel);
        if (index === -1 || liste.length < 2) return;
        idActuel = liste[(index + decalage + liste.length) % liste.length];
        remplir(trouverPosture(idActuel));
        fenetre.scrollTop = 0;
    }

    // Un clic sur une variante ouvre sa fiche dans la même fenêtre.
    function allerA(id) {
        if (!trouverPosture(id)) return;
        idActuel = id;
        remplir(trouverPosture(id));
        fenetre.scrollTop = 0;
        const titre = fenetre.querySelector("#titre-fiche");
        if (titre) titre.focus({ preventScroll: true });
    }

    function remplir(posture) {
        contenu.replaceChildren(...contenuFiche(posture, options, liste, voisine, allerA));
    }
    remplir(trouverPosture(idPosture));

    // Les flèches du clavier passent aussi à la posture voisine.
    fenetre.addEventListener("keydown", (evenement) => {
        if (evenement.target.closest("input, select, textarea")) return;
        if (evenement.key === "ArrowRight") voisine(1);
        if (evenement.key === "ArrowLeft") voisine(-1);
    });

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

// Tout ce que la fiche montre pour une posture (renvoie la liste des éléments).
function contenuFiche(posture, options, liste, voisine, allerA) {
    const elements = [];

    // Les flèches ‹ 3 / 12 › pour passer à la posture voisine.
    if (liste.length > 1 && liste.includes(posture.id)) {
        const navigation = document.createElement("div");
        navigation.className = "navigation-fiche";
        const precedente = document.createElement("button");
        precedente.type = "button";
        precedente.className = "bouton-secondaire";
        precedente.textContent = "‹";
        precedente.setAttribute("aria-label", "Previous pose");
        precedente.addEventListener("click", () => voisine(-1));
        const position = document.createElement("span");
        position.className = "compteur";
        position.textContent = (liste.indexOf(posture.id) + 1) + " / " + liste.length;
        const suivante = document.createElement("button");
        suivante.type = "button";
        suivante.className = "bouton-secondaire";
        suivante.textContent = "›";
        suivante.setAttribute("aria-label", "Next pose");
        suivante.addEventListener("click", () => voisine(1));
        navigation.append(precedente, position, suivante);
        elements.push(navigation);
    }

    // L'en-tête : noms, niveau et catégories
    const titre = document.createElement("h2");
    titre.id = "titre-fiche";
    titre.tabIndex = -1;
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

    etiquettes.prepend(...badgesPrudence(posture));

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
    elements.push(dessin);
    // La légende des couleurs : en pêche, les parties qui travaillent le plus.
    if ((posture.zones || []).length > 0) {
        const legende = document.createElement("p");
        legende.className = "compteur legende-zones";
        legende.textContent = "Targeted area" + (posture.zones.length > 1 ? "s" : "") + ": " + posture.zones.join(", ");
        elements.push(legende);
    }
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
        elements.push(ligneVue);
    }
    elements.push(titre, sanskrit, etiquettes, description, tenue);
    const noteExperte = creerNoteExperte(posture, allerA);
    if (noteExperte) elements.push(noteExperte);
    const noteRisque = creerNoteRisque(posture);
    if (noteRisque) elements.push(noteRisque);

    // Version 21 : si la personne a demandé de ménager une zone (profil de pratique,
    // gardé seulement sur cet appareil) et que cette posture la concerne, une note douce.
    const note = creerNoteZonesAMenager(posture);
    if (note) elements.push(note);
    elements.push(colonnes);

    // Les variantes de la même famille : plus faciles, puis plus difficiles.
    const variantes = creerSectionVariantes(posture, allerA);
    if (variantes) elements.push(variantes);

    // Les actions : ajouter à un flow, pratiquer la posture, vérifier l'alignement.
    const actions = document.createElement("div");
    actions.className = "actions-fiche";
    if (options.ajout) {
        const ajouter = document.createElement("button");
        ajouter.type = "button";
        ajouter.className = "bouton-principal bouton-ajout-fiche";
        ajouter.textContent = "+ Add to my flow";
        ajouter.addEventListener("click", () => options.ajout(posture));
        actions.append(ajouter);
    } else if (!options.sansActions) {
        // Pratiquer cette posture seule, avec le lecteur (une tenue plus longue, des deux côtés).
        const pratiquer = document.createElement("a");
        pratiquer.className = "bouton-principal";
        pratiquer.href = "seance.html?posture=" + encodeURIComponent(posture.id);
        pratiquer.textContent = "▶\uFE0E Practice this pose";
        // L'ajouter au flow en création (ou en commencer un nouveau).
        const ajouterFlow = document.createElement("button");
        ajouterFlow.type = "button";
        ajouterFlow.className = "bouton-secondaire";
        const brouillon = typeof lireBrouillon === "function" ? lireBrouillon() : null;
        ajouterFlow.textContent = brouillon && brouillon.etapes.length > 0 ? "+ Add to my draft flow" : "+ Add to a new flow";
        ajouterFlow.addEventListener("click", () => {
            ajouterAuBrouillon(posture);
            window.location.href = "flow.html?creer=1&ajoute=1";
        });
        actions.append(pratiquer, ajouterFlow);
    }

    // Les postures avec des règles d'alignement peuvent être vérifiées à la caméra
    // (pas depuis le sélecteur du créateur de flow, pour ne pas quitter la création).
    if (posture.alignement && !options.ajout && !options.sansActions) {
        const lien = document.createElement("a");
        lien.className = "bouton-secondaire";
        lien.href = "camera.html?posture=" + encodeURIComponent(posture.id);
        lien.textContent = "🎯 Check alignment with the camera";
        actions.append(lien);
    }
    if (actions.childElementCount > 0) elements.push(actions);

    const avertissement = document.createElement("p");
    avertissement.className = "compteur avertissement-demo";
    avertissement.textContent = "These tips don't replace the advice of a teacher or a doctor. Listen to your body.";
    elements.push(avertissement);
    return elements;
}

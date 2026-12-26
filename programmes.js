// Les cartes des programmes sur plusieurs jours (version 42) : sur Today et sur la page Flows.
// Avant, elles n'étaient que dans Today (accueil.js). Les règles (jours, suivi, séance du jour)
// sont dans accueil-regles.js, testées ; ce fichier ne fait que les dessiner.
// quandChange : appelé quand la personne commence ou recommence un programme
// (Today met alors à jour la pastille « 📅 … · Day 2 of 5 »).

function baliseProgramme(type, classe, texte) {
    const element = document.createElement(type);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
}

function lienProgramme(texte, adresse, classe = "bouton-principal") {
    const lien = baliseProgramme("a", classe, texte);
    lien.href = adresse;
    return lien;
}

function afficherCartesProgrammes(zone, quandChange = () => {}) {
    if (!zone) return;
    const donnees = lireProgrammes();
    const maintenant = new Date();
    // Le plan personnel d'abord, puis les programmes de YogaVela.
    const programmes = donnees.plan ? [donnees.plan, ...PROGRAMMES] : PROGRAMMES;
    zone.replaceChildren(...programmes.map((programme) => {
        const suivi = donnees.suivis[programme.id] || null;
        const etat = etatProgramme(programme, suivi, maintenant);
        const carte = baliseProgramme("article", "carte-programme" + (donnees.actif === programme.id ? " actif" : "") + (programme.personnel ? " plan-personnel" : ""));
        const titre = baliseProgramme("h3", "", programme.titre);
        const texte = baliseProgramme("p", "compteur", programme.description);
        // La barre : un petit rond par jour, plein quand le jour est fait.
        const jours = baliseProgramme("ol", "jours-programme");
        jours.setAttribute("aria-label", etat.faits + " of " + etat.total + " days done");
        const faits = new Set((suivi && suivi.faits || []).map((f) => f.jour));
        programme.jours.forEach((jour, i) => {
            const rond = baliseProgramme("li", faits.has(i) ? "fait" : i === etat.prochain ? "prochain" : "", String(i + 1));
            rond.title = "Day " + (i + 1) + ": " + jour.texte;
            jours.append(rond);
        });
        carte.append(titre, texte, jours);

        if (etat.termine) {
            carte.append(baliseProgramme("p", "message-programme", "🎉 Program complete. Well done!"));
            const recommencer = baliseProgramme("button", "lien-bouton", "Start again");
            recommencer.type = "button";
            recommencer.addEventListener("click", () => {
                delete donnees.suivis[programme.id];
                donnees.actif = programme.id;
                ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
                afficherCartesProgrammes(zone, quandChange);
                quandChange();
            });
            carte.append(recommencer);
        } else {
            // Le jour suivant : sa phrase, les flows qui vont vraiment s'ouvrir, et leur durée.
            const jour = programme.jours[etat.prochain];
            const seance = seanceDuJour(jour, FLOWS_DE_BASE);
            const minutes = seance ? Math.max(1, Math.round(dureePratique(seance) / 60)) : null;
            const suite = baliseProgramme("p", "", "Day " + (etat.prochain + 1) + ": " + jour.texte);
            const detail = baliseProgramme("p", "compteur", nomSeanceDuJour(jour, FLOWS_DE_BASE) + (minutes ? " · " + minutes + " min" : ""));
            const bouton = lienProgramme(suivi ? "▶\uFE0E Continue" : "▶\uFE0E Start day 1", adresseJourProgramme(programme, etat.prochain));
            bouton.addEventListener("click", () => {
                donnees.actif = programme.id;
                ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
                quandChange();
            });
            carte.append(suite, detail);
            if (etat.faitAujourdhui) carte.append(baliseProgramme("p", "compteur", "Done for today ✓ Come back tomorrow (or keep going if you like)."));
            carte.append(bouton);
        }
        return carte;
    }));
}

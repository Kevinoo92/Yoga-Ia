// La page « Today » (version 19) : la page d'accueil de YogaVela.
// Le bonjour et la série, la séance
// conseillée, la posture du jour et les programmes sur plusieurs jours.
// Les règles (quoi proposer) sont dans accueil-regles.js, testées.
// Les réponses du quiz et les programmes restent dans ce navigateur.

function creerBalise(type, classe, texte) {
    const element = document.createElement(type);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
}

function creerLienBouton(texte, adresse, classe = "bouton-principal") {
    const lien = creerBalise("a", classe, texte);
    lien.href = adresse;
    return lien;
}

// --- L'en-tête : le bonjour et la série ---
async function afficherBonjour() {
    const maintenant = new Date();
    const profil = profilActuel();
    document.getElementById("titre-today").textContent =
        salutationSelonHeure(maintenant) + (profil ? ", " + profil.nom : "") + " 👋";
    let seances = [];
    try {
        seances = await lireSeances();
    } catch (erreur) {
        return; // pas grave : on garde la phrase par défaut
    }
    const serie = serieActuelle(seances, maintenant);
    const aujourdhui = seances.some((s) => jourLocal(s.date) === jourLocal(maintenant));
    const accroche = document.getElementById("accroche-today");
    if (aujourdhui) accroche.textContent = "You've practised today" + (serie > 1 ? ": " + serie + " days in a row 🔥" : ". Lovely.");
    else if (serie > 0) accroche.textContent = "Your streak: " + serie + (serie > 1 ? " days" : " day") + " 🔥 Keep it going today.";
    else if (seances.length > 0) accroche.textContent = "Welcome back. A few minutes are enough to start again.";
}

// --- La séance conseillée ---
// « seances » : l'historique, pour varier (pas deux fois le même flow d'affilée).
function afficherSeanceConseillee(seances = []) {
    const zone = document.getElementById("seance-conseillee");
    const proposition = seanceConseillee(FLOWS_DE_BASE, lireQuiz(), new Date(), seances);
    if (!proposition) {
        zone.replaceChildren(creerBalise("h2", "", "Today's session"), creerLienBouton("Browse flows", "flow.html"));
        return;
    }
    // La séance : un flow (avec ses tours), ou plusieurs à la suite pour 30 min, 1 h…
    const seance = combinerFlows(proposition.blocs);
    const unSeul = proposition.blocs.length === 1;
    // La durée réelle, au rythme de respiration choisi (flows.js).
    const minutes = Math.max(1, Math.round(dureePratique(seance) / 60));
    const titre = creerBalise("h2", "", "Today's session");
    const nom = creerBalise("p", "nom-today", seance.titre + (unSeul && proposition.tours > 1 ? " × " + proposition.tours : ""));
    const details = creerBalise("p", "compteur", "⏱\uFE0E " + minutes + " min · " + resumeFlow(seance).niveau);
    const raison = creerBalise("p", "", proposition.raison);
    const adresse = unSeul ? "seance.html?flow=" + encodeURIComponent(proposition.flow.id) + "&tours=" + proposition.tours
        : "seance.html?flow=" + encodeURIComponent(seance.id) + "&tours=1";
    const bouton = creerLienBouton("▶\uFE0E Start", adresse);
    const autres = creerLienBouton("Other flows", "flow.html", "lien-bouton");
    const actions = creerBalise("div", "actions-today");
    actions.append(bouton, autres);
    // Version 23 (revue mobile) : un aperçu des postures de la séance.
    const bande = creerBandeApercu(seance, 6);
    bande.classList.add("bande-today");
    zone.replaceChildren(titre, nom, details, bande, raison, actions);
}

// --- La posture du jour ---
function afficherPostureDuJour() {
    const zone = document.getElementById("posture-du-jour");
    const reponses = validerReponsesQuiz(lireQuiz());
    const posture = postureDuJour(POSTURES, new Date(), reponses.niveau, reponses.zones);
    if (!posture) {
        zone.hidden = true;
        return;
    }
    const titre = creerBalise("h2", "", "Today's pose");
    const dessin = creerBalise("div", "dessin-today");
    marquerZonesTravaillees(dessin, posture);
    dessin.append(dessinerPosture(posture));
    const nom = creerBalise("p", "nom-today", posture.nom);
    const sanskrit = creerBalise("p", "compteur", posture.nomSanskrit || "");
    const conseil = creerBalise("p", "", (posture.conseils || [])[0] || "");
    const voir = creerBalise("button", "bouton-secondaire", "Learn more");
    voir.type = "button";
    voir.addEventListener("click", () => ouvrirFiche(posture.id));
    const pratiquer = creerLienBouton("▶\uFE0E Practise it", "seance.html?posture=" + encodeURIComponent(posture.id));
    const actions = creerBalise("div", "actions-today");
    actions.append(pratiquer, voir);
    zone.replaceChildren(titre, dessin, nom, sanskrit, conseil, actions);
}

// --- Les programmes ---
function afficherProgrammes() {
    const zone = document.getElementById("programmes");
    const donnees = lireProgrammes();
    const maintenant = new Date();
    // Le plan personnel d'abord, puis les programmes de YogaVela.
    const programmes = donnees.plan ? [donnees.plan, ...PROGRAMMES] : PROGRAMMES;
    zone.replaceChildren(...programmes.map((programme) => {
        const suivi = donnees.suivis[programme.id] || null;
        const etat = etatProgramme(programme, suivi, maintenant);
        const carte = creerBalise("article", "carte-programme" + (donnees.actif === programme.id ? " actif" : "") + (programme.personnel ? " plan-personnel" : ""));
        const titre = creerBalise("h3", "", programme.titre);
        const texte = creerBalise("p", "compteur", programme.description);
        // La barre : un petit rond par jour, plein quand le jour est fait.
        const jours = creerBalise("ol", "jours-programme");
        jours.setAttribute("aria-label", etat.faits + " of " + etat.total + " days done");
        const faits = new Set((suivi && suivi.faits || []).map((f) => f.jour));
        programme.jours.forEach((jour, i) => {
            const rond = creerBalise("li", faits.has(i) ? "fait" : i === etat.prochain ? "prochain" : "", String(i + 1));
            rond.title = "Day " + (i + 1) + ": " + jour.texte;
            jours.append(rond);
        });
        carte.append(titre, texte, jours);

        if (etat.termine) {
            carte.append(creerBalise("p", "message-programme", "🎉 Program complete. Well done!"));
            const recommencer = creerBalise("button", "lien-bouton", "Start again");
            recommencer.type = "button";
            recommencer.addEventListener("click", () => {
                delete donnees.suivis[programme.id];
                donnees.actif = programme.id;
                ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
                afficherProgrammes();
                afficherProgrammeEnCours();
            });
            carte.append(recommencer);
        } else {
            // Le jour suivant : sa phrase, les flows qui vont vraiment s'ouvrir, et leur durée.
            const jour = programme.jours[etat.prochain];
            const seance = seanceDuJour(jour, FLOWS_DE_BASE);
            const minutes = seance ? Math.max(1, Math.round(dureePratique(seance) / 60)) : null;
            const suite = creerBalise("p", "", "Day " + (etat.prochain + 1) + ": " + jour.texte);
            const detail = creerBalise("p", "compteur", nomSeanceDuJour(jour, FLOWS_DE_BASE) + (minutes ? " · " + minutes + " min" : ""));
            const bouton = creerLienBouton(suivi ? "▶\uFE0E Continue" : "▶\uFE0E Start day 1", adresseJourProgramme(programme, etat.prochain));
            bouton.addEventListener("click", () => {
                donnees.actif = programme.id;
                ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
                afficherProgrammeEnCours();
            });
            carte.append(suite, detail);
            if (etat.faitAujourdhui) carte.append(creerBalise("p", "compteur", "Done for today ✓ Come back tomorrow (or keep going if you like)."));
            carte.append(bouton);
        }
        return carte;
    }));
}

// --- Le programme choisi, en petit sous le bonjour (version 21) ---
// « 📅 Back care week · Day 2 of 5 » ; un clic mène à la carte du programme.
function afficherProgrammeEnCours() {
    const lien = document.getElementById("programme-en-cours");
    const enCours = programmeEnCours(lireProgrammes(), new Date());
    if (!enCours) {
        lien.hidden = true;
        return;
    }
    const etape = enCours.termine ? "complete 🎉"
        : enCours.faitAujourdhui ? enCours.faits + " of " + enCours.total + " days done ✓"
        : "Day " + (enCours.jour + 1) + " of " + enCours.total;
    lien.textContent = "📅 " + enCours.programme.titre + " · " + etape;
    lien.setAttribute("aria-label", "Your program: " + lien.textContent.slice(3) + ". Show it.");
    lien.hidden = false;
}

// --- « ▶ Continue » : la séance commencée il y a moins de 12 h (version 23) ---
function afficherReprise() {
    const lien = document.getElementById("reprendre-seance");
    const sauvegarde = seanceAReprendre(lireStockage(cleUtilisateur(CLE_SEANCE_EN_COURS), null), new Date());
    if (!sauvegarde) {
        lien.hidden = true;
        return;
    }
    lien.href = adresseReprise(sauvegarde);
    const titre = document.createElement("span");
    titre.className = "titre-reprise";
    titre.textContent = "▶\uFE0E Continue " + sauvegarde.titre;
    const detail = document.createElement("span");
    detail.className = "detail-reprise";
    detail.textContent = "Step " + (sauvegarde.index + 1) + " of " + sauvegarde.total + " · pick up where you left off";
    lien.replaceChildren(titre, detail);
    lien.hidden = false;
}

function afficherPropositions() {
    afficherReprise();
    afficherSeanceConseillee();
    // Puis avec l'historique des séances, dès qu'il est arrivé.
    lireSeances().then(afficherSeanceConseillee).catch(() => { /* on garde la première proposition */ });
    afficherPostureDuJour();
    afficherProgrammes();
    afficherProgrammeEnCours();
}

// --- Le premier lancement (version 21) ---
// Le questionnaire a sa propre page (bienvenue.html). Today l'ouvre une seule fois,
// au tout premier lancement (ou à la première connexion d'un compte) ; ensuite il
// n'est plus jamais imposé, et ne se refait pas (décision de Kevin). Le pantin se change dans Practice.
// Renvoie true si on part vers le questionnaire.
function ouvrirQuestionnaireSiPremiereFois() {
    // Un invité qui a déjà répondu puis crée un compte : on garde ses réponses.
    if (profilActuel() && lireQuiz() === null) {
        const reponsesInvite = lireStockage(CLE_QUIZ, null);
        if (reponsesInvite) ecrireStockage(cleUtilisateur(CLE_QUIZ), reponsesInvite);
    }
    if (lireQuiz() !== null) return false;
    window.location.replace("bienvenue.html");
    return true;
}

// À la connexion ou déconnexion, les réponses et programmes changent de personne.
window.addEventListener("yogavela:compte", () => {
    if (ouvrirQuestionnaireSiPremiereFois()) return;
    afficherBonjour();
    afficherPropositions();
});

if (!ouvrirQuestionnaireSiPremiereFois()) {
    afficherInfoYoga(document.getElementById("info-yoga"));
    afficherBonjour();
    afficherPropositions();
}

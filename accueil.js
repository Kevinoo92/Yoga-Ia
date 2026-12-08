// La page « Today » (version 19) : la page d'accueil de Yogia.
// Le bonjour et la série, le petit quiz du premier lancement, la séance
// conseillée, la posture du jour et les programmes sur plusieurs jours.
// Les règles (quoi proposer) sont dans accueil-regles.js, testées.
// Les réponses du quiz et les programmes restent dans ce navigateur.

const CLE_QUIZ = "iaYoga.quiz";
const CLE_PROGRAMMES = "iaYoga.programmes";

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

// Les réponses du quiz : null si la personne ne l'a jamais vu.
function lireQuiz() {
    return lireStockage(cleUtilisateur(CLE_QUIZ), null);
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

// --- Le quiz : une question à la fois ---
function afficherQuiz() {
    const zone = document.getElementById("quiz");
    const reponses = {};
    let numero = 0;

    function terminer(valeurs) {
        ecrireStockage(cleUtilisateur(CLE_QUIZ), validerReponsesQuiz(valeurs));
        zone.hidden = true;
        afficherPropositions();
    }

    function afficherQuestion() {
        const question = QUESTIONS_QUIZ[numero];
        const titre = creerBalise("h2", "", "Let's get to know you");
        const etape = creerBalise("p", "compteur", "Question " + (numero + 1) + " of " + QUESTIONS_QUIZ.length);
        const texte = creerBalise("p", "question-quiz", question.question);
        const choix = creerBalise("div", "choix-quiz");
        for (const reponse of question.reponses) {
            const bouton = creerBalise("button", "bouton-quiz", reponse.texte);
            bouton.type = "button";
            bouton.addEventListener("click", () => {
                reponses[question.id] = reponse.valeur;
                numero++;
                if (numero < QUESTIONS_QUIZ.length) afficherQuestion();
                else terminer(reponses);
            });
            choix.append(bouton);
        }
        const passer = creerBalise("button", "lien-bouton", "Skip");
        passer.type = "button";
        passer.addEventListener("click", () => terminer(reponses));
        zone.replaceChildren(titre, etape, texte, choix, passer);
        // Le lecteur d'écran (et le clavier) passe à la nouvelle question.
        texte.tabIndex = -1;
        if (numero > 0) texte.focus();
    }

    zone.hidden = false;
    afficherQuestion();
}

// --- La séance conseillée ---
function afficherSeanceConseillee() {
    const zone = document.getElementById("seance-conseillee");
    const proposition = seanceConseillee(FLOWS_DE_BASE, lireQuiz(), new Date());
    if (!proposition) {
        zone.replaceChildren(creerBalise("h2", "", "Today's session"), creerLienBouton("Browse flows", "flow.html"));
        return;
    }
    const { flow, tours } = proposition;
    // La durée réelle, au rythme de respiration choisi (flows.js).
    const minutes = Math.max(1, Math.round(dureeFlow(flow) * tours / 60));
    const titre = creerBalise("h2", "", "Today's session");
    const nom = creerBalise("p", "nom-today", flow.titre + (tours > 1 ? " × " + tours : ""));
    const details = creerBalise("p", "compteur", "⏱ " + minutes + " min · " + resumeFlow(flow).niveau);
    const raison = creerBalise("p", "", proposition.raison);
    const bouton = creerLienBouton("▶ Start", "seance.html?flow=" + encodeURIComponent(flow.id) + "&tours=" + tours);
    const autres = creerLienBouton("Other flows", "flow.html", "lien-bouton");
    const actions = creerBalise("div", "actions-today");
    actions.append(bouton, autres);
    zone.replaceChildren(titre, nom, details, raison, actions);
}

// --- La posture du jour ---
function afficherPostureDuJour() {
    const zone = document.getElementById("posture-du-jour");
    const reponses = validerReponsesQuiz(lireQuiz());
    const posture = postureDuJour(POSTURES, new Date(), reponses.niveau);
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
    const pratiquer = creerLienBouton("▶ Practise it", "seance.html?posture=" + encodeURIComponent(posture.id));
    const actions = creerBalise("div", "actions-today");
    actions.append(pratiquer, voir);
    zone.replaceChildren(titre, dessin, nom, sanskrit, conseil, actions);
}

// --- Les programmes ---
function lireProgrammes() {
    const donnees = lireStockage(cleUtilisateur(CLE_PROGRAMMES), null);
    return donnees && typeof donnees === "object" ? { actif: donnees.actif || null, suivis: donnees.suivis || {} } : { actif: null, suivis: {} };
}

function afficherProgrammes() {
    const zone = document.getElementById("programmes");
    const donnees = lireProgrammes();
    const maintenant = new Date();
    zone.replaceChildren(...PROGRAMMES.map((programme) => {
        const suivi = donnees.suivis[programme.id] || null;
        const etat = etatProgramme(programme, suivi, maintenant);
        const carte = creerBalise("article", "carte-programme" + (donnees.actif === programme.id ? " actif" : ""));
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
            });
            carte.append(recommencer);
        } else {
            const jour = programme.jours[etat.prochain];
            const flow = trouverFlowDeBase(jour.flow);
            const minutes = flow ? Math.max(1, Math.round(dureeFlow(flow) * (jour.tours || 1) / 60)) : null;
            const suite = creerBalise("p", "", "Day " + (etat.prochain + 1) + ": " + jour.texte + (minutes ? " · " + minutes + " min" : ""));
            const bouton = creerLienBouton(suivi ? "▶ Continue" : "▶ Start day 1", adresseJourProgramme(programme, etat.prochain));
            bouton.addEventListener("click", () => {
                donnees.actif = programme.id;
                ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
            });
            carte.append(suite);
            if (etat.faitAujourdhui) carte.append(creerBalise("p", "compteur", "Done for today ✓ Come back tomorrow (or keep going if you like)."));
            carte.append(bouton);
        }
        return carte;
    }));
}

function trouverFlowDeBase(id) {
    return FLOWS_DE_BASE.find((flow) => flow.id === id) || null;
}

function afficherPropositions() {
    afficherSeanceConseillee();
    afficherPostureDuJour();
    afficherProgrammes();
}

document.getElementById("refaire-quiz").addEventListener("click", () => {
    afficherQuiz();
    document.getElementById("quiz").scrollIntoView({ behavior: "smooth", block: "start" });
});

// À la connexion ou déconnexion, les réponses et programmes changent de personne.
window.addEventListener("yogia:compte", () => {
    afficherBonjour();
    afficherPropositions();
});

afficherBonjour();
afficherPropositions();
if (lireQuiz() === null) afficherQuiz();

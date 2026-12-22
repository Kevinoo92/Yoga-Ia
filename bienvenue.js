// Le questionnaire « Your practice profile » (version 21), sur sa propre page.
// - Au premier lancement, Today (accueil.js) envoie ici une seule fois.
// - On ne le refait pas ensuite (décision de Kevin) : si on a déjà répondu (ou passé),
//   la page renvoie directement à Today. Le pantin se change dans Practice.
// Les réponses servent à bien démarrer (le plan « Your first 2 weeks », la séance du
// jour, le pantin), sans enfermer : tout le reste de YogaVela reste ouvert.
// Les règles (questions, plan) sont dans accueil-regles.js ; tout reste dans ce navigateur.

const zoneQuestionnaire = document.getElementById("questionnaire");

function creerBalise(type, classe, texte) {
    const element = document.createElement(type);
    if (classe) element.className = classe;
    if (texte !== undefined) element.textContent = texte;
    return element;
}

function creerBouton(texte, classe, action) {
    const bouton = creerBalise("button", classe, texte);
    bouton.type = "button";
    bouton.addEventListener("click", action);
    return bouton;
}

// Déjà répondu (ou passé) : le questionnaire ne se refait pas, retour à Today.
const dejaRepondu = lireQuiz() !== null;
if (dejaRepondu) window.location.replace("accueil.html");
const reponses = {};
let numero = 0;
const CREDITS_OFFERTS = 20; // comme CREDITS_BIENVENUE (credits.js, pas chargé ici ; un test le vérifie)
const JOURS_ESSAI_OFFERTS = 7; // comme JOURS_ESSAI (credits.js, version 41)

// « Skip for now » : retour à Today, sans rien imposer (et plus jamais redemandé).
function quitter() {
    if (lireQuiz() === null) ecrireStockage(cleUtilisateur(CLE_QUIZ), { passe: true });
    window.location.href = "accueil.html";
}

function suivante() {
    numero++;
    if (numero < QUESTIONS_QUIZ.length) afficherQuestion();
    else terminer();
}

function afficherQuestion() {
    const question = QUESTIONS_QUIZ[numero];
    // La barre de progression.
    const progression = creerBalise("div", "progression-questionnaire");
    progression.setAttribute("role", "progressbar");
    progression.setAttribute("aria-valuemin", "1");
    progression.setAttribute("aria-valuemax", String(QUESTIONS_QUIZ.length));
    progression.setAttribute("aria-valuenow", String(numero + 1));
    progression.setAttribute("aria-label", "Question " + (numero + 1) + " of " + QUESTIONS_QUIZ.length);
    const remplie = creerBalise("span");
    remplie.style.width = ((numero + 1) / QUESTIONS_QUIZ.length) * 100 + "%";
    progression.append(remplie);

    const haut = creerBalise("div", "haut-questionnaire");
    haut.append(creerBalise("p", "compteur", "Question " + (numero + 1) + " of " + QUESTIONS_QUIZ.length),
        creerBouton("Skip for now", "lien-bouton", quitter));

    const texte = creerBalise("h2", "question-quiz", question.question);
    const elements = [progression, haut, texte];
    if (question.aide) elements.push(creerBalise("p", "compteur aide-quiz", question.aide));

    const choix = creerBalise("div", "choix-quiz");
    const choisis = new Set(question.multiple ? (reponses[question.id] || []) : []);
    for (const reponse of question.reponses) {
        const estChoisi = question.multiple ? choisis.has(reponse.valeur) : reponses[question.id] === reponse.valeur;
        const bouton = creerBouton(reponse.texte, "bouton-quiz", () => {
            if (question.multiple) {
                if (choisis.has(reponse.valeur)) choisis.delete(reponse.valeur);
                else choisis.add(reponse.valeur);
                reponses[question.id] = [...choisis];
                bouton.setAttribute("aria-pressed", String(choisis.has(reponse.valeur)));
            } else {
                reponses[question.id] = reponse.valeur;
                // Le pantin choisi se voit tout de suite.
                if (question.id === "pantin") changerPantin(reponse.valeur);
                suivante();
            }
        });
        bouton.setAttribute("aria-pressed", String(Boolean(estChoisi)));
        choix.append(bouton);
    }
    elements.push(choix);

    const actions = creerBalise("div", "actions-quiz");
    if (numero > 0) actions.append(creerBouton("‹ Back", "lien-bouton", () => { numero--; afficherQuestion(); }));
    if (question.multiple) actions.append(creerBouton(numero === QUESTIONS_QUIZ.length - 1 ? "Done" : "Next", "bouton-principal", suivante));
    if (question.facultative) actions.append(creerBouton("Skip this question", "lien-bouton", suivante));
    else if (numero > 0) actions.append(creerBouton("Skip the rest", "lien-bouton", terminer));
    elements.push(actions);

    zoneQuestionnaire.replaceChildren(...elements);
    // Le lecteur d'écran (et le clavier) passe à la nouvelle question.
    texte.tabIndex = -1;
    texte.focus({ preventScroll: true });
    if (numero === 0) window.scrollTo(0, 0);
}

// La fin : on enregistre, on refait le plan, et on montre ce qui est prêt.
function terminer() {
    const plan = enregistrerProfilPratique(reponses);
    const profil = validerReponsesQuiz(reponses);
    const titre = creerBalise("h2", "question-quiz", "You're all set 🎉");
    const resume = creerBalise("p", "", plan.titre + ": " + plan.description.split(", chosen")[0] + ". You'll find it on Today.");
    const niveau = creerBalise("p", "compteur", "Starting level: " + profil.niveau + ". It's only a starting point: Today also follows what you actually practise, and every flow stays open to you.");
    const premier = plan.jours[0];
    const elements = [titre, resume, niveau];
    if (premier) {
        elements.push(creerBalise("p", "", "Day 1: " + nomSeanceDuJour(premier, FLOWS_DE_BASE)));
    }
    const actions = creerBalise("div", "actions-quiz");
    if (premier) {
        const lancer = creerBalise("a", "bouton-principal", "▶\uFE0E Start day 1");
        lancer.href = adresseJourProgramme(plan, 0);
        actions.append(lancer);
    }
    const aujourdhui = creerBalise("a", premier ? "bouton-secondaire" : "bouton-principal", "Go to Today");
    aujourdhui.href = "accueil.html";
    actions.append(aujourdhui);
    elements.push(actions);
    zoneQuestionnaire.replaceChildren(...elements);
    titre.tabIndex = -1;
    titre.focus();
}

// --- Les trois pages de bienvenue (version 38), avant les questions ---

function creerListeBienvenue(lignes) {
    const liste = creerBalise("ul", "liste-bienvenue");
    for (const [titre, texte] of lignes) {
        const element = creerBalise("li");
        element.append(creerBalise("strong", "", titre), creerBalise("span", "", texte));
        liste.append(element);
    }
    return liste;
}

const PAGES_BIENVENUE = [
    {
        titre: "Yoga that fits your day",
        contenu: () => {
            const dessins = creerBalise("div", "dessins-bienvenue");
            dessins.setAttribute("aria-hidden", "true");
            dessins.append(...["vrksasana", "virabhadrasana-2", "padmasana"].map((id) => dessinerPosture(trouverPosture(id))));
            return [dessins, creerListeBienvenue([
                ["Follow", "Guided flows, with a voice and a calm pace."],
                ["Learn", POSTURES.length + " poses, with tips and easier variations."],
                ["Create", "Your own flows, or one suggested by the AI."],
            ])];
        },
    },
    {
        titre: "Your phone can check your pose",
        contenu: () => [creerGuideCamera()],
    },
    {
        titre: "Private, free to practise",
        contenu: () => [creerListeBienvenue([
            ["Your video stays with you", "The camera works on your device. No image is ever sent or saved."],
            ["Free", "All the poses and guided flows. A free account adds " + JOURS_ESSAI_OFFERTS + " days of Premium, then " + CREDITS_OFFERTS + " credits for the camera coach and the AI."],
            ["Listen to your body", "Stop if something hurts. If you are injured, pregnant or unwell, ask a doctor first."],
        ])],
    },
];

function afficherBienvenue(page) {
    const { titre, contenu } = PAGES_BIENVENUE[page];
    const derniere = page === PAGES_BIENVENUE.length - 1;
    const haut = creerBalise("div", "haut-questionnaire");
    haut.append(creerBalise("p", "compteur", "Welcome · " + (page + 1) + " of " + PAGES_BIENVENUE.length),
        creerBouton("Skip intro", "lien-bouton", afficherQuestion));
    const texte = creerBalise("h2", "question-quiz", titre);
    const actions = creerBalise("div", "actions-quiz");
    if (page > 0) actions.append(creerBouton("‹ Back", "lien-bouton", () => afficherBienvenue(page - 1)));
    actions.append(creerBouton(derniere ? "Find my practice" : "Next", "bouton-principal",
        () => (derniere ? afficherQuestion() : afficherBienvenue(page + 1))));
    zoneQuestionnaire.replaceChildren(haut, texte, ...contenu(), actions);
    window.scrollTo(0, 0);
    texte.tabIndex = -1;
    if (page > 0) texte.focus({ preventScroll: true });
}

if (!dejaRepondu) afficherBienvenue(0);

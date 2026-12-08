// Les règles de la page « Today » (version 19), en fonctions « pures » :
// on leur donne les flows, les réponses du quiz et l'heure, elles renvoient
// une proposition. Elles sont testées dans tests.js.
// Tout reste sur cet appareil : les réponses du quiz et les programmes
// sont gardés dans le navigateur (localStorage), jamais envoyés en ligne.

// --- Le petit quiz du premier lancement ---
// Trois questions, chacune avec ses réponses possibles.
const QUESTIONS_QUIZ = [
    {
        id: "niveau",
        question: "How much yoga have you done?",
        reponses: [
            { valeur: "Beginner", texte: "New to yoga" },
            { valeur: "Intermediate", texte: "I practise sometimes" },
            { valeur: "Advanced", texte: "I practise a lot" },
        ],
    },
    {
        id: "but",
        question: "What would you like most?",
        reponses: [
            { valeur: "souplesse", texte: "More flexibility" },
            { valeur: "detente", texte: "Relax and sleep better" },
            { valeur: "energie", texte: "More energy" },
            { valeur: "force", texte: "Strength and balance" },
            { valeur: "dos", texte: "A happier back" },
        ],
    },
    {
        id: "temps",
        question: "How much time do you have on a usual day?",
        reponses: [
            { valeur: 5, texte: "About 5 minutes" },
            { valeur: 10, texte: "About 10 minutes" },
            { valeur: 20, texte: "20 minutes or more" },
        ],
    },
];

// Les réponses par défaut, si la personne passe le quiz (« Skip »).
const REPONSES_PAR_DEFAUT = { niveau: "Beginner", but: null, temps: 10 };

// Garde seulement des réponses connues ; le reste prend la valeur par défaut.
function validerReponsesQuiz(reponses) {
    const propres = { ...REPONSES_PAR_DEFAUT };
    if (!reponses || typeof reponses !== "object") return propres;
    for (const question of QUESTIONS_QUIZ) {
        const reponse = question.reponses.find((r) => r.valeur === reponses[question.id]);
        if (reponse) propres[question.id] = reponse.valeur;
    }
    return propres;
}

// --- Le bonjour, selon l'heure ---
function salutationSelonHeure(maintenant) {
    const heure = new Date(maintenant).getHours();
    if (heure >= 5 && heure < 12) return "Good morning";
    if (heure >= 12 && heure < 18) return "Good afternoon";
    return "Good evening";
}

// « matin » avant midi, « soir » à partir de 18 h, sinon « journee ».
function momentDeLaJournee(maintenant) {
    const heure = new Date(maintenant).getHours();
    if (heure >= 5 && heure < 12) return "matin";
    if (heure >= 18 || heure < 5) return "soir";
    return "journee";
}

// Un petit nombre tiré d'un texte (toujours le même pour le même texte).
// Il sert à changer de proposition chaque jour, sans hasard.
function nombreDuTexte(texte) {
    let nombre = 0;
    for (const lettre of String(texte)) nombre = (nombre * 31 + lettre.charCodeAt(0)) % 100000;
    return nombre;
}

// Les minutes d'un flow au rythme d'origine (2,5 s par respiration), ou à son rythme conseillé.
function minutesDeBase(flow) {
    return flow.etapes.reduce((total, etape) => total + (etape.respirations || 1), 0) * (flow.rythmeConseille || 2.5) / 60;
}

// Le niveau d'un flow : celui de sa posture la plus difficile (0, 1 ou 2).
function niveauDuFlow(flow) {
    return Math.max(0, ...flow.etapes.map((etape) => {
        const posture = trouverPosture(etape.posture);
        return posture ? NIVEAUX.indexOf(posture.niveau) : 0;
    }));
}

// --- La séance conseillée du jour ---
// Renvoie { flow, tours, raison } : le flow qui va le mieux avec le but,
// le moment de la journée et le temps disponible, sans dépasser le niveau.
// Un flow court est proposé en plusieurs tours (par exemple 3 salutations).
function seanceConseillee(flows, reponses, maintenant) {
    const choix = validerReponsesQuiz(reponses);
    const niveauMax = NIVEAUX.indexOf(choix.niveau);
    const moment = momentDeLaJournee(maintenant);
    const jour = jourLocal(maintenant);
    const candidats = flows.filter((flow) => niveauDuFlow(flow) <= niveauMax && (!flow.traditionnel || choix.niveau === "Advanced"));
    const liste = candidats.length > 0 ? candidats : flows;

    let meilleur = null;
    for (const flow of liste) {
        const minutes = minutesDeBase(flow);
        // Un flow court : on l'enchaîne plusieurs fois pour remplir le temps (5 tours au plus).
        const tours = minutes < 5 ? Math.min(5, Math.max(1, Math.round(choix.temps / minutes))) : 1;
        let score = 0;
        if (choix.but && (flow.buts || []).includes(choix.but)) score += 4;
        if (flow.moment && flow.moment === moment) score += 2;
        if (flow.moment && flow.moment !== moment && moment !== "journee") score -= 2;
        score -= Math.abs(minutes * tours - choix.temps) / 4;
        // Un tout petit bonus qui change chaque jour, pour varier les propositions.
        score += (nombreDuTexte(jour + flow.id) % 100) / 100;
        if (!meilleur || score > meilleur.score) meilleur = { flow, tours, score };
    }
    if (!meilleur) return null;

    const raisons = [];
    if (choix.but && (meilleur.flow.buts || []).includes(choix.but)) {
        raisons.push(QUESTIONS_QUIZ[1].reponses.find((r) => r.valeur === choix.but).texte.toLowerCase());
    }
    if (meilleur.flow.moment === "matin" && moment === "matin") raisons.push("a good start to the day");
    if (meilleur.flow.moment === "soir" && moment === "soir") raisons.push("a calm end to the day");
    return {
        flow: meilleur.flow,
        tours: meilleur.tours,
        minutes: Math.round(minutesDeBase(meilleur.flow) * meilleur.tours),
        raison: raisons.length ? "For " + raisons.join(", ") + "." : "A balanced session for today.",
    };
}

// --- La posture du jour ---
// La même toute la journée (et pour tout le monde au même niveau), une autre demain.
function postureDuJour(postures, maintenant, niveau = "Beginner") {
    const niveauMax = Math.max(0, NIVEAUX.indexOf(niveau));
    const candidates = postures.filter((p) => NIVEAUX.indexOf(p.niveau) <= niveauMax && p.id !== "samasthiti" && p.id !== "savasana");
    if (candidates.length === 0) return null;
    return candidates[nombreDuTexte(jourLocal(maintenant)) % candidates.length];
}

// --- Les programmes sur plusieurs jours ---
// Chaque jour : un flow (et combien de tours), et une petite phrase.
const PROGRAMMES = [
    {
        id: "hamstrings-7",
        titre: "7 days toward your toes",
        description: "A week of gentle forward folds for the back of the legs. No forcing: progress comes slowly.",
        jours: [
            { flow: "hamstring-release", texte: "Meet your hamstrings" },
            { flow: "hip-opening", tours: 2, texte: "Hips help the fold" },
            { flow: "morning-wake-up", texte: "Move everything" },
            { flow: "hamstring-release", texte: "A little deeper, still gentle" },
            { flow: "gentle-back", texte: "Care for your back" },
            { flow: "evening-unwind", texte: "Long, quiet holds" },
            { flow: "hamstring-release", texte: "Notice how far you've come" },
        ],
    },
    {
        id: "back-5",
        titre: "Back care week",
        description: "Five calm sessions to move the spine in every direction. Stop if anything hurts.",
        jours: [
            { flow: "gentle-back", texte: "Gentle movement" },
            { flow: "evening-unwind", texte: "Release and rest" },
            { flow: "gentle-back", texte: "Again, a little easier" },
            { flow: "hip-opening", tours: 2, texte: "Free hips, happy back" },
            { flow: "gentle-back", texte: "Your back routine" },
        ],
    },
    {
        id: "morning-7",
        titre: "Morning habit",
        description: "Seven short mornings to build a daily habit. The best time is the one you keep.",
        jours: [
            { flow: "sun-a", tours: 3, texte: "Three sun salutations" },
            { flow: "morning-wake-up", texte: "A full wake-up" },
            { flow: "sun-a", tours: 3, texte: "Back to the sun" },
            { flow: "morning-wake-up", texte: "Find your rhythm" },
            { flow: "sun-a", tours: 5, texte: "Five salutations" },
            { flow: "morning-wake-up", texte: "Almost a habit" },
            { flow: "sun-b", tours: 3, texte: "A stronger salutation" },
        ],
    },
];

function trouverProgramme(id) {
    return PROGRAMMES.find((programme) => programme.id === id) || null;
}

// Où en est-on dans un programme ?
// « suivi » : { debut, faits: [{ jour, date }] } (ou null si pas commencé).
// Renvoie { faits, total, prochain (le numéro du prochain jour, ou null), termine, faitAujourdhui }.
function etatProgramme(programme, suivi, maintenant) {
    const faits = new Set((suivi && suivi.faits || []).map((f) => f.jour));
    const total = programme.jours.length;
    let prochain = null;
    for (let jour = 0; jour < total; jour++) {
        if (!faits.has(jour)) {
            prochain = jour;
            break;
        }
    }
    const aujourdhui = jourLocal(maintenant);
    return {
        faits: [...faits].filter((jour) => jour < total).length,
        total,
        prochain,
        termine: prochain === null,
        faitAujourdhui: (suivi && suivi.faits || []).some((f) => jourLocal(f.date) === aujourdhui),
    };
}

// Note un jour comme fait (sans doublon). Renvoie un NOUVEAU suivi.
function marquerJourProgramme(suivi, jour, date) {
    const base = suivi || { debut: new Date(date).toISOString(), faits: [] };
    if (base.faits.some((f) => f.jour === jour)) return base;
    return { ...base, faits: [...base.faits, { jour, date: new Date(date).toISOString() }] };
}

// L'adresse de la séance d'un jour de programme.
function adresseJourProgramme(programme, jour) {
    const etape = programme.jours[jour];
    return "seance.html?flow=" + encodeURIComponent(etape.flow) + "&tours=" + (etape.tours || 1) +
        "&programme=" + encodeURIComponent(programme.id) + "&jour=" + jour;
}

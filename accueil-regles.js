// Les règles de la page « Today » (version 19), en fonctions « pures » :
// on leur donne les flows, les réponses du quiz et l'heure, elles renvoient
// une proposition. Elles sont testées dans tests.js.
// Tout reste sur cet appareil : les réponses du quiz et les programmes
// sont gardés dans le navigateur (localStorage), jamais envoyés en ligne.

// --- Le profil de pratique (version 21, d'après le petit quiz de la V19) ---
// Huit questions, une à la fois. « multiple » : plusieurs réponses possibles ;
// « facultative » : on peut la passer. Tout reste dans ce navigateur (iaYoga.quiz) ;
// les zones à ménager (des données de santé) ne quittent jamais l'appareil.
const QUESTIONS_QUIZ = [
    {
        id: "experience",
        question: "How long have you been practising yoga?",
        reponses: [
            { valeur: "debut", texte: "I'm new to yoga" },
            { valeur: "moins-6-mois", texte: "Less than 6 months" },
            { valeur: "6-mois-2-ans", texte: "6 months to 2 years" },
            { valeur: "plus-2-ans", texte: "More than 2 years" },
        ],
    },
    {
        id: "frequence",
        question: "How often would you like to practise?",
        reponses: [
            { valeur: 2, texte: "1–2 times a week" },
            { valeur: 4, texte: "3–4 times a week" },
            { valeur: 6, texte: "5 times a week or more" },
        ],
    },
    {
        id: "temps",
        question: "How much time do you have for a session?",
        reponses: [
            { valeur: 15, texte: "15 minutes" },
            { valeur: 30, texte: "30 minutes" },
            { valeur: 60, texte: "1 hour" },
            { valeur: 90, texte: "More than an hour" },
        ],
    },
    {
        id: "buts",
        question: "What brings you to yoga?",
        aide: "Pick one or more.",
        multiple: true,
        reponses: [
            { valeur: "souplesse", texte: "More flexibility", raison: "more flexibility" },
            { valeur: "detente", texte: "Relax and sleep better", raison: "relaxation and better sleep" },
            { valeur: "energie", texte: "More energy", raison: "more energy" },
            { valeur: "force", texte: "Strength and balance", raison: "strength and balance" },
            { valeur: "dos", texte: "A happier back", raison: "a happier back" },
        ],
    },
    {
        id: "moment",
        question: "When do you prefer to practise?",
        reponses: [
            { valeur: "matin", texte: "In the morning" },
            { valeur: "journee", texte: "During the day" },
            { valeur: "soir", texte: "In the evening" },
            { valeur: "variable", texte: "It varies" },
        ],
    },
    {
        id: "style",
        question: "Which kind of yoga do you enjoy?",
        reponses: [
            { valeur: "hatha", texte: "🪷 Gentle and steady (Hatha)" },
            { valeur: "vinyasa", texte: "🌊 Dynamic and flowing (Vinyasa)" },
            { valeur: "yin", texte: "🌙 Slow and deep, long holds (Yin)" },
            { valeur: "les-deux", texte: "A bit of both" },
        ],
    },
    {
        id: "zones",
        question: "Is there anything we should go easy on?",
        aide: "Optional. Saved only on this device, never sent online. We'll suggest gentler options; this doesn't replace a doctor's advice.",
        multiple: true,
        facultative: true,
        reponses: [
            { valeur: "genoux", texte: "Knees" },
            { valeur: "dos", texte: "Lower back" },
            { valeur: "poignets", texte: "Wrists" },
            { valeur: "cou", texte: "Neck" },
            { valeur: "grossesse", texte: "Pregnancy" },
        ],
    },
    {
        id: "pantin",
        question: "Which figure should show the poses?",
        aide: "You can change it any time.",
        reponses: [
            { valeur: "femme", texte: "Woman" },
            { valeur: "homme", texte: "Man" },
        ],
    },
];

// Les réponses par défaut, si la personne passe le quiz (« Skip »).
const REPONSES_PAR_DEFAUT = {
    niveau: "Beginner", experience: null, frequence: 4, temps: 15, buts: [], but: null,
    moment: "variable", style: "les-deux", zones: [], pantin: null,
};

// Le niveau, d'après l'expérience (et la fréquence pour les plus de 2 ans).
function niveauSelonProfil(experience, frequence) {
    if (experience === "6-mois-2-ans") return "Intermediate";
    if (experience === "plus-2-ans") return frequence >= 6 ? "Advanced" : "Intermediate";
    return "Beginner";
}

// Garde seulement des réponses connues ; le reste prend la valeur par défaut.
// Accepte aussi les anciennes réponses de la V19 ({ niveau, but, temps }).
function validerReponsesQuiz(reponses) {
    const propres = { ...REPONSES_PAR_DEFAUT, buts: [], zones: [] };
    if (!reponses || typeof reponses !== "object") return propres;
    // Les durées d'avant (5, 10 ou 20 minutes) prennent la plus proche d'aujourd'hui.
    const ANCIENNES_DUREES = { 5: 15, 10: 15, 20: 30 };
    for (const question of QUESTIONS_QUIZ) {
        let valeur = reponses[question.id];
        if (question.id === "temps" && ANCIENNES_DUREES[valeur]) valeur = ANCIENNES_DUREES[valeur];
        if (question.multiple) {
            const liste = Array.isArray(valeur) ? valeur : [];
            propres[question.id] = question.reponses.map((r) => r.valeur).filter((v) => liste.includes(v));
        } else {
            const reponse = question.reponses.find((r) => r.valeur === valeur);
            if (reponse) propres[question.id] = reponse.valeur;
        }
    }
    // L'ancien quiz avait un seul but.
    if (propres.buts.length === 0 && QUESTIONS_QUIZ[3].reponses.some((r) => r.valeur === reponses.but)) propres.buts = [reponses.but];
    propres.but = propres.buts[0] || null;
    if (propres.experience) propres.niveau = niveauSelonProfil(propres.experience, propres.frequence);
    else if (NIVEAUX.includes(reponses.niveau)) propres.niveau = reponses.niveau;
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

// Les minutes d'un flow au rythme « Auto » : son rythme conseillé, sinon celui de son
// style (version 21 : Vinyasa 2,5 s, Hatha 4 s ; voir rythmeDuFlow dans flows.js).
// 27 décembre 2026 : la vraie durée, celle des cartes et de Practice (temps pour se placer
// compris), au rythme « Auto ». Avant, seulement les respirations : la séance conseillée
// pour « 15 minutes » durait 18 minutes une fois jouée.
function minutesDeBase(flow) {
    return flow.etapes.reduce((total, etape) => total + dureeEtapeFlow(flow, etape, RYTHME_AUTO), 0) / 60;
}

// Une séance conseillée ne dépasse pas le temps choisi de plus de 18 %, ou de 5 min et demie
// pour un temps court (27 décembre 2026 : les séances de YogaVela durent des minutes rondes,
// arrondies vers le haut, demande de Kevin) : 20 min pour 15 min, 35 min pour 30 min, 70 pour 60.
const DEPASSEMENT_TEMPS_MAX = 1.18;
const DEPASSEMENT_MINUTES_MIN = 5.5;

function tempsMaxSeance(temps) {
    return Math.max(temps * DEPASSEMENT_TEMPS_MAX, temps + DEPASSEMENT_MINUTES_MIN);
}
// En dessous, un flow est court (une salutation…) : il est proposé en plusieurs tours.
const MINUTES_FLOW_COURT = 8;

// Le niveau d'un flow : celui de sa posture la plus difficile (0, 1 ou 2).
function niveauDuFlow(flow) {
    return Math.max(0, ...flow.etapes.map((etape) => {
        const posture = trouverPosture(etape.posture);
        return posture ? NIVEAUX.indexOf(posture.niveau) : 0;
    }));
}

// --- La séance conseillée du jour ---
// La note d'un flow pour ce profil : buts, moment, style, temps, zones à ménager.
// Renvoie { score, tours }. Un flow court est proposé en plusieurs tours (5 au plus).
function noterFlowPourProfil(flow, choix, moment) {
    const minutes = minutesDeBase(flow);
    const tours = minutes < MINUTES_FLOW_COURT && !flow.savasanaGuidee ? Math.min(5, Math.max(1, Math.floor(tempsMaxSeance(choix.temps) / minutes))) : 1;
    let score = 0;
    if (choix.buts.some((but) => (flow.buts || []).includes(but))) score += 4;
    if (flow.moment && flow.moment === moment) score += 2;
    if (flow.moment && flow.moment !== moment && moment !== "journee") score -= 2;
    if (choix.style !== "les-deux" && styleFlow(flow) === choix.style) score += 2;
    score -= Math.abs(minutes * tours - choix.temps) / 4;
    // Les postures qui demandent de l'attention (zones à ménager) : moins de points.
    if (choix.zones.length > 0) {
        const concernees = flow.etapes.filter((etape) => zonesAMenagerPour(trouverPosture(etape.posture), choix.zones).length > 0).length;
        score -= 4 * concernees / Math.max(1, flow.etapes.length);
    }
    return { score, tours };
}

// --- Une séance à la bonne durée (version 21) ---
// Le flow principal, puis d'autres flows à la suite tant que la séance est trop
// courte pour le temps choisi (30 min, 1 h…), sans dépasser 4 flows ni en répéter un,
// et du même style (Vinyasa ou Hatha), pour garder un seul rythme de respiration.
// Les flows du matin vont au début, ceux du soir (plus calmes) à la fin.
// Renvoie [{ flow, tours }].
function composerSeance(principal, toursPrincipal, candidats, choix, moment) {
    const blocs = [{ flow: principal, tours: toursPrincipal }];
    let total = minutesDeBase(principal) * toursPrincipal;
    while (blocs.length < 4) {
        let meilleur = null;
        for (const flow of candidats) {
            if (flow.savasanaGuidee || flow.traditionnel || blocs.some((bloc) => bloc.flow.id === flow.id)) continue;
            // Même style que le flow principal : toute la séance garde un seul rythme de respiration.
            if (styleFlow(flow) !== styleFlow(principal)) continue;
            const minutes = minutesDeBase(flow);
            if (minutes < 5) continue;
            if (total + minutes > tempsMaxSeance(choix.temps)) continue; // ferait trop long
            // Le score avec le temps qui reste à remplir.
            const note = noterFlowPourProfil(flow, { ...choix, temps: choix.temps - total }, moment);
            if (!meilleur || note.score > meilleur.score) meilleur = { flow, minutes, score: note.score };
        }
        // On n'ajoute un flow que s'il rapproche du temps choisi.
        if (!meilleur || Math.abs(total + meilleur.minutes - choix.temps) >= Math.abs(total - choix.temps)) break;
        blocs.push({ flow: meilleur.flow, tours: 1 });
        total += meilleur.minutes;
    }
    const rang = (flow) => (flow.moment === "matin" ? 0 : flow.moment === "soir" ? 2 : 1);
    return blocs.map((bloc, index) => ({ ...bloc, index }))
        .sort((a, b) => rang(a.flow) - rang(b.flow) || a.index - b.index)
        .map(({ flow, tours }) => ({ flow, tours }));
}

// Les minutes d'une séance faite de plusieurs blocs.
// (calculées sur la séance assemblée : un seul rythme pour toute la séance).
function minutesDesBlocs(blocs) {
    return minutesDeBase(combinerFlows(blocs));
}

// Les flows possibles pour ce profil : pas au-dessus de son niveau. Version 31 : jamais
// un flow qui contient une posture experte (la Série 1, le final d'Ashtanga avec le Lotus) :
// la séance conseillée, le plan et les programmes ne les proposent pas d'eux-mêmes.
function flowsPourProfil(flows, choix) {
    const niveauMax = NIVEAUX.indexOf(choix.niveau);
    const sansExperte = flows.filter((flow) => !flowAvecExperte(flow));
    const candidats = sansExperte.filter((flow) => niveauDuFlow(flow) <= niveauMax);
    return candidats.length > 0 ? candidats : sansExperte;
}

// Les flows conseillés de la page Flows (version 34), du meilleur au moins bon pour le
// profil ; ceux qui ne vont pas avec le niveau restent là, mais à la fin.
// Sans profil de pratique : l'ordre de la liste, et personnalise = false.
// Le moment de la journée ne compte pas : l'ordre ne change pas entre le matin et le soir.
function classerFlowsConseilles(flows, reponses) {
    if (!reponses || reponses.passe) return { flows, personnalise: false, pourToi: [] };
    const choix = validerReponsesQuiz(reponses);
    const note = new Map(flows.map((flow) => [flow.id, noterFlowPourProfil(flow, choix, "journee").score]));
    const possibles = new Set(flows.filter((flow) => !flowAvecExperte(flow) &&
        niveauDuFlow(flow) <= NIVEAUX.indexOf(choix.niveau)).map((flow) => flow.id));
    const classes = [...flows].sort((a, b) =>
        possibles.has(b.id) - possibles.has(a.id) || note.get(b.id) - note.get(a.id));
    // Les 3 premiers portent l'étiquette « For you ».
    const pourToi = classes.filter((flow) => possibles.has(flow.id)).slice(0, 3).map((flow) => flow.id);
    return { flows: classes, personnalise: true, pourToi, style: choix.style };
}

// Renvoie { flow, tours, minutes, raison } : le flow qui va le mieux avec le profil
// et le moment de la journée, sans dépasser le niveau.
// Version 21 : le profil n'est qu'un point de départ. « seances » (l'historique) fait
// varier les propositions : un flow pratiqué ces 3 derniers jours perd des points.
function seanceConseillee(flows, reponses, maintenant, seances = []) {
    const choix = validerReponsesQuiz(reponses);
    const moment = momentDeLaJournee(maintenant);
    const jour = jourLocal(maintenant);

    let meilleur = null;
    const possibles = flowsPourProfil(flows, choix);
    // D'abord les flows qui tiennent dans le temps choisi (s'il y en a).
    // (la relaxation guidée de 5 min n'est pas une séance du jour à elle seule)
    const tiennent = possibles.filter((flow) => {
        if (flow.savasanaGuidee) return false;
        const { tours } = noterFlowPourProfil(flow, choix, moment);
        return minutesDeBase(flow) * tours <= tempsMaxSeance(choix.temps);
    });
    for (const flow of (tiennent.length ? tiennent : possibles)) {
        const note = noterFlowPourProfil(flow, choix, moment);
        // Un tout petit bonus qui change chaque jour, pour varier les propositions.
        const score = note.score + (nombreDuTexte(jour + flow.id) % 100) / 100 - 3 * foisRecentes(flow.id, seances, maintenant);
        if (!meilleur || score > meilleur.score) meilleur = { flow, tours: note.tours, score };
    }
    if (!meilleur) return null;

    const raisons = [];
    const butCommun = choix.buts.find((but) => (meilleur.flow.buts || []).includes(but));
    if (butCommun) raisons.push(QUESTIONS_QUIZ[3].reponses.find((r) => r.valeur === butCommun).raison);
    if (meilleur.flow.moment === "matin" && moment === "matin") raisons.push("a good start to the day");
    if (meilleur.flow.moment === "soir" && moment === "soir") raisons.push("a calm end to the day");
    const blocs = composerSeance(meilleur.flow, meilleur.tours, flowsPourProfil(flows, choix), choix, moment);
    return {
        flow: meilleur.flow,
        tours: meilleur.tours,
        blocs,
        minutes: Math.round(minutesDesBlocs(blocs)),
        raison: raisons.length ? "For " + raisons.join(", ") + "." : "A balanced session for today.",
    };
}

// Combien de fois ce flow a été pratiqué ces 3 derniers jours (seul ou dans une
// séance de plusieurs flows à la suite).
function foisRecentes(idFlow, seances, maintenant) {
    const limite = new Date(maintenant).getTime() - 3 * 24 * 3600 * 1000;
    return (seances || []).filter((seance) => {
        if (!seance || new Date(seance.date).getTime() < limite) return false;
        const blocs = blocsDeSeanceComposee(seance.flowId);
        return seance.flowId === idFlow || Boolean(blocs && blocs.some((bloc) => bloc.flow === idFlow));
    }).length;
}

// --- Le plan « Your first 2 weeks » (version 21) ---
// Un programme fabriqué pour ce profil : autant de séances que la personne veut en
// faire par semaine (2, 3 ou 5), pendant 2 semaines, en variant les flows et en
// commençant en douceur. Il se range et se suit comme les autres programmes.
const ID_PLAN_DEPART = "first-2-weeks";

function seancesParSemaine(frequence) {
    return frequence >= 6 ? 5 : frequence >= 4 ? 3 : 2;
}

function planDeDepart(flows, reponses) {
    const choix = validerReponsesQuiz(reponses);
    const parSemaine = seancesParSemaine(choix.frequence);
    const total = parSemaine * 2;
    // Le plan propose de vraies séances de yoga : pas la relaxation guidée seule.
    // Pas de séance bien plus longue que le temps choisi (la Série 1 dure 88 min).
    const parDuree = flows.filter((flow) => !flow.savasanaGuidee && minutesDeBase(flow) <= choix.temps * 1.3);
    const candidats = flowsPourProfil(parDuree.length > 0 ? parDuree : flows.filter((flow) => !flow.savasanaGuidee), choix);
    const moment = choix.moment === "variable" ? "journee" : choix.moment;
    const utilisations = {};
    const jours = [];
    for (let numero = 0; numero < total; numero++) {
        let meilleur = null;
        for (const flow of candidats) {
            const note = noterFlowPourProfil(flow, choix, moment);
            let score = note.score - 3 * (utilisations[flow.id] || 0);
            // Les deux premières séances : plutôt douces (un flow « Beginner »).
            if (numero < 2 && niveauDuFlow(flow) > 0) score -= 2;
            if (numero === 0 && flow.traditionnel) continue;
            if (!meilleur || score > meilleur.score) meilleur = { flow, tours: note.tours, score };
        }
        if (!meilleur) break;
        // Une séance à la bonne durée (plusieurs flows à la suite si besoin).
        const blocs = composerSeance(meilleur.flow, meilleur.tours, candidats, choix, moment);
        for (const bloc of blocs) utilisations[bloc.flow.id] = (utilisations[bloc.flow.id] || 0) + 1;
        const semaine = numero < parSemaine ? 1 : 2;
        const debut = numero === 0 ? "A gentle start" : numero === total - 1 ? "Notice how far you've come" : "Week " + semaine;
        jours.push({
            flow: blocs[0].flow.id,
            tours: blocs[0].tours,
            blocs: blocs.map((bloc) => ({ flow: bloc.flow.id, tours: bloc.tours })),
            texte: debut,
            minutes: Math.round(minutesDesBlocs(blocs)),
        });
    }
    // La durée annoncée est celle des vraies séances du plan.
    const durees = jours.map((jour) => jour.minutes);
    const plusCourte = Math.min(...durees);
    const plusLongue = Math.max(...durees);
    const duree = plusLongue - plusCourte <= 4 ? "about " + Math.round((plusCourte + plusLongue) / 2) + " min" : plusCourte + "–" + plusLongue + " min";
    return {
        id: ID_PLAN_DEPART,
        titre: "Your first 2 weeks",
        description: parSemaine + " sessions a week, " + duree + " each, chosen from your answers. Go at your own pace.",
        personnel: true,
        jours,
    };
}

// --- La posture du jour ---
// La même toute la journée (et pour tout le monde au même niveau), une autre demain.
// Version 21 : sans les postures qui touchent une zone à ménager (s'il en reste).
function postureDuJour(postures, maintenant, niveau = "Beginner", zones = []) {
    const niveauMax = Math.max(0, NIVEAUX.indexOf(niveau));
    const permises = postures.filter((p) => NIVEAUX.indexOf(p.niveau) <= niveauMax && p.id !== "samasthiti" && p.id !== "savasana" &&
        !jamaisProposee(p)); // jamais une posture à risque (V29) ni experte (V31)
    const douces = permises.filter((p) => zonesAMenagerPour(p, zones).length === 0);
    const candidates = douces.length > 0 ? douces : permises;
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
    // Version 40 : un programme du soir, pour se poser avant de dormir (sans promesse médicale).
    {
        id: "sleep-5",
        titre: "Calm evenings",
        description: "Five slow evening sessions to put the day down before bed. Dim the lights and take your time.",
        jours: [
            { flow: "sleep-deep-rest", texte: "Slow down before bed" },
            { flow: "shoulders-neck", texte: "Let go of the day's tension" },
            { flow: "evening-unwind", texte: "Long, quiet holds" },
            { flow: "hip-opening", tours: 2, texte: "Soft hips, slow breath" },
            { flow: "sleep-deep-rest", texte: "Your evening ritual" },
        ],
    },
    // Version 42 : une semaine de Yin (avec la nouvelle pratique Yin, demande de Kevin).
    {
        id: "yin-5",
        titre: "Yin week",
        description: "Five quiet Yin sessions: long, passive holds on the floor. Bring a cushion, stay still and let time do the work.",
        jours: [
            { flow: "yin-short", texte: "Discover stillness" },
            { flow: "yin-spine", texte: "A softer spine" },
            { flow: "yin-sleep", texte: "A slow evening" },
            { flow: "yin-hips", texte: "Deep hips" },
            { flow: "yin-short", texte: "Notice what changed" },
        ],
    },
];

// planPerso : le plan « Your first 2 weeks » gardé dans le navigateur (ou null).
function trouverProgramme(id, planPerso = null) {
    if (planPerso && planPerso.id === id) return planPerso;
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

// Les blocs d'un jour de programme : [{ flow (id), tours }].
function blocsDuJour(jour) {
    return jour.blocs && jour.blocs.length > 0 ? jour.blocs : [{ flow: jour.flow, tours: jour.tours || 1 }];
}

// L'identifiant de la séance d'un jour : celui du flow, ou d'une séance composée.
function idSeanceDuJour(jour) {
    const blocs = blocsDuJour(jour);
    return blocs.length > 1 ? idSeanceComposee(blocs) : blocs[0].flow;
}

// La séance d'un jour, prête à jouer (avec ses tours), à partir des flows de base.
// Renvoie null si un flow manque.
function seanceDuJour(jour, flows) {
    const blocs = blocsDuJour(jour).map((bloc) => ({ flow: flows.find((flow) => flow.id === bloc.flow), tours: bloc.tours || 1 }));
    if (blocs.some((bloc) => !bloc.flow)) return null;
    return combinerFlows(blocs);
}

// L'adresse de la séance d'un jour de programme.
function adresseJourProgramme(programme, jour) {
    const etape = programme.jours[jour];
    const blocs = blocsDuJour(etape);
    const tours = blocs.length > 1 ? 1 : blocs[0].tours;
    return "seance.html?flow=" + encodeURIComponent(idSeanceDuJour(etape)) + "&tours=" + tours +
        "&programme=" + encodeURIComponent(programme.id) + "&jour=" + jour;
}

// Le nom des flows d'un jour, pour la carte (« Morning Wake-Up + Evening Unwind »).
function nomSeanceDuJour(jour, flows) {
    return blocsDuJour(jour).map((bloc) => {
        const flow = flows.find((unFlow) => unFlow.id === bloc.flow);
        return (flow ? flow.titre : bloc.flow) + (bloc.tours > 1 ? " × " + bloc.tours : "");
    }).join(" + ");
}

// Le programme en cours, pour le petit rappel en haut de Today :
// { programme, jour (numéro), total, termine } ou null.
function programmeEnCours(donnees, maintenant) {
    if (!donnees || !donnees.actif) return null;
    const programme = trouverProgramme(donnees.actif, donnees.plan || null);
    if (!programme) return null;
    const etat = etatProgramme(programme, (donnees.suivis || {})[programme.id] || null, maintenant);
    return { programme, jour: etat.prochain, faits: etat.faits, total: etat.total, termine: etat.termine, faitAujourdhui: etat.faitAujourdhui };
}

// --- Ce qui est gardé dans le navigateur (version 21) ---
// Ces trois fonctions ne sont pas « pures » : elles lisent et écrivent dans
// localStorage (lireStockage, ecrireStockage et cleUtilisateur sont dans profils.js).
// Elles sont partagées par Today (accueil.js) et le questionnaire (bienvenue.js).
const CLE_QUIZ = "iaYoga.quiz";
const CLE_PROGRAMMES = "iaYoga.programmes";

// Les réponses du profil : null si la personne n'a jamais vu le questionnaire.
// { passe: true } si elle l'a passé (on ne le lui impose plus).
function lireQuiz() {
    return lireStockage(cleUtilisateur(CLE_QUIZ), null);
}

// { actif, suivis, plan } : plan est le plan « Your first 2 weeks », ou null.
function lireProgrammes() {
    const donnees = lireStockage(cleUtilisateur(CLE_PROGRAMMES), null);
    if (!donnees || typeof donnees !== "object") return { actif: null, suivis: {}, plan: null };
    const plan = donnees.plan && Array.isArray(donnees.plan.jours) && donnees.plan.jours.length > 0 ? donnees.plan : null;
    return { actif: donnees.actif || null, suivis: donnees.suivis || {}, plan };
}

// Enregistre le profil, applique le pantin et refait le plan « Your first 2 weeks ».
// Renvoie le plan.
function enregistrerProfilPratique(reponses) {
    const propres = validerReponsesQuiz(reponses);
    ecrireStockage(cleUtilisateur(CLE_QUIZ), propres);
    if (propres.pantin) changerPantin(propres.pantin);
    const donnees = lireProgrammes();
    donnees.plan = planDeDepart(FLOWS_DE_BASE, propres);
    delete donnees.suivis[ID_PLAN_DEPART];
    if (!donnees.actif || donnees.actif === ID_PLAN_DEPART) donnees.actif = ID_PLAN_DEPART;
    ecrireStockage(cleUtilisateur(CLE_PROGRAMMES), donnees);
    return donnees.plan;
}

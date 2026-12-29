// « 🌬️ Breathe » (28 décembre 2026, après le comparatif avec les autres applis : Down Dog,
// Glo et les applis de méditation proposent des exercices de respiration, pas YogaVela).
// Quelques minutes de respiration guidée, sans tapis : un rond qui grandit à l'inspiration,
// reste immobile pendant la rétention, rapetisse à l'expiration, et la voix qui le dit.
// Ici : les règles, en fonctions pures (testées). La page : respiration.html + respiration.js.

// Chaque exercice : des phases (« inspire », « retiens », « expire », « attends »), en secondes.
// Textes prudents : on respire par le nez sans forcer, et on reprend un souffle normal si la
// tête tourne. Les rétentions restent courtes (4 s, sauf le 4-7-8 : 7 s, 4 cycles conseillés).
const EXERCICES_RESPIRATION = [
    {
        id: "coherence",
        nom: "Calm breathing",
        sousTitre: "5 s in, 5 s out",
        description: "An even, slow rhythm of six breaths a minute. A good start for anyone.",
        phases: [["inspire", 5], ["expire", 5]],
    },
    {
        id: "expiration-longue",
        nom: "Longer exhale",
        sousTitre: "4 s in, 6 s out",
        description: "Breathing out a little longer than you breathe in helps many people slow down.",
        phases: [["inspire", 4], ["expire", 6]],
    },
    {
        id: "carre",
        nom: "Box breathing",
        sousTitre: "4 s in, hold 4, out 4, hold 4",
        description: "Four equal sides, like a square. Helps you focus. Keep the holds soft, never strained.",
        phases: [["inspire", 4], ["retiens", 4], ["expire", 4], ["attends", 4]],
    },
    {
        id: "4-7-8",
        nom: "4-7-8 for sleep",
        sousTitre: "4 s in, hold 7, out 8",
        description: "A slow rhythm for the evening. Start with a few rounds; if the hold feels long, shorten it.",
        phases: [["inspire", 4], ["retiens", 7], ["expire", 8]],
        cyclesMax: 8,
    },
];

const MINUTES_RESPIRATION = [1, 3, 5, 10];

// Ce que la voix et l'écran disent au début de chaque phase.
const TEXTES_PHASES_RESPIRATION = {
    inspire: "Inhale",
    retiens: "Hold the breath",
    expire: "Exhale",
    attends: "Hold the breath",
};

// Les phrases de la voix (enregistrées par scripts/creer-voix.js, ton doux).
const PHRASES_VOIX_RESPIRATION = ["Inhale", "Hold the breath", "Exhale", "Well done. Take a moment before you get up."];
const PHRASE_FIN_RESPIRATION = PHRASES_VOIX_RESPIRATION[3];

const AVERTISSEMENT_RESPIRATION = "Breathe through your nose if you can, without forcing. If you feel dizzy, go back to your normal breathing.";

function trouverExerciceRespiration(id) {
    return EXERCICES_RESPIRATION.find((exercice) => exercice.id === id) || EXERCICES_RESPIRATION[0];
}

function dureeCycleRespiration(exercice) {
    return exercice.phases.reduce((total, [, secondes]) => total + secondes, 0);
}

// Le nombre de cycles pour environ « minutes » minutes (au moins 1 ; jamais plus que le
// maximum conseillé de l'exercice).
function cyclesRespiration(exercice, minutes) {
    const cycles = Math.max(1, Math.round((minutes * 60) / dureeCycleRespiration(exercice)));
    return exercice.cyclesMax ? Math.min(exercice.cyclesMax, cycles) : cycles;
}

function dureeExerciceRespiration(exercice, minutes) {
    return cyclesRespiration(exercice, minutes) * dureeCycleRespiration(exercice);
}

// Où on en est après « ecoule » secondes : la phase, le temps qui reste dans la phase, le
// cycle (à partir de 1), et la taille du rond (de 0 = petit à 1 = grand).
function etatRespiration(exercice, minutes, ecoule) {
    const total = dureeExerciceRespiration(exercice, minutes);
    if (ecoule >= total) return { fini: true, cycle: cyclesRespiration(exercice, minutes), taille: 0, reste: 0 };
    const temps = Math.max(0, ecoule);
    const cycle = Math.floor(temps / dureeCycleRespiration(exercice));
    let dansCycle = temps - cycle * dureeCycleRespiration(exercice);
    let tailleAvant = 0;
    for (let index = 0; index < exercice.phases.length; index++) {
        const [phase, secondes] = exercice.phases[index];
        if (dansCycle < secondes) {
            const avancement = dansCycle / secondes;
            const taille = phase === "inspire" ? avancement : phase === "expire" ? 1 - avancement : tailleAvant;
            return {
                fini: false,
                phase,
                index,
                cycle: cycle + 1,
                restePhase: secondes - dansCycle,
                reste: total - temps,
                taille,
            };
        }
        dansCycle -= secondes;
        tailleAvant = phase === "inspire" ? 1 : phase === "expire" ? 0 : tailleAvant;
    }
    return { fini: true, cycle: cycle + 1, taille: 0, reste: 0 };
}

// La séance gardée dans Progress (comme une séance de Practice, sans postures).
function seanceRespiration(exercice, secondes) {
    return {
        flowId: "breathe-" + exercice.id,
        titre: "Breathe: " + exercice.nom,
        secondes: Math.round(secondes),
        postures: [],
    };
}

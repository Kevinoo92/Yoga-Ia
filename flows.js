// Tout ce qui concerne les flows : ceux fournis avec l'appli (FLOWS_DE_BASE,
// dans donnees.js) et ceux que tu crées, enregistrés dans le navigateur.

// Réglage : la durée d'une respiration, en secondes.
const DUREE_RESPIRATION = 2.5;

// Le nom sous lequel tes flows sont rangés dans le navigateur.
const CLE_MES_FLOWS = "iaYoga.mesFlows";

// localStorage est une petite mémoire du navigateur, qui reste après la
// fermeture de la page. Elle ne stocke que du texte : on transforme donc
// la liste en texte avec JSON.stringify, et inversement avec JSON.parse.
// try / catch : certains navigateurs (navigation privée) refusent localStorage.
function lireMesFlows() {
    try {
        return JSON.parse(localStorage.getItem(CLE_MES_FLOWS)) || [];
    } catch (erreur) {
        return [];
    }
}

function enregistrerMesFlows(liste) {
    try {
        localStorage.setItem(CLE_MES_FLOWS, JSON.stringify(liste));
        return true;
    } catch (erreur) {
        return false;
    }
}

function tousLesFlows() {
    return [...FLOWS_DE_BASE, ...lireMesFlows()];
}

function trouverFlow(id) {
    return tousLesFlows().find((flow) => flow.id === id);
}

function ajouterFlow(titre, etapes) {
    const flow = {
        id: "my-flow-" + Date.now(), // Date.now() donne un nombre unique
        titre: titre,
        description: "Created by you",
        personnel: true,
        etapes: etapes,
    };
    enregistrerMesFlows([...lireMesFlows(), flow]);
    return flow;
}

function supprimerFlow(id) {
    enregistrerMesFlows(lireMesFlows().filter((flow) => flow.id !== id));
}

// Durée d'un flow en secondes.
function dureeFlow(flow) {
    let total = 0;
    for (const etape of flow.etapes) {
        total += (etape.respirations || 1) * DUREE_RESPIRATION;
    }
    return total;
}

// --- Le générateur de flows ---
// Il choisit des postures au hasard parmi celles du type demandé, puis les
// range dans un ordre logique : debout, puis assis, puis au sol.
const ORDRE_POSITIONS = { Standing: 0, Seated: 1, Floor: 2 };

function genererEtapes(focus, nombre) {
    const candidates = POSTURES.filter((posture) =>
        posture.id !== "samasthiti" &&
        posture.id !== "savasana" &&
        (focus === "Any" || posture.types.includes(focus)));

    // Mélange de la liste (algorithme de Fisher-Yates).
    const melange = [...candidates];
    for (let i = melange.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [melange[i], melange[j]] = [melange[j], melange[i]];
    }

    const choisies = melange.slice(0, nombre);
    choisies.sort((a, b) => ORDRE_POSITIONS[a.position] - ORDRE_POSITIONS[b.position]);

    return [
        { posture: "samasthiti", respiration: "Starting position" },
        ...choisies.map((posture) => ({
            posture: posture.id, respiration: "Hold for 5 breaths", respirations: 5,
        })),
        { posture: "savasana", respiration: "Rest for 10 breaths", respirations: 10 },
    ];
}

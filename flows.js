// Tout ce qui concerne les flows : ceux fournis avec l'appli (FLOWS_DE_BASE,
// dans donnees.js) et ceux que tu crées, enregistrés dans le navigateur.

// Réglage : la durée d'une respiration, en secondes.
const DUREE_RESPIRATION = 2.5;

// Le nom sous lequel tes flows sont rangés dans le navigateur.
const CLE_MES_FLOWS = "iaYoga.mesFlows";

// localStorage est une petite mémoire du navigateur, qui reste après la
// fermeture de la page. Les fonctions lireStockage et ecrireStockage
// (dans profils.js) s'occupent de transformer les données en texte.
// Chaque utilisateur a ses propres flows (voir cleUtilisateur dans profils.js).
function lireMesFlows() {
    return lireStockage(cleUtilisateur(CLE_MES_FLOWS), []);
}

function enregistrerMesFlows(liste) {
    return ecrireStockage(cleUtilisateur(CLE_MES_FLOWS), liste);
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

// --- Les flows repliés (page Flows) ---
// On retient la liste des flows repliés, pour les retrouver comme on les a laissés.
const CLE_FLOWS_REPLIES = "iaYoga.flowsReplies";

function flowEstReplie(id) {
    return lireStockage(CLE_FLOWS_REPLIES, []).includes(id);
}

function changerRepli(id, replie) {
    const autres = lireStockage(CLE_FLOWS_REPLIES, []).filter((autreId) => autreId !== id);
    ecrireStockage(CLE_FLOWS_REPLIES, replie ? [...autres, id] : autres);
}

// --- Le carrousel des étapes (pages Flows et Practice) ---

function creerCarteEtape(etape, numero) {
    const posture = trouverPosture(etape.posture);
    const carte = document.createElement("article");
    carte.className = "carte-etape";

    const numeroEtape = document.createElement("span");
    numeroEtape.className = "numero-etape";
    numeroEtape.textContent = numero;

    const nom = document.createElement("strong");
    nom.textContent = posture.nom;

    const respiration = document.createElement("span");
    respiration.className = "respiration";
    respiration.textContent = etape.note ? etape.respiration + ", " + etape.note : etape.respiration;

    // Le nom sanskrit apparaît au survol de la carte (attribut title).
    carte.title = posture.nomSanskrit;
    carte.append(numeroEtape, dessinerAvatar(posture.avatar), nom, respiration);
    return carte;
}

// Renvoie le cadre complet : les flèches ‹ › et la bande de cartes qui défile.
// La bande elle-même est accessible avec cadre.querySelector(".carrousel").
function creerCarrousel(etapes) {
    const carrousel = document.createElement("div");
    carrousel.className = "carrousel";
    etapes.forEach((etape, index) => carrousel.append(creerCarteEtape(etape, index + 1)));

    const precedent = document.createElement("button");
    precedent.className = "fleche gauche";
    precedent.textContent = "‹";
    precedent.setAttribute("aria-label", "Previous poses");
    precedent.addEventListener("click", () => carrousel.scrollBy({ left: -carrousel.clientWidth * 0.8, behavior: "smooth" }));

    const suivant = document.createElement("button");
    suivant.className = "fleche droite";
    suivant.textContent = "›";
    suivant.setAttribute("aria-label", "Next poses");
    suivant.addEventListener("click", () => carrousel.scrollBy({ left: carrousel.clientWidth * 0.8, behavior: "smooth" }));

    const cadre = document.createElement("div");
    cadre.className = "cadre-carrousel";
    cadre.append(precedent, carrousel, suivant);
    return cadre;
}

// Pendant une séance : l'étape « numero » est-elle passée, en cours ou à venir ?
function etatEtape(numero, numeroEnCours) {
    if (numero < numeroEnCours) return "passee";
    if (numero === numeroEnCours) return "en-cours";
    return "a-venir";
}

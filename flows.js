// Tout ce qui concerne les flows : ceux fournis avec l'appli (FLOWS_DE_BASE,
// dans donnees.js) et ceux que tu crées.
// Tes flows sont enregistrés en ligne si tu es connecté (table « flows » de
// Supabase), sinon dans ce navigateur (localStorage).
//
// Ces fonctions renvoient des « promesses » (async) : la réponse d'internet
// prend un petit moment, on l'attend avec « await ».

// Réglage : la durée d'une respiration, en secondes (version 19 : on peut la choisir).
// Les flows sont écrits en nombre de respirations ; la durée réelle en découle.
// « Quick » (2,5 s) est le rythme d'origine : 240 respirations = 10 minutes.
const RYTHMES_RESPIRATION = [
    { secondes: 2.5, texte: "Quick breath (2.5 s)" },
    { secondes: 4, texte: "Calm breath (4 s)" },
    { secondes: 5, texte: "Slow breath (5 s)" },
    { secondes: 8, texte: "Ashtanga breath (8 s)" }, // la respiration longue (ujjayi) de l'Ashtanga
];
const CLE_RYTHME = "iaYoga.rythmeRespiration";

// --- Les deux styles de yoga (version 21) : Vinyasa et Hatha ---
// Vinyasa : les postures s'enchaînent, un mouvement par respiration (tenues courtes).
// Hatha : on reste plusieurs respirations lentes dans chaque posture.
// Chaque style a son rythme de respiration conseillé, utilisé quand le réglage
// « Breathing » de Practice est sur « Auto » (le réglage par défaut).
const STYLES_FLOW = {
    vinyasa: {
        nom: "Vinyasa", icone: "🌊", rythme: 2.5,
        texte: "Flowing: one movement per breath, with a few key poses held for several breaths.",
    },
    hatha: {
        nom: "Hatha", icone: "🪷", rythme: 4,
        texte: "Steady: poses held for several slow, deep breaths.",
    },
    // Version 42 (demande de Kevin) : le Yin, de longues tenues passives au sol.
    yin: {
        nom: "Yin", icone: "🌙", rythme: 5,
        texte: "Still: long, passive holds on the floor, 2 to 5 minutes, muscles soft.",
    },
};

// Un flow Yin créé par une personne : au moins 3 postures tenues, et la plupart (60 %)
// tenues 20 respirations ou plus (Savasana et position de départ mises à part).
const TENUE_MIN_YIN = 20;

// Le style d'un flow : celui qu'il indique (« style »), sinon on le devine.
// Un Vinyasa garde aussi quelques postures plusieurs respirations : on regarde
// donc la part d'étapes courtes (1 ou 2 respirations, au moins 30 %), ou un
// enchaînement « vinyasa » (Chaturanga → Upward Dog → Downward Dog). Sinon : Hatha.
const ENCHAINEMENT_VINYASA = ["chaturanga", "chien-tete-en-haut", "chien-tete-en-bas"];

function styleFlow(flow) {
    if (flow && STYLES_FLOW[flow.style]) return flow.style;
    const etapes = (flow && flow.etapes) || [];
    if (etapes.length === 0) return "hatha";
    const ids = etapes.map((etape) => etape.posture);
    const avecVinyasa = ids.some((id, index) => ENCHAINEMENT_VINYASA.every((attendu, decalage) => ids[index + decalage] === attendu));
    const courtes = etapes.filter((etape) => (etape.respirations || 1) <= 2).length;
    if (avecVinyasa || (courtes >= 3 && courtes / etapes.length >= 0.3)) return "vinyasa";
    const postures = etapes.filter((etape) => etape.posture !== "savasana" && etape.respiration !== "Starting position");
    const longues = postures.filter((etape) => (etape.respirations || 1) >= TENUE_MIN_YIN).length;
    return longues >= 3 && longues / postures.length >= 0.6 ? "yin" : "hatha";
}

// Le réglage gardé dans ce navigateur : « auto » (selon le style du flow, par défaut)
// ou un nombre de secondes choisi par la personne.
const RYTHME_AUTO = "auto";

// Version 23 (demande de Kevin) : en plus des rythmes proposés, la personne peut
// choisir le sien, de 2 à 10 secondes par respiration, par demi-seconde.
const RYTHME_MIN = 2;
const RYTHME_MAX = 10;

// Un nombre de secondes possible (arrondi à la demi-seconde), sinon 2,5 s (le rythme d'origine).
function rythmeValide(valeur) {
    if (valeur === null || valeur === undefined || valeur === "") return 2.5;
    const secondes = Math.round(Number(valeur) * 2) / 2;
    return Number.isFinite(secondes) && secondes >= RYTHME_MIN && secondes <= RYTHME_MAX ? secondes : 2.5;
}

// Un rythme choisi par la personne (pas un des rythmes proposés) ?
function rythmePersonnel(secondes) {
    return typeof secondes === "number" && !RYTHMES_RESPIRATION.some((r) => r.secondes === secondes);
}

// « 6 s per breath · 10 breaths a minute »
function texteRythme(secondes) {
    const parMinute = Math.round((60 / secondes) * 10) / 10;
    return secondes + " s per breath · " + parMinute + " breaths a minute";
}
function reglageRythmeValide(valeur) {
    if (valeur === null || valeur === undefined || valeur === "" || valeur === RYTHME_AUTO) return RYTHME_AUTO;
    return rythmeValide(valeur);
}
function lireReglageRythme() {
    try {
        return reglageRythmeValide(localStorage.getItem(CLE_RYTHME));
    } catch (erreur) {
        return RYTHME_AUTO; // navigateur sans stockage
    }
}
// Le rythme en secondes (2,5 s quand le réglage est « auto » et qu'on ne connaît pas le flow).
function lireRythme() {
    const reglage = lireReglageRythme();
    return reglage === RYTHME_AUTO ? 2.5 : reglage;
}

// Le rythme à utiliser pour un flow : son rythme conseillé (Ashtanga : 8 s), sinon
// le réglage de la personne, ou en « auto » le rythme de son style (Vinyasa 2,5 s, Hatha 4 s).
function rythmeDuFlow(flow, reglage = lireReglageRythme()) {
    if (flow && flow.rythmeConseille) return flow.rythmeConseille;
    if (reglage !== RYTHME_AUTO) return rythmeValide(reglage);
    return STYLES_FLOW[styleFlow(flow)].rythme;
}

// Version 36 (remarque de Kevin : ses flows semblaient trop courts) : dans un flow créé par
// une personne, le style se devine. S'il devenait « Vinyasa », TOUTES ses respirations
// passaient de 4 à 2,5 s : 5 respirations ne duraient plus que 12 s, et ajouter des postures
// raccourcissait le flow. Maintenant, en « Auto », seuls les mouvements (1 ou 2 respirations)
// vont vite ; une posture tenue garde une respiration calme. Les flows fournis avec l'appli
// (style écrit dans donnees.js) et un rythme choisi par la personne ne changent pas.
function flowCree(flow) {
    return !STYLES_FLOW[flow && flow.style] && !(flow && flow.rythmeConseille);
}

function rythmeEtape(flow, etape, reglage = lireReglageRythme()) {
    const rythme = rythmeDuFlow(flow, reglage);
    if (flowCree(flow) && reglage === RYTHME_AUTO && (etape.respirations || 1) >= 3) return STYLES_FLOW.hatha.rythme;
    return rythme;
}

// Version 37 (accord de Kevin) : dans un flow créé, on a 5 secondes pour s'installer dans
// chaque posture tenue (3 respirations ou plus) ; les mouvements rapides s'enchaînent.
// Les flows de YogaVela gardent leur durée : leurs transitions sont déjà dans leurs étapes.
const DUREE_INSTALLATION = 5;

// Version 43 (demande de Kevin) : pour une posture tenue (5 respirations ou plus), la voix
// donne d'abord les consignes pour se placer (la description), puis laisse un temps
// d'installation, et dit ensuite le nom et les respirations. Pas pour une posture en
// mouvement, Savasana, ni les flows qui ont leur
// propre rythme (Série 1 d'Ashtanga, relaxation guidée : ils gardent leurs comptes ; le Yin, si).
// Une tenue de 3 ou 4 respirations (salutation Hatha…) reste un enchaînement : le nom et les respirations.
const RESPIRATIONS_DECRITES = 5;
const RESPIRATIONS_DECRITES_REDITES = 8; // Kevin, 27 décembre 2026 : « si le temps le permet »
function etapeDecrite(flow, etape, posture = trouverPosture(etape.posture)) {
    return Boolean(posture && posture.description) && !posture.dynamique && posture.id !== "savasana" &&
        (etape.respirations || 1) >= RESPIRATIONS_DECRITES &&
        // Côté gauche, tour suivant : les consignes aussi, si la tenue est assez longue (8 respirations).
        ((coteEtape(etape) !== "L" && !(etape.tour > 1)) || (etape.respirations || 1) >= RESPIRATIONS_DECRITES_REDITES) &&
        !(flow && flow.rythmeConseille && flow.style !== "yin") &&
        // 27 décembre 2026 (« fais preuve de logique », Kevin) : une posture déjà décrite plus tôt
        // dans la séance (le chien tête en bas de chaque salutation…) n'est redécrite que si la
        // tenue est longue (8 respirations).
        (!dejaDecriteAvant(flow, etape) || (etape.respirations || 1) >= RESPIRATIONS_DECRITES_REDITES) &&
        // Une courte pause de repos (le « rebound » du Yin, moins de 10 respirations) : juste le nom.
        !(POSTURES_DE_REPOS.includes(posture.id) && (etape.respirations || 1) < 10);
}

// Vrai si la même posture apparaît plus tôt dans le flow, tenue assez pour avoir été décrite.
function dejaDecriteAvant(flow, etape) {
    if (!flow || !Array.isArray(flow.etapes)) return false;
    const index = flow.etapes.indexOf(etape);
    if (index <= 0) return false;
    for (let i = 0; i < index; i++) {
        const avant = flow.etapes[i];
        if (avant.posture === etape.posture && (avant.respirations || 1) >= RESPIRATIONS_DECRITES) return true;
    }
    return false;
}

// Le temps qu'il faut pour dire un texte (environ 2,3 mots par seconde, voix lente).
function secondesDeParole(texte) {
    const mots = String(texte || "").split(/\s+/).filter(Boolean).length;
    return mots / 2.3 + 1;
}

// Le temps d'installation : le temps de dire la description, plus 3 s pour se placer
// (12 s au plus). Dans un flow créé, 5 s au moins pour chaque posture tenue (version 37).
const INSTALLATION_MAX = 12;
function installationEtape(flow, etape) {
    const base = flowCree(flow) && (etape.respirations || 1) >= 3 ? DUREE_INSTALLATION : 0;
    const posture = trouverPosture(etape.posture);
    if (!etapeDecrite(flow, etape, posture)) return base;
    return Math.max(base, Math.min(INSTALLATION_MAX, Math.round(secondesDeParole(posture.description)) + 3));
}

// Les secondes d'une étape, installation comprise : la même fonction pour Practice et les cartes.
function dureeEtapeFlow(flow, etape, reglage = lireReglageRythme()) {
    return installationEtape(flow, etape) + (etape.respirations || 1) * rythmeEtape(flow, etape, reglage);
}

let DUREE_RESPIRATION = lireRythme();

// Le cercle de respiration (style.css) suit la même durée, grâce à une variable CSS.
function appliquerRythmeCSS() {
    if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--duree-respiration", DUREE_RESPIRATION + "s");
    }
}
appliquerRythmeCSS();

// Change le réglage (un nombre de secondes, ou « auto ») et le garde pour la prochaine fois.
// Renvoie le réglage gardé. En « auto », la page choisit ensuite le rythme du flow
// avec rythmeDuFlow + utiliserRythme.
function changerRythme(valeur) {
    const reglage = reglageRythmeValide(valeur);
    try {
        localStorage.setItem(CLE_RYTHME, String(reglage));
    } catch (erreur) {
        // pas de stockage : le réglage vaut seulement pour cette page
    }
    if (reglage !== RYTHME_AUTO) DUREE_RESPIRATION = reglage;
    appliquerRythmeCSS();
    return reglage;
}

// Utilise un rythme pour cette page seulement, sans le garder (par exemple le
// rythme conseillé d'un flow). Le réglage gardé dans le navigateur ne change pas.
function utiliserRythme(secondes) {
    DUREE_RESPIRATION = rythmeValide(secondes);
    appliquerRythmeCSS();
    return DUREE_RESPIRATION;
}

// --- Le nombre de respirations par posture (version 23, demande de Kevin) ---
// Dans Practice, la liste « Holds » : « as planned » (le flow tel qu'il est écrit) ou
// un nombre de respirations pour chaque posture tenue. On ne touche qu'aux tenues
// (3 respirations ou plus) : pas aux transitions d'une respiration (un Vinyasa reste
// un Vinyasa), ni aux postures en mouvement, ni à la position de départ, ni à Savasana.
const TENUE_PREVUE = "plan";
const TENUES_POSSIBLES = [3, 5, 8, 10, 15];
const CLE_TENUE = "iaYoga.tenue";

function reglageTenueValide(valeur) {
    const nombre = Number(valeur);
    return TENUES_POSSIBLES.includes(nombre) ? nombre : TENUE_PREVUE;
}

function lireReglageTenue() {
    try {
        return reglageTenueValide(localStorage.getItem(CLE_TENUE));
    } catch (erreur) {
        return TENUE_PREVUE;
    }
}

function changerReglageTenue(valeur) {
    const reglage = reglageTenueValide(valeur);
    try {
        localStorage.setItem(CLE_TENUE, String(reglage));
    } catch (erreur) {
        // pas de stockage : le réglage vaut seulement pour cette page
    }
    return reglage;
}

// Une étape qu'on peut allonger ou raccourcir.
function etapeAjustable(etape) {
    const posture = typeof trouverPosture === "function" ? trouverPosture(etape.posture) : null;
    return (etape.respirations || 1) >= 3 && etape.posture !== "savasana" &&
        etape.respiration !== "Starting position" && !(posture && posture.dynamique);
}

// Le flow avec ses tenues changées (un nouveau flow : l'original ne bouge pas).
function ajusterTenues(flow, reglage) {
    const nombre = reglageTenueValide(reglage);
    if (nombre === TENUE_PREVUE) return flow;
    const etapes = flow.etapes.map((etape) => {
        if (!etapeAjustable(etape)) return etape;
        const texte = /\d+ breaths/.test(etape.respiration || "")
            ? etape.respiration.replace(/\d+ breaths/, nombre + " breaths")
            : "Hold for " + nombre + " breaths";
        return { ...etape, respirations: nombre, respiration: texte };
    });
    return { ...flow, etapes };
}

// --- Tenir plus longtemps les postures importantes (version 23, idée de Kevin) ---
// Une case à cocher dans Practice. Les postures « clés » : les étirements profonds,
// les ouvertures de hanches, les inversions et les torsions au sol, c'est-à-dire celles
// qu'on tient d'habitude 8 respirations ou plus, sauf les postures de repos.
// Cochée : ces postures durent une fois et demie plus longtemps (3 respirations de plus au moins).
const CLE_POSTURES_CLES = "iaYoga.posturesCles";
const POSTURES_DE_REPOS = ["balasana", "sukhasana", "vajrasana", "virasana", "advasana", "prasarita-balasana", "apanasana", "utpluthih"];

function estPostureCle(posture) {
    return Boolean(posture) && posture.tenue >= 8 && !posture.dynamique && posture.id !== "savasana" &&
        (posture.types || []).length > 0 && !POSTURES_DE_REPOS.includes(posture.id);
}

function lirePosturesCles() {
    try {
        return localStorage.getItem(CLE_POSTURES_CLES) === "oui";
    } catch (erreur) {
        return false;
    }
}

function changerPosturesCles(actif) {
    try {
        localStorage.setItem(CLE_POSTURES_CLES, actif ? "oui" : "non");
    } catch (erreur) {
        // pas de stockage : le réglage vaut seulement pour cette page
    }
    return Boolean(actif);
}

// Le flow avec ses postures clés tenues plus longtemps (un nouveau flow).
function allongerPosturesCles(flow, actif) {
    if (!actif) return flow;
    const etapes = flow.etapes.map((etape) => {
        const posture = typeof trouverPosture === "function" ? trouverPosture(etape.posture) : null;
        if (!estPostureCle(posture) || !etapeAjustable(etape)) return etape;
        const avant = etape.respirations || 1;
        const nombre = Math.max(avant + 3, Math.round(avant * 1.5));
        const texte = /\d+ breaths/.test(etape.respiration || "")
            ? etape.respiration.replace(/\d+ breaths/, nombre + " breaths")
            : "Hold for " + nombre + " breaths";
        return { ...etape, respirations: nombre, respiration: texte + " · key pose" };
    });
    return { ...flow, etapes };
}

// Le nombre de respirations d'un flow (ne dépend pas du rythme choisi).
function respirationsFlow(flow) {
    return flow.etapes.reduce((total, etape) => total + (etape.respirations || 1), 0);
}

// Le nom sous lequel les flows d'un invité sont rangés dans le navigateur.
const CLE_MES_FLOWS = "iaYoga.mesFlows";

// Une ligne de la table « flows » ↔ un flow dans l'appli.
// Version 30 : un flow enregistré avec une posture que cette version ne connaît pas (créé
// avec une version plus récente, par exemple) ne doit pas casser la page : on retire
// seulement ces étapes à l'affichage, jamais dans ce qui est enregistré.
function retirerPosturesInconnues(flow) {
    const etapes = (Array.isArray(flow.etapes) ? flow.etapes : []).filter((etape) => etape && trouverPosture(etape.posture));
    return flow.etapes && etapes.length === flow.etapes.length ? flow : { ...flow, etapes };
}

function ligneVersFlow(ligne) {
    return { id: ligne.id, titre: ligne.titre, description: "Created by you", personnel: true, etapes: ligne.etapes || [] };
}

function flowVersLigne(flow) {
    return { ...(flow.id && !String(flow.id).startsWith("my-flow-") ? { id: flow.id } : {}), titre: String(flow.titre).slice(0, 80) || "My flow", etapes: flow.etapes || [] };
}

async function lireMesFlows() {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        // En ligne, ou la copie locale sans réseau (voir profils.js).
        return lireEnLigneOuCopie(profil, "flows", "flow", "created_at", ligneVersFlow);
    }
    return lireStockage(cleUtilisateur(CLE_MES_FLOWS), []);
}

async function tousLesFlows() {
    return [...FLOWS_DE_BASE, ...(await lireMesFlows()).map(retirerPosturesInconnues)];
}

async function trouverFlow(id) {
    return (await tousLesFlows()).find((flow) => flow.id === id);
}

async function ajouterFlow(titre, etapes) {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        const flow = { id: nouvelId(), titre, description: "Created by you", personnel: true, etapes };
        try {
            const { error } = await envoyerLigne("flows", flowVersLigne(flow));
            if (error) throw error;
            return flow;
        } catch (erreur) {
            if (!estErreurReseau(erreur, navigator.onLine)) throw erreurClaire(traduireErreur(erreur));
            // Sans réseau : le flow attend, il sera envoyé au retour d'internet.
            mettreEnAttente(profil, { type: "flow", id: flow.id, donnees: flow });
            return { ...flow, enAttente: true };
        }
    }
    const flow = {
        id: "my-flow-" + Date.now(), // Date.now() donne un nombre unique
        titre: titre,
        description: "Created by you",
        personnel: true,
        etapes: etapes,
    };
    ecrireStockage(cleUtilisateur(CLE_MES_FLOWS), [...lireStockage(cleUtilisateur(CLE_MES_FLOWS), []), flow]);
    return flow;
}

// Version 30 : changer le nom ou les postures d'un de ses flows.
async function modifierFlow(id, titre, etapes) {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        // Un flow qui attend encore d'être envoyé : on le change dans la file.
        const attente = lireFileAttente(profil).find((e) => e.id === id);
        if (attente) {
            mettreEnAttente(profil, { ...attente, donnees: { ...attente.donnees, titre, etapes } });
            return;
        }
        const { titre: titreCourt } = flowVersLigne({ titre, etapes });
        const { error } = await clientSupabase.from("flows").update({ titre: titreCourt, etapes }).eq("id", id);
        if (!error) return;
        if (estErreurReseau(error, navigator.onLine)) throw erreurClaire("You're offline: save your changes when you're back online.");
        throw erreurClaire(traduireErreur(error));
    }
    const cle = cleUtilisateur(CLE_MES_FLOWS);
    ecrireStockage(cle, lireStockage(cle, []).map((flow) => (flow.id === id ? { ...flow, titre, etapes } : flow)));
}

async function supprimerFlow(id) {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        // Un flow qui attendait encore d'être envoyé : on le retire simplement de la file.
        const file = lireFileAttente(profil);
        if (file.some((e) => e.id === id)) {
            ecrireStockage(cleFileAttente(profil), retirerDeLaFile(file, [id]));
            return;
        }
        try {
            const { error } = await clientSupabase.from("flows").delete().eq("id", id);
            if (error) throw error;
        } catch (erreur) {
            if (estErreurReseau(erreur, navigator.onLine)) throw erreurClaire("You're offline: you can delete this flow when you're back online.");
            throw erreurClaire(traduireErreur(erreur));
        }
        ecrireStockage(cleCopie("flows", profil), lireStockage(cleCopie("flows", profil), []).filter((f) => f.id !== id));
        return;
    }
    ecrireStockage(cleUtilisateur(CLE_MES_FLOWS), lireStockage(cleUtilisateur(CLE_MES_FLOWS), []).filter((flow) => flow.id !== id));
}

// Durée d'un flow en secondes.
// La durée d'un flow, en secondes. Un flow peut avoir son propre rythme conseillé
// (« rythmeConseille » : la Série 1 d'Ashtanga se pratique avec une respiration
// longue de 8 s) ; sinon, c'est le réglage de Practice, ou en « auto » le rythme
// de son style (version 21 : Vinyasa 2,5 s, Hatha 4 s).
// rythme : facultatif, on ne compte alors que les respirations, à ce rythme ; sinon la vraie
// durée de chaque étape (dureeEtapeFlow).
function dureeFlow(flow, rythme = null) {
    const reglage = lireReglageRythme();
    let total = 0;
    for (const etape of flow.etapes) {
        total += rythme === null ? dureeEtapeFlow(flow, etape, reglage) : (etape.respirations || 1) * rythme;
    }
    return total;
}

// Le flow tel que Practice le joue : avec les réglages « Holds » et « Longer holds on key
// poses » de la personne (version 36).
function flowAvecReglages(flow) {
    // Version 42 : un flow Yin garde ses longues tenues (le réglage « Holds » va de 3 à 15 respirations).
    if (styleFlow(flow) === "yin") return flow;
    return allongerPosturesCles(ajusterTenues(flow, lireReglageTenue()), lirePosturesCles());
}

// La durée à afficher sur une carte : la vraie durée dans Practice. Avant la version 36, les
// cartes oubliaient ces deux réglages.
function dureePratique(flow) {
    return dureeFlow(flowAvecReglages(flow));
}

// --- Les tours, le temps restant et le résumé d'un flow (version 18, fonctions pures) ---

// Répète un flow « tours » fois (par exemple 3 salutations au soleil d'affilée).
// La position de départ (« Starting position ») n'est gardée qu'au premier tour.
// Chaque étape reçoit son numéro de tour, pour afficher « Round 2 of 3 ».
function repeterFlow(flow, tours) {
    const nombre = Math.max(1, Math.min(10, Math.round(Number(tours) || 1)));
    if (nombre === 1) return flow;
    const etapes = [];
    for (let tour = 1; tour <= nombre; tour++) {
        flow.etapes.forEach((etape, index) => {
            if (tour > 1 && index === 0 && etape.respiration === "Starting position") return;
            etapes.push({ ...etape, tour });
        });
    }
    return { ...flow, etapes, tours: nombre };
}

// --- Plusieurs flows à la suite, en une seule séance (version 21) ---
// Pour les séances de 30 minutes, 1 heure ou plus (profil de pratique, programmes) :
// « blocs » = [{ flow, tours }]. On garde la position de départ seulement au début,
// et Savasana seulement à la fin. L'identifiant dit ce qu'il y a dedans
// (« seance:morning-wake-upx1+evening-unwindx1 »), pour la page Practice.
function idSeanceComposee(blocs) {
    return "seance:" + blocs.map((bloc) => (bloc.flow.id || bloc.flow) + "x" + (bloc.tours || 1)).join("+");
}

// Lit l'identifiant ci-dessus. Renvoie [{ flow (id), tours }] ou null.
function blocsDeSeanceComposee(id) {
    const texte = String(id || "");
    if (!texte.startsWith("seance:")) return null;
    const blocs = texte.slice(7).split("+").map((morceau) => {
        const trouve = morceau.match(/^(.+)x(\d+)$/);
        return trouve ? { flow: trouve[1], tours: Math.max(1, Math.min(10, Number(trouve[2]))) } : null;
    });
    return blocs.length > 0 && blocs.every(Boolean) ? blocs : null;
}

// 27 décembre 2026 (Kevin : « arrondis les séances vers le haut, sans rien retirer ») :
// une séance composée (plusieurs flows, ou un flow en plusieurs tours) finit par un Savasana
// un peu plus long, pour durer un nombre rond de minutes (multiple de 5), au rythme « Auto ».
function arrondirAvecSavasana(flow) {
    const derniere = flow && flow.etapes[flow.etapes.length - 1];
    if (!derniere || derniere.posture !== "savasana") return flow;
    const total = flow.etapes.reduce((t, etape) => t + dureeEtapeFlow(flow, etape, RYTHME_AUTO), 0);
    const ecart = Math.ceil(total / 300 - 0.0001) * 300 - total;
    if (ecart < 15) return flow; // déjà rond (à 15 s près)
    const parRespiration = dureeEtapeFlow(flow, { ...derniere, respirations: derniere.respirations + 1 }, RYTHME_AUTO) -
        dureeEtapeFlow(flow, derniere, RYTHME_AUTO);
    if (!(parRespiration > 0)) return flow;
    const etapes = flow.etapes.slice(0, -1);
    etapes.push({ ...derniere, respirations: derniere.respirations + Math.ceil(ecart / parRespiration) });
    return { ...flow, etapes };
}

function combinerFlows(blocs) {
    const valides = blocs.filter((bloc) => bloc && bloc.flow && Array.isArray(bloc.flow.etapes));
    if (valides.length === 0) return null;
    if (valides.length === 1) {
        const tours = valides[0].tours || 1;
        const repete = repeterFlow(valides[0].flow, tours);
        return tours > 1 ? arrondirAvecSavasana(repete) : repete;
    }
    const etapes = [];
    valides.forEach((bloc, numero) => {
        let liste = repeterFlow(bloc.flow, bloc.tours || 1).etapes.map((etape) => ({ ...etape, tour: undefined }));
        if (numero > 0 && liste[0] && (liste[0].posture === "samasthiti" || liste[0].respiration === "Starting position")) liste = liste.slice(1);
        if (numero < valides.length - 1) {
            while (liste.length > 0 && liste[liste.length - 1].posture === "savasana") liste = liste.slice(0, -1);
        }
        etapes.push(...liste);
    });
    // Le style : celui du bloc le plus long.
    const plusLong = valides.reduce((a, b) => (respirationsFlow(b.flow) * (b.tours || 1) > respirationsFlow(a.flow) * (a.tours || 1) ? b : a));
    return arrondirAvecSavasana({
        id: idSeanceComposee(valides),
        titre: valides.map((bloc) => bloc.flow.titre + ((bloc.tours || 1) > 1 ? " × " + bloc.tours : "")).join(" + "),
        description: "A longer session made of " + valides.length + " flows in a row.",
        style: styleFlow(plusLong.flow),
        complete: true,
        etapes,
        blocs: valides.map((bloc) => ({ flow: bloc.flow.id, tours: bloc.tours || 1 })),
    });
}

// Combien de secondes reste-t-il, de l'étape « index » (déjà entamée) jusqu'à la fin ?
// « restantEtape » : les secondes qui restent dans l'étape en cours.
// « duree(etape) » : les secondes de chaque étape.
function tempsRestantFlow(etapes, index, restantEtape, duree = (etape) => (etape.respirations || 1) * DUREE_RESPIRATION) {
    let total = Math.max(0, restantEtape);
    for (let i = index + 1; i < etapes.length; i++) {
        total += duree(etapes[i]);
    }
    return total;
}

// 125 secondes → « 2:05 » (minutes et secondes, comme un chronomètre).
function formaterChrono(secondes) {
    const total = Math.max(0, Math.ceil(secondes));
    return Math.floor(total / 60) + ":" + String(total % 60).padStart(2, "0");
}

// Le résumé d'un flow pour sa carte : le niveau (celui de la posture la plus difficile)
// et les 2 parties du corps les plus travaillées (en respirations).
// Les groupes de flows, dans l'ordre de la page Flows (aussi la fenêtre de choix de Practice).
// Version 34 (demande de Kevin) : ses propres flows d'abord, puis les flows conseillés,
// puis les flows traditionnels (salutations au soleil et séquences d'Ashtanga).
// « conseilles » (facultatif) : { flows, personnalise }, les flows conseillés déjà classés
// pour le profil (classerFlowsConseilles, accueil-regles.js).
// « id » sert aux filtres de la page Flows.
function groupesDeFlows(flows, conseilles = null) {
    const traditionnels = FLOWS_TRADITIONNELS.map((id) => flows.find((f) => f.id === id)).filter(Boolean);
    const groupes = [
        { id: "perso", titre: "Your flows", texte: "The flows you created.", flows: flows.filter((f) => f.personnel) },
        {
            id: "conseilles", titre: "Recommended flows",
            texte: conseilles && conseilles.personnalise
                ? "The best matches for your practice profile come first."
                : "Guided sessions, from warm-up to rest.",
            flows: conseilles ? conseilles.flows : flowsConseillables(flows),
        },
        {
            id: "yin", titre: "Yin flows",
            texte: "Long, quiet holds on the floor, 2 to 5 minutes each, muscles soft. Cushions and blankets welcome.",
            flows: flows.filter((f) => !f.personnel && f.style === "yin"),
        },
        {
            id: "tradition", titre: "Traditional flows",
            texte: "Sun salutations and the classic Ashtanga sequences. Tip: in Practice, choose 3 rounds of a salutation.",
            flows: traditionnels,
        },
    ].filter((groupe) => groupe.flows.length > 0);
    // V42 : quelqu'un qui préfère le Yin (profil de pratique) voit les flows Yin juste après les siens.
    if (conseilles && conseilles.style === "yin") {
        const yin = groupes.find((groupe) => groupe.id === "yin");
        if (yin) {
            groupes.splice(groupes.indexOf(yin), 1); // on le retire de sa place…
            groupes.splice(groupes[0].id === "perso" ? 1 : 0, 0, yin); // …et on le remet après « Your flows »
        }
    }
    return groupes;
}

// Les flows de YogaVela qui ne sont pas traditionnels (ni Yin, V42 : ils ont leur groupe) :
// les séances complètes d'abord.
function flowsConseillables(flows) {
    const conseillables = flows.filter((f) => !f.personnel && !FLOWS_TRADITIONNELS.includes(f.id) && f.style !== "yin");
    return [...conseillables.filter((f) => f.complete), ...conseillables.filter((f) => !f.complete)];
}

// Version 34 : ajoute toute une salutation à un flow en création, et renvoie la nouvelle
// liste (l'ancienne ne change pas). Elle se place à la fin, mais avant Savasana s'il
// termine le flow ; et si on est déjà debout (Samasthiti), on ne répète pas la position
// de départ : deux salutations s'enchaînent donc naturellement.
function ajouterSalutation(etapes, salutation) {
    const finSavasana = etapes.length > 0 && etapes[etapes.length - 1].posture === "savasana";
    const place = finSavasana ? etapes.length - 1 : etapes.length;
    const avant = etapes.slice(0, place);
    let nouvelles = salutation.map((etape) => ({ ...etape }));
    if (avant.length > 0 && avant[avant.length - 1].posture === "samasthiti" && nouvelles[0].posture === "samasthiti") {
        nouvelles = nouvelles.slice(1);
    }
    return [...avant, ...nouvelles, ...etapes.slice(place)];
}

// Les postures à montrer en aperçu d'un flow : sans répéter deux fois de suite la même
// (les deux côtés d'une posture), au plus « nombre » ; « reste » = combien on n'en montre pas.
function apercuPosturesFlow(flow, nombre = 8) {
    const ids = [];
    for (const etape of flow.etapes) {
        if (ids[ids.length - 1] !== etape.posture && trouverPosture(etape.posture)) ids.push(etape.posture);
    }
    return { ids: ids.slice(0, nombre), reste: Math.max(0, ids.length - nombre) };
}

function resumeFlow(flow) {
    let niveau = 0;
    const parZone = {};
    for (const etape of flow.etapes) {
        const posture = trouverPosture(etape.posture);
        if (!posture) continue;
        niveau = Math.max(niveau, NIVEAUX.indexOf(posture.niveau));
        for (const zone of posture.zones || []) {
            parZone[zone] = (parZone[zone] || 0) + (etape.respirations || 1);
        }
    }
    const zones = Object.entries(parZone).sort((a, b) => b[1] - a[1]).slice(0, 2).map(([zone]) => zone);
    return { niveau: NIVEAUX[niveau], zones };
}

// Un petit flow pour pratiquer UNE posture (bouton « ▶ Practice this pose » de la fiche) :
// une tenue plus longue que d'habitude, des deux côtés si la posture en a deux.
function flowPourPosture(posture) {
    // Une posture à risque ou experte n'est jamais tenue plus longtemps que d'habitude.
    const respirations = jamaisProposee(posture) ? posture.tenue
        : posture.dynamique ? posture.tenue * 2 : Math.max(8, posture.tenue * 2);
    const etape = etapeTenue(posture, respirations);
    const etapes = posture.deuxCotes
        ? [{ ...etape, note: "Right side" }, { ...etape, note: "Left side" }]
        : [etape];
    return { id: "pose-" + posture.id, titre: posture.nom, description: "Practise one pose", etapes };
}

// --- Les durées ---

// Une étape « tenue » : la posture et son nombre de respirations.
function etapeTenue(posture, respirations) {
    let texte;
    if (posture.dynamique) {
        texte = "Repeat " + respirations + " times";       // une posture en mouvement
    } else if (respirations === 1) {
        texte = "1 breath";
    } else {
        texte = (posture.id === "savasana" ? "Rest" : "Hold") + " for " + respirations + " breaths";
    }
    return { posture: posture.id, respiration: texte, respirations: respirations };
}

// Les étapes ajoutées quand on choisit une posture (version 37) : avec sa tenue conseillée,
// et les deux côtés d'un coup pour une posture asymétrique.
function etapesAAjouter(posture) {
    const etape = etapeTenue(posture, posture.tenue);
    return posture.deuxCotes ? [{ ...etape, note: "Right side" }, { ...etape, note: "Left side" }] : [etape];
}

// Combien de respirations tenir une posture selon le niveau.
// On part de la tenue conseillée de la posture (donnees.js), puis on la
// raccourcit pour les débutants et on l'allonge pour les avancés.
// Dans un flow généré, une posture n'est jamais tenue moins de 3 respirations.
const FACTEUR_NIVEAU = { Beginner: 0.6, Intermediate: 1, Advanced: 1.4 };

function tenuePourNiveau(posture, niveau) {
    const base = posture.tenue < 3 ? 5 : posture.tenue;
    return Math.max(3, Math.round(base * FACTEUR_NIVEAU[niveau]));
}

// Une posture convient à un niveau si elle n'est pas plus difficile que lui.
function convientAuNiveau(posture, niveau) {
    return NIVEAUX.indexOf(posture.niveau) <= NIVEAUX.indexOf(niveau);
}

// --- Le générateur de flows ---
// (Son onglet « Generate » a été retiré le 7 décembre 2026 au profit de l'IA ;
// la fonction reste, testée, pour un futur flow « hors-ligne » ou pour les invités.)
// Il choisit des postures au hasard parmi celles du type et du niveau demandés,
// puis les range dans un ordre logique : debout, puis assis, puis au sol.
const ORDRE_POSITIONS = { Standing: 0, Seated: 1, Floor: 2 };

function genererEtapes(focus, nombre, niveau = "Intermediate") {
    const candidates = POSTURES.filter((posture) =>
        posture.id !== "samasthiti" &&
        posture.id !== "savasana" &&
        (focus === "Any" || posture.types.includes(focus)) &&
        !jamaisProposee(posture) && // à risque (V29) ou experte (V31) : jamais proposée toute seule
        convientAuNiveau(posture, niveau));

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
        ...choisies.map((posture) => etapeTenue(posture, tenuePourNiveau(posture, niveau))),
        etapeTenue(trouverPosture("savasana"), niveau === "Advanced" ? 15 : 10),
    ];
}

// --- Les flows repliés (page Flows) ---
// On retient la liste des flows repliés, pour les retrouver comme on les a laissés.
// Version 23 (revue mobile) : on retient aussi les flows dépliés à la main, car sur
// téléphone les flows sont repliés par défaut (parDefaut), pour voir plus de flows à l'écran.
const CLE_FLOWS_REPLIES = "iaYoga.flowsReplies";
const CLE_FLOWS_DEPLIES = "iaYoga.flowsDeplies";

function flowEstReplie(id, parDefaut = false) {
    if (lireStockage(CLE_FLOWS_REPLIES, []).includes(id)) return true;
    if (lireStockage(CLE_FLOWS_DEPLIES, []).includes(id)) return false;
    return parDefaut;
}

function changerRepli(id, replie) {
    const replies = lireStockage(CLE_FLOWS_REPLIES, []).filter((autreId) => autreId !== id);
    const deplies = lireStockage(CLE_FLOWS_DEPLIES, []).filter((autreId) => autreId !== id);
    ecrireStockage(CLE_FLOWS_REPLIES, replie ? [...replies, id] : replies);
    ecrireStockage(CLE_FLOWS_DEPLIES, replie ? deplies : [...deplies, id]);
}

// --- Le carrousel des étapes (pages Flows et Practice) ---

// --- Le côté d'une étape (droite / gauche) ---
// Le côté est écrit dans la note de l'étape : « Right side », « right leg forward »…
// coteEtape renvoie "R", "L" ou null (fonction pure, testée).
function coteEtape(etape) {
    const note = String((etape && etape.note) || "");
    if (/\bright\b/i.test(note)) return "R";
    if (/\bleft\b/i.test(note)) return "L";
    return null;
}

// V42 (revue) : dans un flow Yin, le nom Yin de l'étape (« Butterfly ») est le début de sa note,
// avant « · ». Les notes qui ne sont pas des noms (côté, rebond, installation) donnent null.
const NOTES_SANS_NOM_YIN = /^(right side|left side|rebound|arrive and settle|counter pose)$/i;
function nomYinEtape(etape) {
    const debut = String((etape && etape.note) || "").split(" · ")[0].trim();
    return debut && !NOTES_SANS_NOM_YIN.test(debut) ? debut : null;
}

// Pour le bouton du créateur de flow : aucun côté → R → L → aucun côté.
function coteSuivant(cote) {
    return cote === null ? "R" : cote === "R" ? "L" : null;
}

const NOMS_COTES = { R: "Right side", L: "Left side" };

// Le dessin d'une étape : pour le côté gauche, le pantin garde le même sens
// mais change de jambe et de bras (voir posturePourCote, avatar.js).
function dessinerEtape(posture, etape) {
    return dessinerPosture(posturePourCote(posture, coteEtape(etape)));
}

// La petite pastille « R » ou « L » dans le coin d'une carte.
function creerBadgeCote(cote) {
    const badge = document.createElement("span");
    badge.className = "badge-cote";
    badge.textContent = cote;
    badge.title = NOMS_COTES[cote];
    badge.setAttribute("aria-label", NOMS_COTES[cote]);
    return badge;
}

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
    const cote = coteEtape(etape);
    carte.append(numeroEtape, dessinerPlusTard(posturePourCote(posture, cote)), nom, respiration);
    if (cote) carte.append(creerBadgeCote(cote));
    return carte;
}

// Une bande qui défile horizontalement, avec des flèches ‹ › de chaque côté.
// « elements » : les cartes à mettre dans la bande.
// La bande elle-même est accessible avec cadre.querySelector(".carrousel").
function creerCadreDefilant(elements) {
    const carrousel = document.createElement("div");
    carrousel.className = "carrousel";
    carrousel.append(...elements);

    const precedent = document.createElement("button");
    precedent.type = "button";
    precedent.className = "fleche gauche";
    precedent.textContent = "‹";
    precedent.setAttribute("aria-label", "Scroll left");
    precedent.addEventListener("click", () => carrousel.scrollBy({ left: -carrousel.clientWidth * 0.8, behavior: "smooth" }));

    const suivant = document.createElement("button");
    suivant.type = "button";
    suivant.className = "fleche droite";
    suivant.textContent = "›";
    suivant.setAttribute("aria-label", "Scroll right");
    suivant.addEventListener("click", () => carrousel.scrollBy({ left: carrousel.clientWidth * 0.8, behavior: "smooth" }));

    const cadre = document.createElement("div");
    cadre.className = "cadre-carrousel";
    cadre.append(precedent, carrousel, suivant);
    return cadre;
}

// --- Glisser-déposer (fonctions pures, testées) ---
// Renvoie une NOUVELLE liste où l'élément n° « de » a été déplacé à la place « vers ».
// « vers » est compté dans la liste sans l'élément déplacé (0 = tout au début).
function deplacerElement(liste, de, vers) {
    const copie = liste.slice();
    if (de < 0 || de >= copie.length) return copie;
    const [element] = copie.splice(de, 1);
    copie.splice(Math.max(0, Math.min(copie.length, vers)), 0, element);
    return copie;
}

// Où lâcher la carte n° « de » ? « milieux » = le centre (en x) de chaque carte,
// « x » = la position du doigt ou de la souris. On compte les AUTRES cartes
// dont le centre est à gauche du doigt : c'est la nouvelle place.
function placeDeDepot(milieux, x, de) {
    return milieux.filter((milieu, index) => index !== de && milieu < x).length;
}

// Pendant un glissement, de combien de places chaque carte doit s'écarter ?
// « nombre » cartes, « de » = la carte glissée (-1 si elle vient de la liste
// des postures), « vers » = la place visée. Renvoie, pour chaque carte, -1
// (une place à gauche), 0 ou +1 (à droite) ; null pour la carte glissée.
function decalagesPourDepot(nombre, de, vers) {
    const decalages = [];
    for (let index = 0; index < nombre; index++) {
        if (index === de) {
            decalages.push(null);
            continue;
        }
        const sansElle = de >= 0 && index > de ? index - 1 : index; // sa place sans la carte glissée
        const arrivee = vers === null || sansElle < vers ? sansElle : sansElle + 1;
        decalages.push(arrivee - index);
    }
    return decalages;
}

// Le carrousel des étapes d'un flow (pages Flows et Practice).
function creerCarrousel(etapes) {
    return creerCadreDefilant(etapes.map((etape, index) => creerCarteEtape(etape, index + 1)));
}

// Pendant une séance : l'étape « numero » est-elle passée, en cours ou à venir ?
function etatEtape(numero, numeroEnCours) {
    if (numero < numeroEnCours) return "passee";
    if (numero === numeroEnCours) return "en-cours";
    return "a-venir";
}

// --- Le brouillon du flow en cours de création ---
// sessionStorage ressemble à localStorage, mais s'efface à la fermeture de l'onglet :
// parfait pour garder le brouillon quand on passe par la bibliothèque.
const CLE_BROUILLON = "iaYoga.brouillon";

function lireBrouillon() {
    try {
        return JSON.parse(sessionStorage.getItem(CLE_BROUILLON)) || null;
    } catch (erreur) {
        return null;
    }
}

function enregistrerBrouillon(brouillon) {
    try {
        sessionStorage.setItem(CLE_BROUILLON, JSON.stringify(brouillon));
    } catch (erreur) {
        // Navigation privée : tant pis, le brouillon ne sera pas gardé.
    }
}

function effacerBrouillon() {
    try {
        sessionStorage.removeItem(CLE_BROUILLON);
    } catch (erreur) {
        // rien à faire
    }
}

// Ajoute une posture au brouillon (utilisé par la bibliothèque).
function ajouterAuBrouillon(posture) {
    const brouillon = lireBrouillon() || { nom: "", etapes: [] };
    brouillon.etapes.push(...etapesAAjouter(posture));
    enregistrerBrouillon(brouillon);
    return brouillon;
}


// --- Reprendre une séance commencée (version 23, revue mobile) ---
// Practice garde où on en est (flow, tours, étape) ; Today propose « ▶ Continue » pendant 12 h.
const CLE_SEANCE_EN_COURS = "iaYoga.seanceEnCours";
const DUREE_REPRISE_MS = 12 * 60 * 60 * 1000;

function seanceAReprendre(sauvegarde, maintenant = new Date()) {
    if (!sauvegarde || typeof sauvegarde.flow !== "string" || !sauvegarde.flow) return null;
    const index = Number(sauvegarde.index);
    const total = Number(sauvegarde.total);
    if (!Number.isInteger(index) || !Number.isInteger(total) || index < 1 || index >= total) return null;
    const age = maintenant.getTime() - new Date(sauvegarde.date).getTime();
    if (!(age >= 0 && age <= DUREE_REPRISE_MS)) return null;
    return sauvegarde;
}

// « seance.html?flow=morning-wake-up&tours=1&etape=6 » (étape comptée à partir de 1)
// Version 30 : une posture seule (« pose-vrksasana ») a sa propre adresse, et un jour de
// programme garde son programme (sinon, il n'était pas noté comme fait à la fin).
function adresseReprise(sauvegarde) {
    const posture = sauvegarde.flow.startsWith("pose-") ? sauvegarde.flow.slice(5) : null;
    return "seance.html?" + (posture ? "posture=" + encodeURIComponent(posture) : "flow=" + encodeURIComponent(sauvegarde.flow)) +
        "&tours=" + (Number(sauvegarde.tours) || 1) + "&etape=" + (Number(sauvegarde.index) + 1) +
        (sauvegarde.programme ? "&programme=" + encodeURIComponent(sauvegarde.programme) + "&jour=" + Number(sauvegarde.jour) : "");
}

// La petite bande de postures d'un flow (fenêtre « Choose a flow » de Practice, Today) :
// les premières postures en petit, puis « +12 » (version 23).
function creerBandeApercu(flow, nombre = 8) {
    const bande = document.createElement("span");
    bande.className = "bande-choix-flow";
    bande.setAttribute("aria-hidden", "true");
    const apercu = apercuPosturesFlow(flow, nombre);
    for (const id of apercu.ids) {
        const mini = document.createElement("span");
        mini.className = "mini-choix-flow";
        mini.append(dessinerPosture(trouverPosture(id)));
        bande.append(mini);
    }
    if (apercu.reste > 0) {
        const plus = document.createElement("span");
        plus.className = "plus-choix-flow";
        plus.textContent = "+" + apercu.reste;
        bande.append(plus);
    }
    return bande;
}

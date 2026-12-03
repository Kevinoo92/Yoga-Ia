// Tout ce qui concerne les flows : ceux fournis avec l'appli (FLOWS_DE_BASE,
// dans donnees.js) et ceux que tu crées.
// Tes flows sont enregistrés en ligne si tu es connecté (table « flows » de
// Supabase), sinon dans ce navigateur (localStorage).
//
// Ces fonctions renvoient des « promesses » (async) : la réponse d'internet
// prend un petit moment, on l'attend avec « await ».

// Réglage : la durée d'une respiration, en secondes.
const DUREE_RESPIRATION = 2.5;

// Le nom sous lequel les flows d'un invité sont rangés dans le navigateur.
const CLE_MES_FLOWS = "iaYoga.mesFlows";

// Une ligne de la table « flows » ↔ un flow dans l'appli.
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
    return [...FLOWS_DE_BASE, ...await lireMesFlows()];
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
            if (!estErreurReseau(erreur, navigator.onLine)) throw new Error(traduireErreur(erreur));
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
            if (estErreurReseau(erreur, navigator.onLine)) throw new Error("You're offline: you can delete this flow when you're back online.");
            throw new Error(traduireErreur(erreur));
        }
        ecrireStockage(cleCopie("flows", profil), lireStockage(cleCopie("flows", profil), []).filter((f) => f.id !== id));
        return;
    }
    ecrireStockage(cleUtilisateur(CLE_MES_FLOWS), lireStockage(cleUtilisateur(CLE_MES_FLOWS), []).filter((flow) => flow.id !== id));
}

// Durée d'un flow en secondes.
function dureeFlow(flow) {
    let total = 0;
    for (const etape of flow.etapes) {
        total += (etape.respirations || 1) * DUREE_RESPIRATION;
    }
    return total;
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
// Il choisit des postures au hasard parmi celles du type et du niveau demandés,
// puis les range dans un ordre logique : debout, puis assis, puis au sol.
const ORDRE_POSITIONS = { Standing: 0, Seated: 1, Floor: 2 };

function genererEtapes(focus, nombre, niveau = "Intermediate") {
    const candidates = POSTURES.filter((posture) =>
        posture.id !== "samasthiti" &&
        posture.id !== "savasana" &&
        (focus === "Any" || posture.types.includes(focus)) &&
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
    carte.append(numeroEtape, dessinerPosture(posture), nom, respiration);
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
    brouillon.etapes.push(etapeTenue(posture, posture.tenue));
    enregistrerBrouillon(brouillon);
    return brouillon;
}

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

// Le rythme gardé dans ce navigateur, ou 2,5 s s'il n'y en a pas (ou s'il est inconnu).
function rythmeValide(valeur) {
    const secondes = Number(valeur);
    return RYTHMES_RESPIRATION.some((r) => r.secondes === secondes) ? secondes : 2.5;
}
function lireRythme() {
    try {
        return rythmeValide(localStorage.getItem(CLE_RYTHME));
    } catch (erreur) {
        return 2.5; // navigateur sans stockage : le rythme d'origine
    }
}

let DUREE_RESPIRATION = lireRythme();

// Le cercle de respiration (style.css) suit la même durée, grâce à une variable CSS.
function appliquerRythmeCSS() {
    if (typeof document !== "undefined") {
        document.documentElement.style.setProperty("--duree-respiration", DUREE_RESPIRATION + "s");
    }
}
appliquerRythmeCSS();

// Change le rythme et le garde pour la prochaine fois.
function changerRythme(secondes) {
    DUREE_RESPIRATION = rythmeValide(secondes);
    try {
        localStorage.setItem(CLE_RYTHME, String(DUREE_RESPIRATION));
    } catch (erreur) {
        // pas de stockage : le réglage vaut seulement pour cette page
    }
    appliquerRythmeCSS();
    return DUREE_RESPIRATION;
}

// Utilise un rythme pour cette page seulement, sans le garder (par exemple le
// rythme conseillé d'un flow). Le réglage gardé dans le navigateur ne change pas.
function utiliserRythme(secondes) {
    DUREE_RESPIRATION = rythmeValide(secondes);
    appliquerRythmeCSS();
    return DUREE_RESPIRATION;
}

// Le nombre de respirations d'un flow (ne dépend pas du rythme choisi).
function respirationsFlow(flow) {
    return flow.etapes.reduce((total, etape) => total + (etape.respirations || 1), 0);
}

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
// La durée d'un flow, en secondes. Un flow peut avoir son propre rythme conseillé
// (« rythmeConseille » : la Série 1 d'Ashtanga se pratique avec une respiration
// longue de 8 s) ; sinon, c'est le rythme choisi dans Practice.
function dureeFlow(flow, rythme = flow.rythmeConseille || DUREE_RESPIRATION) {
    let total = 0;
    for (const etape of flow.etapes) {
        total += (etape.respirations || 1) * rythme;
    }
    return total;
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

// Combien de secondes reste-t-il, de l'étape « index » (déjà entamée) jusqu'à la fin ?
// « restantEtape » : les secondes qui restent dans l'étape en cours.
function tempsRestantFlow(etapes, index, restantEtape) {
    let total = Math.max(0, restantEtape);
    for (let i = index + 1; i < etapes.length; i++) {
        total += (etapes[i].respirations || 1) * DUREE_RESPIRATION;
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
    const respirations = posture.dynamique ? posture.tenue * 2 : Math.max(8, posture.tenue * 2);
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

// --- Le côté d'une étape (droite / gauche) ---
// Le côté est écrit dans la note de l'étape : « Right side », « right leg forward »…
// coteEtape renvoie "R", "L" ou null (fonction pure, testée).
function coteEtape(etape) {
    const note = String((etape && etape.note) || "");
    if (/\bright\b/i.test(note)) return "R";
    if (/\bleft\b/i.test(note)) return "L";
    return null;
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
    carte.append(numeroEtape, dessinerEtape(posture, etape), nom, respiration);
    const cote = coteEtape(etape);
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
    brouillon.etapes.push(etapeTenue(posture, posture.tenue));
    enregistrerBrouillon(brouillon);
    return brouillon;
}

// La page Flows : une vitrine avec un flow par ligne, et la création de flows.

// Sur téléphone, les flows sont repliés par défaut (version 23, revue mobile).
const REPLI_PAR_DEFAUT = window.matchMedia("(max-width: 700px)").matches;

const vitrine = document.getElementById("vitrine");

// --- La vitrine ---

function formaterDuree(secondes) {
    const minutes = Math.round(secondes / 60);
    return minutes < 1 ? "< 1 min" : minutes + " min";
}

function creerLigneFlow(flow) {
    const ligne = document.createElement("section");
    ligne.className = "ligne-flow";
    ligne.dataset.flow = flow.id;

    // En-tête : titre, infos et boutons
    const entete = document.createElement("div");
    entete.className = "entete-flow";

    // Le bouton ▾ replie le flow : on ne garde que son titre, pour en voir plus à l'écran.
    const replier = document.createElement("button");
    replier.className = "bouton-replier";
    replier.textContent = "▾";
    function afficherEtatReplie() {
        const replie = flowEstReplie(flow.id, REPLI_PAR_DEFAUT);
        ligne.classList.toggle("repliee", replie);
        replier.setAttribute("aria-expanded", !replie);
        replier.setAttribute("aria-label", (replie ? "Show " : "Hide ") + "the poses of " + flow.titre);
        replier.title = replie ? "Show poses" : "Hide poses";
    }
    replier.addEventListener("click", () => {
        changerRepli(flow.id, !flowEstReplie(flow.id, REPLI_PAR_DEFAUT));
        afficherEtatReplie();
    });
    afficherEtatReplie();

    const textes = document.createElement("div");
    textes.className = "textes-flow";
    // Le titre est un lien qui lance le flow.
    const titre = document.createElement("h2");
    const lienTitre = document.createElement("a");
    lienTitre.className = "titre-flow";
    lienTitre.href = "seance.html?flow=" + encodeURIComponent(flow.id);
    lienTitre.textContent = flow.titre;
    lienTitre.title = "Start this flow";
    titre.append(lienTitre);
    // Les étiquettes : le niveau (en pêche), la durée, puis les parties du corps les plus travaillées.
    const resume = resumeFlow(flow);
    const etiquettes = document.createElement("div");
    etiquettes.className = "etiquettes etiquettes-flow";
    const niveau = document.createElement("span");
    niveau.className = "badge niveau";
    niveau.textContent = resume.niveau;
    const duree = document.createElement("span");
    duree.className = "badge clair";
    duree.textContent = "⏱\uFE0E " + formaterDuree(dureePratique(flow)) + " · " + flow.etapes.length + (flow.etapes.length === 1 ? " step" : " steps");
    // Le style (version 21) : Vinyasa (enchaîné) ou Hatha (tenues longues).
    const style = STYLES_FLOW[styleFlow(flow)];
    const badgeStyle = document.createElement("span");
    badgeStyle.className = "badge badge-style badge-" + styleFlow(flow);
    badgeStyle.textContent = style.icone + " " + style.nom;
    badgeStyle.title = style.texte;
    etiquettes.append(niveau, badgeStyle, duree, ...resume.zones.map((zone) => {
        const badge = document.createElement("span");
        badge.className = "badge clair";
        badge.textContent = zone.charAt(0).toUpperCase() + zone.slice(1);
        return badge;
    }));
    if (flowsPourToi.includes(flow.id)) {
        const pourToi = document.createElement("span");
        pourToi.className = "badge badge-pour-toi";
        pourToi.textContent = "★ For you";
        pourToi.title = "A good match for your practice profile";
        etiquettes.prepend(pourToi);
    }
    textes.append(titre, etiquettes);

    // La description, sur toute la largeur sous l'en-tête.
    const infos = document.createElement("p");
    infos.className = "compteur description-flow";
    infos.textContent = (flow.description || "") +
        (flow.enAttente ? " · Saved on this device, will sync when you're back online" : "");
    infos.hidden = infos.textContent === "";

    const boutons = document.createElement("div");
    boutons.className = "boutons-flow";

    // Le bouton Play ouvre la page Practice avec ce flow, grâce à l'adresse
    // « seance.html?flow=... » (le « ? » ajoute une information à l'adresse).
    const jouer = document.createElement("a");
    jouer.className = "bouton-principal";
    jouer.href = "seance.html?flow=" + encodeURIComponent(flow.id);
    jouer.textContent = "▶\uFE0E Play";
    jouer.setAttribute("aria-label", "Play " + flow.titre);
    boutons.append(jouer);

    if (flow.personnel) {
        // Version 30 : changer un flow déjà enregistré.
        const modifier = document.createElement("button");
        modifier.className = "lien-bouton bouton-modifier-flow";
        modifier.textContent = "Edit";
        modifier.setAttribute("aria-label", "Edit " + flow.titre);
        modifier.addEventListener("click", () => ouvrirAvecFlow(flow, flow.id));
        boutons.append(modifier);

        const supprimer = document.createElement("button");
        supprimer.className = "lien-bouton bouton-supprimer-flow";
        supprimer.textContent = "Delete";
        supprimer.setAttribute("aria-label", "Delete " + flow.titre);
        supprimer.addEventListener("click", async () => {
            const sur = await demanderConfirmation({
                titre: "Delete this flow?",
                texte: "“" + flow.titre + "” will be deleted for good. Your past sessions stay in Progress.",
                oui: "Delete", non: "Keep it",
            });
            if (!sur) return;
            supprimer.disabled = true;
            try {
                await supprimerFlow(flow.id);
                await afficherVitrine();
            } catch (erreur) {
                supprimer.disabled = false;
                afficherErreurVitrine(erreur, "Your flow couldn't be deleted. ");
            }
        });
        boutons.append(supprimer);
    }
    entete.append(replier, textes, boutons);

    // Un clic ailleurs sur la bannière déplie ou replie les postures.
    // Les liens et les boutons gardent leur propre action. Au clavier,
    // on utilise le bouton ▾ (qui a aria-expanded).
    entete.classList.add("entete-cliquable");
    entete.addEventListener("click", (evenement) => {
        if (evenement.target.closest("a, button")) return;
        replier.click();
    });

    // Le carrousel : les étapes défilent horizontalement (creerCarrousel est dans flows.js).
    // Un clic sur une posture ouvre sa fiche détaillée.
    const cadre = creerCarrousel(flow.etapes);
    cadre.querySelectorAll(".carte-etape").forEach((carte, index) => {
        carte.classList.add("carte-cliquable");
        carte.tabIndex = 0;
        carte.setAttribute("role", "button");
        const ouvrir = () => ouvrirFiche(flow.etapes[index].posture);
        carte.addEventListener("click", ouvrir);
        carte.addEventListener("keydown", (evenement) => {
            if (evenement.key === "Enter" || evenement.key === " ") {
                evenement.preventDefault();
                ouvrir();
            }
        });
    });

    ligne.append(entete, infos, cadre);

    // Version 30 : partir d'un flow de YogaVela pour faire le sien (on travaille sur une copie).
    if (!flow.personnel) {
        const copier = document.createElement("button");
        copier.type = "button";
        copier.className = "lien-bouton bouton-copier-flow";
        copier.textContent = "✎ Make my own version";
        copier.setAttribute("aria-label", "Make my own version of " + flow.titre);
        copier.addEventListener("click", () => ouvrirAvecFlow(flow, null));
        ligne.append(copier);
    }
    return ligne;
}

// Les flows affichés (ceux de base + les tiens), gardés pour les boutons « Collapse all ».
let flowsAffiches = FLOWS_DE_BASE;
// Les ids des flows qui vont le mieux avec le profil : ils portent « ★ For you » (version 34).
let flowsPourToi = [];

// tousLesFlows() est « async » : si tu es connecté, tes flows arrivent d'internet.
async function afficherVitrine() {
    try {
        flowsAffiches = await tousLesFlows();
        document.getElementById("erreur-vitrine")?.remove(); // tout va bien : l'ancien message s'en va
    } catch (erreur) {
        flowsAffiches = FLOWS_DE_BASE;
        afficherErreurVitrine(erreur);
    }
    // Les groupes : tes flows, les flows conseillés (classés pour ton profil), puis les traditionnels.
    const conseilles = classerFlowsConseilles(flowsConseillables(flowsAffiches), lireQuiz());
    flowsPourToi = conseilles.pourToi;
    const tousLesGroupes = groupesDeFlows(flowsAffiches, conseilles);
    const groupes = tousLesGroupes.filter((groupe) => categorieFlows === "tous" || groupe.id === categorieFlows);
    const vide = categorieFlows === "perso" && groupes.length === 0 ? [creerAucunFlowPerso()] : [];
    vitrine.replaceChildren(creerBandeauStyles(), creerFiltresFlows(tousLesGroupes), ...vide, ...groupes.flatMap((groupe) => {
        const titre = document.createElement("h2");
        titre.className = "titre-groupe-flows";
        titre.textContent = groupe.titre;
        const elements = [titre];
        if (groupe.texte) {
            const texte = document.createElement("p");
            texte.className = "compteur texte-groupe-flows";
            texte.textContent = groupe.texte;
            elements.push(texte);
        }
        return [...elements, ...groupe.flows.map(creerLigneFlow)];
    }));
    afficherBoutonToutReplier();
}

// --- Les catégories de flows (version 34, demande de Kevin) ---
// « All », « Your flows », « Recommended flows »… : un clic ne montre que ce groupe.
// « Your flows » est toujours là, même vide : on sait où retrouver ses flows.
let categorieFlows = "tous";

function creerFiltresFlows(groupes) {
    const zone = document.createElement("div");
    zone.className = "filtres-flows";
    zone.setAttribute("role", "group");
    zone.setAttribute("aria-label", "Show flows");
    const nombre = (id) => groupes.find((groupe) => groupe.id === id)?.flows.length || 0;
    const choix = [
        { id: "tous", titre: "All", nombre: flowsAffiches.length },
        { id: "perso", titre: "Your flows", nombre: nombre("perso") },
        ...groupes.filter((groupe) => groupe.id !== "perso").map((groupe) => ({ ...groupe, nombre: groupe.flows.length })),
    ];
    zone.append(...choix.map((un) => {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "puce" + (un.id === categorieFlows ? " active" : "");
        bouton.dataset.categorie = un.id;
        bouton.setAttribute("aria-pressed", un.id === categorieFlows);
        bouton.textContent = un.titre + " (" + un.nombre + ")";
        bouton.addEventListener("click", async () => {
            categorieFlows = un.id;
            await afficherVitrine();
            // La vitrine est redessinée : on remet le clavier sur le même bouton.
            vitrine.querySelector('[data-categorie="' + un.id + '"]')?.focus({ preventScroll: true });
        });
        return bouton;
    }));
    return zone;
}

// « Your flows » sans aucun flow : une phrase et le bouton pour en créer un.
function creerAucunFlowPerso() {
    const carte = document.createElement("section");
    carte.className = "aucun-flow-perso";
    const texte = document.createElement("p");
    texte.textContent = "You haven't created a flow yet. Pick your own poses, or let the AI help you.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal";
    bouton.textContent = "Create my first flow";
    bouton.addEventListener("click", () => ouvrirCreation(true));
    carte.append(texte, bouton);
    return carte;
}

// Le bandeau « Vinyasa, Hatha ou Yin ? » en haut de la vitrine (version 21, Yin en V42) : les styles,
// expliqués en une phrase, avec leur rythme de respiration en « Auto ».
function creerBandeauStyles() {
    const bandeau = document.createElement("section");
    bandeau.className = "bandeau-styles";
    bandeau.setAttribute("aria-label", "Yoga styles");
    for (const [cle, style] of Object.entries(STYLES_FLOW)) {
        const carte = document.createElement("div");
        carte.className = "carte-style badge-" + cle;
        const titre = document.createElement("strong");
        titre.textContent = style.icone + " " + style.nom;
        const texte = document.createElement("span");
        texte.className = "texte-style";
        texte.textContent = style.texte;
        const rythme = document.createElement("span");
        rythme.className = "rythme-style";
        rythme.textContent = "Breath: " + style.rythme + " s";
        carte.append(titre, texte, rythme);
        bandeau.append(carte);
    }
    return bandeau;
}

// Un message en haut de la page si internet ne répond pas.
function afficherErreurVitrine(erreur, debut = "Your own flows couldn't be loaded. ") {
    let message = document.getElementById("erreur-vitrine");
    if (!message) {
        message = document.createElement("p");
        message.id = "erreur-vitrine";
        message.className = "message-connexion erreur";
        message.setAttribute("role", "alert");
        vitrine.before(message);
    }
    message.textContent = debut + traduireErreur(erreur);
    message.scrollIntoView({ block: "nearest" });
}

// Le bouton « Collapse all / Expand all » en haut de la page.
const boutonToutReplier = document.getElementById("bouton-tout-replier");

function afficherBoutonToutReplier() {
    const tousReplies = flowsAffiches.every((flow) => flowEstReplie(flow.id, REPLI_PAR_DEFAUT));
    boutonToutReplier.textContent = tousReplies ? "Expand all" : "Collapse all";
}

boutonToutReplier.addEventListener("click", () => {
    const tousReplies = flowsAffiches.every((flow) => flowEstReplie(flow.id, REPLI_PAR_DEFAUT));
    for (const flow of flowsAffiches) changerRepli(flow.id, !tousReplies);
    afficherVitrine();
});

afficherVitrine();

// --- La création d'un flow ---

const fenetre = document.getElementById("fenetre-creation");
const champNom = document.getElementById("nom-flow");
const listeCreation = document.getElementById("etapes-creation");
const message = document.getElementById("message-creation");
const choixPostures = document.getElementById("choix-postures");
const rechercheCreation = document.getElementById("recherche-creation");
const resumeCreation = document.getElementById("resume-creation");

// Le flow en cours de création : une liste d'étapes.
let brouillon = [];
// L'identifiant du flow qu'on modifie (version 30), ou null pour un nouveau flow.
let idModifie = null;
// Le brouillon tel qu'il était à l'ouverture : « Cancel » ne demande rien si on n'a rien changé.
let brouillonDepart = "";
// Le niveau du flow, pour la boîte « Flow advice » (choisi dans l'onglet IA).
let niveauBrouillon = "Intermediate";

const listeConseilsFlow = document.getElementById("liste-conseils-flow");

// On ouvre la fenêtre en reprenant le brouillon s'il y en a un
// (par exemple au retour de la bibliothèque).
// « proposerReprise » : avec le bouton « Create a new flow », un ancien brouillon
// n'est pas repris en silence : on demande « Continue » ou « Start fresh ».
function ouvrirCreation(proposerReprise = false) {
    const sauvegarde = lireBrouillon();
    brouillon = sauvegarde ? sauvegarde.etapes : [];
    champNom.value = sauvegarde ? sauvegarde.nom : "";
    idModifie = sauvegarde && sauvegarde.modifie || null;
    message.textContent = "";
    afficherTitreCreation();
    afficherBrouillon();
    // Un brouillon repris contient déjà du travail : il compte comme modifié.
    brouillonDepart = sauvegarde ? "" : etatBrouillon();
    afficherReprise(proposerReprise && sauvegarde && sauvegarde.etapes.length > 0 ? sauvegarde : null);
    fenetre.showModal();
}

// Fenêtre fermée (Échap) sans rien avoir changé : il n'y a pas de brouillon à garder.
fenetre.addEventListener("close", () => {
    if (etatBrouillon() === brouillonDepart) effacerBrouillon();
});

function etatBrouillon() {
    return JSON.stringify([champNom.value, brouillon]);
}

function afficherTitreCreation() {
    document.getElementById("titre-creation").textContent = idModifie ? "Edit flow" : "New flow";
    document.getElementById("bouton-enregistrer").textContent = idModifie ? "Save changes" : "Save flow";
}

// Ouvre la création avec un flow déjà rempli (version 30) : pour le modifier (« id »),
// ou pour en faire sa propre version (id = null).
async function ouvrirAvecFlow(flow, id) {
    const ancien = lireBrouillon();
    // On était déjà en train de modifier ce flow : on reprend là où on en était.
    if (id && ancien && ancien.modifie === id) {
        ouvrirCreation();
        return;
    }
    if (ancien && ancien.etapes.length > 0) {
        const remplacer = await demanderConfirmation({
            titre: "You have an unsaved draft",
            texte: "Opening “" + flow.titre + "” replaces your draft" + (ancien.nom ? " “" + ancien.nom + "”" : "") + ".",
            oui: "Replace it", non: "Keep my draft",
        });
        if (!remplacer) return;
    }
    // Une copie de chaque étape : on ne touche jamais au flow d'origine.
    enregistrerBrouillon({
        nom: id ? flow.titre : ("My " + flow.titre).slice(0, 80),
        etapes: flow.etapes.map((etape) => ({ ...etape })),
        modifie: id,
    });
    ouvrirCreation();
    niveauBrouillon = resumeFlow(flow).niveau;
    afficherConseilsFlow();
    brouillonDepart = etatBrouillon();
}

document.getElementById("bouton-nouveau").addEventListener("click", () => ouvrirCreation(true));

// Le petit bandeau « You have an unsaved draft » en haut de la fenêtre.
function afficherReprise(sauvegarde) {
    let bandeau = document.getElementById("reprise-brouillon");
    if (!sauvegarde) {
        if (bandeau) bandeau.remove();
        return;
    }
    if (!bandeau) {
        bandeau = document.createElement("div");
        bandeau.id = "reprise-brouillon";
        bandeau.className = "bandeau-info reprise-brouillon";
        fenetre.querySelector("h2").after(bandeau);
    }
    const texte = document.createElement("p");
    const nombre = sauvegarde.etapes.length;
    texte.textContent = "You have an unsaved draft" + (sauvegarde.nom ? " “" + sauvegarde.nom + "”" : "") +
        " (" + nombre + (nombre === 1 ? " pose" : " poses") + ").";
    const continuer = document.createElement("button");
    continuer.type = "button";
    continuer.className = "bouton-principal";
    continuer.textContent = "Continue";
    continuer.addEventListener("click", () => afficherReprise(null));
    const recommencer = document.createElement("button");
    recommencer.type = "button";
    recommencer.className = "bouton-secondaire";
    recommencer.textContent = "Start fresh";
    recommencer.addEventListener("click", () => {
        effacerBrouillon();
        brouillon = [];
        champNom.value = "";
        idModifie = null;
        afficherTitreCreation();
        niveauBrouillon = "Intermediate";
        afficherBrouillon();
        afficherReprise(null);
        champNom.focus();
    });
    const boutons = document.createElement("div");
    boutons.className = "boutons-reprise";
    boutons.append(continuer, recommencer);
    bandeau.replaceChildren(texte, boutons);
}

// « Cancel » abandonne le brouillon.
// Version 30 : on demande d'abord, s'il y a du travail à perdre.
document.getElementById("bouton-annuler").addEventListener("click", async () => {
    if (brouillon.length > 0 && etatBrouillon() !== brouillonDepart) {
        const abandonner = await demanderConfirmation({
            titre: idModifie ? "Discard your changes?" : "Discard this draft?",
            texte: idModifie ? "Your flow stays as it was before." : "The poses you picked will be lost.",
            oui: "Discard", non: "Keep editing",
        });
        if (!abandonner) return;
    }
    effacerBrouillon();
    fenetre.close();
});

champNom.addEventListener("input", sauvegarderBrouillon);

function sauvegarderBrouillon() {
    enregistrerBrouillon({ nom: champNom.value, etapes: brouillon, modifie: idModifie });
}

// Avant d'aller dans la bibliothèque, on enregistre le brouillon.
document.getElementById("lien-bibliotheque").addEventListener("click", sauvegarderBrouillon);

// Les onglets « Pick poses » / « ✨ Ask AI »
for (const onglet of document.querySelectorAll(".onglet")) {
    onglet.addEventListener("click", () => {
        for (const autre of document.querySelectorAll(".onglet")) {
            autre.classList.toggle("actif", autre === onglet);
        }
        document.getElementById("panneau-choisir").hidden = onglet.dataset.onglet !== "choisir";
        document.getElementById("panneau-ia").hidden = onglet.dataset.onglet !== "ia";
        if (onglet.dataset.onglet === "ia") preparerPanneauIA();
    });
}

// L'onglet « ✨ Ask AI » (voir ia.js) : réservé aux personnes connectées.
async function preparerPanneauIA() {
    const panneau = document.getElementById("panneau-ia");
    const profil = await utilisateurConnecte();
    const etat = profil ? "connecte" : "invite";
    if (panneau.dataset.etat === etat) return; // déjà prêt : on garde ce qui a été écrit
    panneau.dataset.etat = etat;
    if (profil) construirePanneauIA(panneau, remplirBrouillonAvecIA);
    else construirePanneauIAInvite(panneau);
}

// Le flow proposé par l'IA remplace le brouillon (on peut encore le modifier).
function remplirBrouillonAvecIA(flow, niveau) {
    brouillon = flow.etapes.map((etape) => ({ ...etape }));
    champNom.value = flow.titre;
    niveauBrouillon = niveau;
    message.textContent = "";
    afficherBrouillon();
    listeCreation.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

// Après une connexion ou une déconnexion, l'onglet sera refait.
window.addEventListener("yogavela:compte", () => { document.getElementById("panneau-ia").dataset.etat = ""; });

// Onglet 1 : le carrousel des postures à ajouter
function creerMiniPosture(posture) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "mini-posture";
    bouton.title = "Add " + posture.nom + " (" + posture.nomSanskrit + ")";
    const nom = document.createElement("span");
    nom.className = "nom-mini";
    nom.textContent = posture.nom;
    const niveau = document.createElement("span");
    niveau.className = "niveau-mini";
    niveau.textContent = posture.niveau + textePrudence(posture);
    bouton.append(dessinerPlusTard(posture), nom, niveau);
    // On peut aussi la faire glisser jusqu'à l'endroit voulu dans le flow.
    brancherGlisser(bouton, { type: "liste", posture });
    bouton.addEventListener("click", () => {
        if (Date.now() - finDernierGlisser < 400) return; // c'était un glissement, pas un clic
        // La posture est ajoutée avec sa tenue conseillée, et ses deux côtés s'il y en a (flows.js).
        brouillon.push(...etapesAAjouter(posture));
        afficherBrouillon();
        // On fait défiler le flow en cours jusqu'à la nouvelle étape.
        const bande = listeCreation.querySelector(".carrousel");
        if (bande) bande.scrollTo({ left: bande.scrollWidth, behavior: "smooth" });
    });
    return bouton;
}

// Version 34 (idée de Kevin) : une vignette par salutation au soleil ; un clic ajoute
// toutes ses postures au flow. « Undo » revient en arrière, tant qu'on n'a rien changé d'autre.
const vignettesSalutations = document.getElementById("vignettes-salutations");
const ajoutSalutation = document.getElementById("ajout-salutation");

function creerVignetteSalutation({ flow: id, dessin }) {
    const flow = FLOWS_DE_BASE.find((unFlow) => unFlow.id === id);
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "vignette-salutation";
    bouton.title = flow.description;
    const textes = document.createElement("span");
    textes.className = "textes-vignette";
    const nom = document.createElement("strong");
    nom.textContent = flow.titre;
    const infos = document.createElement("span");
    infos.className = "compteur";
    // Deux morceaux : côte à côte sur ordinateur, l'un sous l'autre sur téléphone.
    const nombre = document.createElement("span");
    nombre.textContent = "+ " + flow.etapes.length + " steps";
    const duree = document.createElement("span");
    duree.textContent = formaterDuree(dureeFlow(flow));
    infos.append(nombre, duree);
    textes.append(nom, infos);
    bouton.append(dessinerPosture(trouverPosture(dessin)), textes);
    bouton.addEventListener("click", () => {
        const avant = brouillon;
        brouillon = ajouterSalutation(brouillon, flow.etapes);
        afficherBrouillon();
        const annuler = document.createElement("button");
        annuler.type = "button";
        annuler.className = "lien-bouton";
        annuler.textContent = "Undo";
        annuler.setAttribute("aria-label", "Undo: remove " + flow.titre);
        annuler.addEventListener("click", () => {
            brouillon = avant;
            afficherBrouillon();
            bouton.focus();
        });
        ajoutSalutation.replaceChildren("✓ " + flow.titre + " added. ", annuler);
        const bande = listeCreation.querySelector(".carrousel");
        if (bande) bande.scrollTo({ left: bande.scrollWidth, behavior: "smooth" });
    });
    return bouton;
}
vignettesSalutations.append(...SALUTATIONS_A_AJOUTER.map(creerVignetteSalutation));

function afficherChoixPostures() {
    // Pendant une recherche, les vignettes laissent la place, sauf si on cherche une salutation.
    const cherche = rechercheCreation.value.trim();
    const chercheSalutation = /\b(sun|salut|surya)/i.test(cherche);
    vignettesSalutations.hidden = cherche !== "" && !chercheSalutation;
    // Version 30 : la même recherche que la page Poses (« hips », « warior »… marchent aussi).
    let postures = rechercherPostures(POSTURES, rechercheCreation.value);
    if (postures.length === 0) {
        const suggestion = suggestionRecherche(rechercheCreation.value, POSTURES);
        if (suggestion) postures = rechercherPostures(POSTURES, suggestion);
    }
    if (postures.length === 0) {
        const vide = document.createElement("p");
        vide.className = "compteur";
        vide.textContent = chercheSalutation ? "Tap a salutation above to add all its poses." : "No pose matches your search.";
        choixPostures.replaceChildren(vide);
        return;
    }
    choixPostures.replaceChildren(creerCadreDefilant(postures.map(creerMiniPosture)));
}
rechercheCreation.addEventListener("input", afficherChoixPostures);
afficherChoixPostures();

// Le flow en cours : chaque étape peut monter, descendre, changer de durée ou être retirée.
function deplacer(index, decalage) {
    const cible = index + decalage;
    if (cible < 0 || cible >= brouillon.length) return;
    [brouillon[index], brouillon[cible]] = [brouillon[cible], brouillon[index]];
    afficherBrouillon();
}

function creerBouton(texte, etiquette, action) {
    const bouton = document.createElement("button");
    bouton.className = "petit-bouton";
    bouton.textContent = texte;
    bouton.setAttribute("aria-label", etiquette);
    bouton.addEventListener("click", action);
    return bouton;
}

// Une petite carte par étape du flow en cours : avatar, nom, respirations,
// et des boutons pour la déplacer ou la retirer.
function creerCarteBrouillon(etape, index) {
    const posture = trouverPosture(etape.posture);
    const carte = document.createElement("div");
    carte.className = "carte-etape carte-brouillon";
    carte.title = posture.nomSanskrit;

    const numero = document.createElement("span");
    numero.className = "numero-etape";
    numero.textContent = index + 1;

    const nom = document.createElement("strong");
    nom.textContent = posture.nom;

    const respirations = document.createElement("input");
    respirations.type = "number";
    respirations.min = 1;
    respirations.max = 30;
    respirations.value = etape.respirations || 1;
    respirations.setAttribute("aria-label", "Breaths for " + posture.nom);
    respirations.addEventListener("change", () => {
        const n = Math.max(1, Math.min(30, Number(respirations.value) || 1));
        respirations.value = n;
        Object.assign(etape, etapeTenue(posture, n));
        brouillonModifie();
    });
    const unite = document.createElement("span");
    unite.className = "compteur";
    unite.textContent = "breaths";
    const ligneRespirations = document.createElement("div");
    ligneRespirations.className = "ligne-respirations";
    ligneRespirations.append(respirations, unite);

    const boutons = document.createElement("div");
    boutons.className = "boutons-brouillon";
    boutons.append(
        creerBouton("‹", "Move " + posture.nom + " earlier", () => deplacer(index, -1)),
        creerBouton("✕", "Remove " + posture.nom, () => {
            brouillon.splice(index, 1);
            afficherBrouillon();
        }),
        creerBouton("›", "Move " + posture.nom + " later", () => deplacer(index, 1)));

    carte.append(numero, dessinerEtape(posture, etape), nom, ligneRespirations, boutons);
    // Les postures à faire des deux côtés : un bouton R / L dans le coin.
    if (posture.deuxCotes) carte.append(creerBoutonCote(etape, posture));
    brancherGlisser(carte, { type: "flow", index });
    return carte;
}

// --- Glisser-déposer ---
// Deux façons de glisser une posture :
// - une posture DU FLOW, pour changer sa place (la carte suit le doigt) ;
// - une posture de la liste « Pick poses », pour l'ajouter à l'endroit voulu
//   (une copie de sa carte, le « fantôme », suit le doigt).
// Pendant le glissement, les postures du flow s'écartent pour faire de la place.
// À la souris : on clique et on déplace. Au doigt : on appuie un instant (appui long),
// puis on glisse ; un glissement rapide fait simplement défiler les postures.
// Les boutons ‹ › restent là (clavier, lecteurs d'écran).
const APPUI_LONG = 300;      // millisecondes avant de pouvoir glisser au doigt
const SEUIL_SOURIS = 6;      // pixels avant de commencer à glisser à la souris
const BORD_DEFILEMENT = 48;  // près d'un bord, la bande (ou la fenêtre) défile toute seule
let glisse = null;           // le glissement en cours (ou null)
let finDernierGlisser = 0;   // pour ne pas compter le « clic » qui suit un glissement

// « source » : { type: "flow", index } ou { type: "liste", posture }
function brancherGlisser(element, source) {
    element.addEventListener("pointerdown", (evenement) => {
        // On ne glisse pas depuis les boutons ‹ ✕ › ou la case des respirations.
        if (evenement.button !== 0 || evenement.target.closest("input, .boutons-brouillon, .bouton-cote")) return;
        glisse = {
            element, source, id: evenement.pointerId, type: evenement.pointerType,
            departX: evenement.clientX, departY: evenement.clientY,
            x: evenement.clientX, y: evenement.clientY,
            actif: false, minuterie: null, vers: null,
        };
        if (evenement.pointerType === "touch") {
            const enAttente = glisse;
            glisse.minuterie = setTimeout(() => commencerGlisser(enAttente), APPUI_LONG);
        }
    });
}

function commencerGlisser(etat) {
    if (glisse !== etat) return;
    etat.actif = true;
    etat.bande = listeCreation.querySelector(".carrousel");
    etat.cartes = etat.bande ? [...etat.bande.querySelectorAll(".carte-brouillon")] : [];
    // Le centre de chaque carte AVANT le glissement (mesuré dans la bande, sans le défilement).
    const defilement = etat.bande ? etat.bande.scrollLeft : 0;
    etat.centres = etat.cartes.map((carte) => {
        const cadre = carte.getBoundingClientRect();
        return cadre.left + cadre.width / 2 + defilement;
    });
    // La largeur d'une place (carte + espace) : de combien les cartes s'écartent.
    etat.pas = etat.centres.length > 1 ? etat.centres[1] - etat.centres[0] :
        (etat.cartes[0] ? etat.cartes[0].offsetWidth + 8 : 120);
    etat.defilementDepart = defilement;
    if (etat.bande) etat.bande.classList.add("en-glissement");
    if (etat.source.type === "flow") etat.element.classList.add("en-deplacement");
    else creerFantome(etat);
    fenetre.classList.add("glissement-en-cours");
    if (navigator.vibrate) navigator.vibrate(10);
    boucleGlisser(etat);
}

// Le fantôme : une copie de la carte de la liste, qui suit le doigt.
function creerFantome(etat) {
    const fantome = etat.element.cloneNode(true);
    fantome.classList.add("fantome-posture");
    fantome.style.width = etat.element.offsetWidth + "px";
    fantome.style.left = "0px";
    fantome.style.top = "0px";
    fantome.setAttribute("aria-hidden", "true");
    fenetre.append(fantome); // dans la fenêtre, pour rester au-dessus d'elle
    // Selon le navigateur, « position: fixed » part de l'écran ou de la fenêtre :
    // on mesure où tombe le point (0, 0) pour placer le fantôme au bon endroit.
    const origine = fantome.getBoundingClientRect();
    etat.fantome = fantome;
    etat.origineFantome = { x: origine.left, y: origine.top };
}

// Tant qu'on glisse près d'un bord, la bande (ou la fenêtre) avance doucement.
function boucleGlisser(etat) {
    if (glisse !== etat || !etat.actif) return;
    if (etat.bande) {
        const cadre = etat.bande.getBoundingClientRect();
        const dessus = etat.y > cadre.top - 40 && etat.y < cadre.bottom + 40;
        if (dessus && etat.x < cadre.left + BORD_DEFILEMENT) etat.bande.scrollLeft -= 6;
        else if (dessus && etat.x > cadre.right - BORD_DEFILEMENT) etat.bande.scrollLeft += 6;
    }
    const cadreFenetre = fenetre.getBoundingClientRect();
    if (etat.y < cadreFenetre.top + BORD_DEFILEMENT) fenetre.scrollTop -= 8;
    else if (etat.y > cadreFenetre.bottom - BORD_DEFILEMENT) fenetre.scrollTop += 8;
    suivreGlisser(etat);
    requestAnimationFrame(() => boucleGlisser(etat));
}

// La carte (ou le fantôme) suit le doigt, et les autres s'écartent.
function suivreGlisser(etat) {
    const defilement = etat.bande ? etat.bande.scrollLeft : 0;
    const de = etat.source.type === "flow" ? etat.source.index : -1;
    if (etat.source.type === "flow") {
        const decalage = etat.x - etat.departX + (defilement - etat.defilementDepart);
        etat.element.style.transform = "translateX(" + decalage + "px)";
        etat.vers = placeDeDepot(etat.centres.map((c) => c - defilement), etat.x, de);
    } else {
        const largeur = etat.fantome.offsetWidth;
        const hauteur = etat.fantome.offsetHeight;
        etat.fantome.style.transform = "translate(" + (etat.x - etat.origineFantome.x - largeur / 2) + "px, " +
            (etat.y - etat.origineFantome.y - hauteur / 2) + "px)";
        // Le fantôme ne compte que s'il est au-dessus du flow en cours.
        const zone = listeCreation.getBoundingClientRect();
        const dessus = etat.y > zone.top - 30 && etat.y < zone.bottom + 30;
        etat.vers = dessus ? placeDeDepot(etat.centres.map((c) => c - defilement), etat.x, de) : null;
        listeCreation.classList.toggle("zone-depot", dessus);
    }
    const decalages = decalagesPourDepot(etat.cartes.length, de, etat.vers);
    etat.cartes.forEach((carte, index) => {
        if (decalages[index] === null) return;
        carte.style.transform = decalages[index] === 0 ? "" : "translateX(" + decalages[index] * etat.pas + "px)";
    });
}

function finirGlisser(lacher) {
    const etat = glisse;
    glisse = null;
    if (!etat) return;
    clearTimeout(etat.minuterie);
    if (!etat.actif) return;
    finDernierGlisser = Date.now();
    fenetre.classList.remove("glissement-en-cours");
    listeCreation.classList.remove("zone-depot");
    // Où était la carte au moment du lâcher : la nouvelle carte partira de là.
    const depart = (etat.fantome || etat.element).getBoundingClientRect();
    if (etat.fantome) etat.fantome.remove();

    let nouvellePlace = null;
    if (lacher && etat.vers !== null) {
        if (etat.source.type === "flow" && etat.vers !== etat.source.index) {
            const nouvelOrdre = deplacerElement(brouillon, etat.source.index, etat.vers);
            brouillon.splice(0, brouillon.length, ...nouvelOrdre);
            nouvellePlace = etat.vers;
        } else if (etat.source.type === "liste") {
            const posture = etat.source.posture;
            brouillon.splice(etat.vers, 0, ...etapesAAjouter(posture));
            nouvellePlace = etat.vers;
        }
    }
    if (nouvellePlace === null) {
        // Rien ne change (ou glissement annulé) : tout revient à sa place, en douceur.
        if (etat.bande) etat.bande.classList.remove("en-glissement");
        etat.element.classList.remove("en-deplacement");
        etat.element.style.transform = "";
        for (const carte of etat.cartes) carte.style.transform = "";
        return;
    }
    afficherBrouillon();
    poserEnDouceur(nouvellePlace, depart);
}

// La carte posée glisse de l'endroit du lâcher jusqu'à sa place (au lieu de sauter).
function poserEnDouceur(index, depart) {
    const carte = listeCreation.querySelectorAll(".carte-brouillon")[index];
    if (!carte) return;
    const arrivee = carte.getBoundingClientRect();
    carte.style.transition = "none";
    carte.style.transform = "translate(" + (depart.left - arrivee.left) + "px, " + (depart.top - arrivee.top) + "px)";
    carte.getBoundingClientRect(); // le navigateur prend en compte la position de départ
    carte.style.transition = "";
    carte.style.transform = "";
}

document.addEventListener("pointermove", (evenement) => {
    if (!glisse || evenement.pointerId !== glisse.id) return;
    glisse.x = evenement.clientX;
    glisse.y = evenement.clientY;
    const distance = Math.hypot(evenement.clientX - glisse.departX, evenement.clientY - glisse.departY);
    if (!glisse.actif) {
        if (glisse.type === "touch") {
            // Le doigt bouge avant la fin de l'appui long : c'est un défilement.
            if (distance > 10) finirGlisser(false);
        } else if (distance > SEUIL_SOURIS) {
            commencerGlisser(glisse);
        }
        return;
    }
    evenement.preventDefault();
    suivreGlisser(glisse);
});
document.addEventListener("pointerup", (evenement) => {
    if (glisse && evenement.pointerId === glisse.id) finirGlisser(true);
});
document.addEventListener("pointercancel", (evenement) => {
    if (glisse && evenement.pointerId === glisse.id) finirGlisser(false);
});
// Au doigt, pendant un glissement, on empêche la page et la bande de défiler.
document.addEventListener("touchmove", (evenement) => {
    if (glisse && glisse.actif) evenement.preventDefault();
}, { passive: false });
// Pas de menu « Copier / Enregistrer l'image » pendant l'appui long.
document.addEventListener("contextmenu", (evenement) => {
    if (glisse && evenement.target.closest(".carte-brouillon, .mini-posture")) evenement.preventDefault();
});

// Le bouton du côté : un clic fait passer de « aucun côté » à R, puis à L.
function creerBoutonCote(etape, posture) {
    const bouton = document.createElement("button");
    bouton.type = "button";
    function afficher() {
        const cote = coteEtape(etape);
        bouton.className = "badge-cote bouton-cote" + (cote ? "" : " sans-cote");
        bouton.textContent = cote || "R/L";
        bouton.setAttribute("aria-label", posture.nom + ": " + (cote ? NOMS_COTES[cote] : "no side chosen") + ". Click to change.");
        bouton.title = cote ? NOMS_COTES[cote] + " (click to change)" : "Choose a side";
    }
    bouton.addEventListener("click", () => {
        const suivant = coteSuivant(coteEtape(etape));
        if (suivant) etape.note = NOMS_COTES[suivant];
        else delete etape.note;
        afficher();
        // Le pantin de la carte change de jambe pour le côté gauche.
        const dessin = bouton.parentElement && bouton.parentElement.querySelector("svg, .avatar-dynamique");
        if (dessin) dessin.replaceWith(dessinerEtape(posture, etape));
        brouillonModifie();
    });
    afficher();
    return bouton;
}

// « 8 poses · 3 min » au-dessus du flow en cours.
function afficherResumeCreation() {
    resumeCreation.textContent = brouillon.length === 0 ? "" :
        brouillon.length + (brouillon.length === 1 ? " pose · " : " poses · ") + formaterDuree(dureePratique({ etapes: brouillon })) +
        (brouillon.length > 1 ? " · Drag a pose to move it" : "");
    afficherStyleCreation();
}

// Le petit bandeau du style dans la création (version 21) : le style se devine
// d'après les tenues (styleFlow), et on explique comment aller vers l'autre style.
function afficherStyleCreation() {
    const zone = document.getElementById("style-creation");
    if (!zone) return;
    zone.hidden = brouillon.length < 2;
    if (zone.hidden) return;
    const cle = styleFlow({ etapes: brouillon });
    const style = STYLES_FLOW[cle];
    zone.className = "style-creation badge-" + cle;
    zone.textContent = style.icone + " This flow is " + style.nom + ". " + style.texte +
        (cle === "vinyasa" ? " For Hatha, hold more poses for 5 breaths or more." :
            cle === "yin" ? " For Hatha, hold the poses for 5 to 10 breaths." :
                " For Vinyasa, link more poses with 1 or 2 breaths. For Yin, hold floor poses for 20 breaths or more.");
}

// Les conseils de la boîte « Flow advice » (calculés par conseils-flow.js).
function afficherConseilsFlow() {
    const conseils = conseilsPourFlow(brouillon, niveauBrouillon);
    listeConseilsFlow.replaceChildren(...conseils.map((conseil) => {
        const element = document.createElement("li");
        element.className = "conseil-flow " + conseil.type;
        const icone = document.createElement("span");
        icone.className = "icone-conseil";
        icone.setAttribute("aria-hidden", "true");
        icone.textContent = ICONES_CONSEILS[conseil.type];
        const texte = document.createElement("span");
        texte.textContent = conseil.texte;
        element.append(icone, texte);
        // Le bouton « Add » insère la posture proposée au bon endroit.
        if (conseil.suggestion) {
            const posture = trouverPosture(conseil.suggestion.posture);
            const ajouter = document.createElement("button");
            ajouter.type = "button";
            ajouter.className = "bouton-secondaire petit";
            ajouter.textContent = "+ Add " + posture.nom;
            ajouter.addEventListener("click", () => {
                const { position, autreCote } = conseil.suggestion;
                if (autreCote) {
                    // Un seul côté dans le flow : il devient le droit, et on ajoute le gauche (même tenue).
                    brouillon[position - 1].note = NOMS_COTES.R;
                    brouillon.splice(position, 0, { ...brouillon[position - 1], note: NOMS_COTES.L });
                } else {
                    brouillon.splice(position, 0, ...etapesAAjouter(posture));
                }
                afficherBrouillon();
            });
            element.append(ajouter);
        }
        return element;
    }));
}

// À chaque changement : on enregistre, on met à jour le résumé et les conseils.
function brouillonModifie() {
    ajoutSalutation.replaceChildren(); // l'ancien « Undo » ne correspond plus au flow
    sauvegarderBrouillon();
    afficherResumeCreation();
    afficherConseilsFlow();
}


function afficherBrouillon() {
    brouillonModifie();
    if (brouillon.length === 0) {
        const vide = document.createElement("p");
        vide.className = "compteur";
        vide.textContent = "No poses yet: pick some above or ask the AI.";
        listeCreation.replaceChildren(vide);
        return;
    }
    // On garde la position de défilement, pour ne pas revenir au début à chaque clic.
    const ancienneBande = listeCreation.querySelector(".carrousel");
    const defilement = ancienneBande ? ancienneBande.scrollLeft : 0;
    listeCreation.replaceChildren(creerCadreDefilant(brouillon.map(creerCarteBrouillon)));
    listeCreation.querySelector(".carrousel").scrollLeft = defilement;
}

document.getElementById("bouton-enregistrer").addEventListener("click", async () => {
    const nom = champNom.value.trim();
    if (nom === "") {
        message.textContent = "Give your flow a name.";
        return;
    }
    if (brouillon.length === 0) {
        message.textContent = "Add at least one pose.";
        return;
    }
    const bouton = document.getElementById("bouton-enregistrer");
    bouton.disabled = true;
    message.textContent = "Saving…";
    let idEnregistre = idModifie;
    try {
        if (idModifie) await modifierFlow(idModifie, nom, brouillon);
        else idEnregistre = (await ajouterFlow(nom, brouillon)).id;
    } catch (erreur) {
        message.textContent = "Your flow couldn't be saved. " + traduireErreur(erreur);
        bouton.disabled = false;
        return;
    }
    bouton.disabled = false;
    effacerBrouillon();
    fenetre.close();
    // Si un autre groupe est affiché, on revient sur « Your flows », où est le flow enregistré.
    if (categorieFlows !== "tous") categorieFlows = "perso";
    await afficherVitrine();
    // On fait défiler la page jusqu'au flow qu'on vient d'enregistrer.
    const ligne = [...vitrine.querySelectorAll(".ligne-flow")].find((l) => l.dataset.flow === idEnregistre);
    ligne?.scrollIntoView({ behavior: "smooth", block: "center" });
});

// Version 42 : les programmes sur plusieurs jours, sous la vitrine (programmes.js).
const zoneProgrammes = document.getElementById("programmes");
afficherCartesProgrammes(zoneProgrammes);

// Si on se connecte ou se déconnecte, la liste change : on la recharge (les programmes aussi :
// ils sont gardés par personne).
window.addEventListener("yogavela:compte", afficherVitrine);
window.addEventListener("yogavela:compte", () => afficherCartesProgrammes(zoneProgrammes));
// Retour d'internet : les flows en attente sont partis, on rafraîchit la liste.
window.addEventListener("yogavela:synchronise", afficherVitrine);

// « flow.html?creer=1 » : on revient de la bibliothèque, on rouvre la création.
// « &ajoute=1 » : une posture vient d'être ajoutée : on la montre (à la fin du flow).
const parametres = new URLSearchParams(window.location.search);
if (parametres.get("creer") === "1") {
    ouvrirCreation();
    if (parametres.get("ajoute") === "1") {
        const bande = listeCreation.querySelector(".carrousel");
        const cartes = listeCreation.querySelectorAll(".carte-brouillon");
        if (bande && cartes.length > 0) {
            bande.scrollLeft = bande.scrollWidth;
            cartes[cartes.length - 1].classList.add("carte-ajoutee");
        }
        // On retire « ajoute=1 » de l'adresse : un rechargement ne remontrera pas l'effet.
        history.replaceState(null, "", "flow.html?creer=1");
    }
}

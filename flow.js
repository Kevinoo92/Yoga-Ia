// La page Flows : une vitrine avec un flow par ligne, et la création de flows.

const vitrine = document.getElementById("vitrine");

// --- La vitrine ---

function formaterDuree(secondes) {
    const minutes = Math.round(secondes / 60);
    return minutes < 1 ? "< 1 min" : minutes + " min";
}

function creerLigneFlow(flow) {
    const ligne = document.createElement("section");
    ligne.className = "ligne-flow";

    // En-tête : titre, infos et boutons
    const entete = document.createElement("div");
    entete.className = "entete-flow";

    // Le bouton ▾ replie le flow : on ne garde que son titre, pour en voir plus à l'écran.
    const replier = document.createElement("button");
    replier.className = "bouton-replier";
    replier.textContent = "▾";
    function afficherEtatReplie() {
        const replie = flowEstReplie(flow.id);
        ligne.classList.toggle("repliee", replie);
        replier.setAttribute("aria-expanded", !replie);
        replier.setAttribute("aria-label", (replie ? "Show " : "Hide ") + "the poses of " + flow.titre);
        replier.title = replie ? "Show poses" : "Hide poses";
    }
    replier.addEventListener("click", () => {
        changerRepli(flow.id, !flowEstReplie(flow.id));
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
    const infos = document.createElement("p");
    infos.className = "compteur";
    infos.textContent = flow.etapes.length + " steps · " + formaterDuree(dureeFlow(flow)) +
        (flow.description ? " · " + flow.description : "") +
        (flow.enAttente ? " · Saved on this device, will sync when you're back online" : "");
    textes.append(titre, infos);

    const boutons = document.createElement("div");
    boutons.className = "boutons-flow";

    // Le bouton Play ouvre la page Practice avec ce flow, grâce à l'adresse
    // « seance.html?flow=... » (le « ? » ajoute une information à l'adresse).
    const jouer = document.createElement("a");
    jouer.className = "bouton-principal";
    jouer.href = "seance.html?flow=" + encodeURIComponent(flow.id);
    jouer.textContent = "▶ Play";
    boutons.append(jouer);

    if (flow.personnel) {
        const supprimer = document.createElement("button");
        supprimer.className = "bouton-secondaire";
        supprimer.textContent = "Delete";
        supprimer.addEventListener("click", async () => {
            supprimer.disabled = true;
            try {
                await supprimerFlow(flow.id);
                await afficherVitrine();
            } catch (erreur) {
                supprimer.disabled = false;
                afficherErreurVitrine(erreur);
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

    ligne.append(entete, cadre);
    return ligne;
}

// Les flows affichés (ceux de base + les tiens), gardés pour les boutons « Collapse all ».
let flowsAffiches = FLOWS_DE_BASE;

// tousLesFlows() est « async » : si tu es connecté, tes flows arrivent d'internet.
async function afficherVitrine() {
    try {
        flowsAffiches = await tousLesFlows();
    } catch (erreur) {
        flowsAffiches = FLOWS_DE_BASE;
        afficherErreurVitrine(erreur);
    }
    vitrine.replaceChildren(...flowsAffiches.map(creerLigneFlow));
    afficherBoutonToutReplier();
}

// Un message en haut de la page si internet ne répond pas.
function afficherErreurVitrine(erreur) {
    let message = document.getElementById("erreur-vitrine");
    if (!message) {
        message = document.createElement("p");
        message.id = "erreur-vitrine";
        message.className = "message-connexion erreur";
        message.setAttribute("role", "alert");
        vitrine.before(message);
    }
    message.textContent = "Your own flows couldn't be loaded. " + erreur.message;
}

// Le bouton « Collapse all / Expand all » en haut de la page.
const boutonToutReplier = document.getElementById("bouton-tout-replier");

function afficherBoutonToutReplier() {
    const tousReplies = flowsAffiches.every((flow) => flowEstReplie(flow.id));
    boutonToutReplier.textContent = tousReplies ? "Expand all" : "Collapse all";
}

boutonToutReplier.addEventListener("click", () => {
    const tousReplies = flowsAffiches.every((flow) => flowEstReplie(flow.id));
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
const choixFocus = document.getElementById("focus");
const choixNiveau = document.getElementById("niveau");
const resumeCreation = document.getElementById("resume-creation");
const curseurNombre = document.getElementById("nombre");
const valeurNombre = document.getElementById("valeur-nombre");

// Le flow en cours de création : une liste d'étapes.
let brouillon = [];

const listeConseilsFlow = document.getElementById("liste-conseils-flow");

// On ouvre la fenêtre en reprenant le brouillon s'il y en a un
// (par exemple au retour de la bibliothèque).
function ouvrirCreation() {
    const sauvegarde = lireBrouillon();
    brouillon = sauvegarde ? sauvegarde.etapes : [];
    champNom.value = sauvegarde ? sauvegarde.nom : "";
    champNom.dataset.genere = "";
    message.textContent = "";
    afficherBrouillon();
    fenetre.showModal();
}

document.getElementById("bouton-nouveau").addEventListener("click", ouvrirCreation);

// « Cancel » abandonne le brouillon.
document.getElementById("bouton-annuler").addEventListener("click", () => {
    effacerBrouillon();
    fenetre.close();
});

champNom.addEventListener("input", sauvegarderBrouillon);

function sauvegarderBrouillon() {
    enregistrerBrouillon({ nom: champNom.value, etapes: brouillon });
}

// Avant d'aller dans la bibliothèque, on enregistre le brouillon.
document.getElementById("lien-bibliotheque").addEventListener("click", sauvegarderBrouillon);

// Les onglets « Pick poses » / « Generate »
for (const onglet of document.querySelectorAll(".onglet")) {
    onglet.addEventListener("click", () => {
        for (const autre of document.querySelectorAll(".onglet")) {
            autre.classList.toggle("actif", autre === onglet);
        }
        document.getElementById("panneau-choisir").hidden = onglet.dataset.onglet !== "choisir";
        document.getElementById("panneau-generer").hidden = onglet.dataset.onglet !== "generer";
    });
}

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
    niveau.textContent = posture.niveau;
    bouton.append(dessinerPosture(posture), nom, niveau);
    bouton.addEventListener("click", () => {
        // La posture est ajoutée avec sa tenue conseillée (voir donnees.js).
        brouillon.push(etapeTenue(posture, posture.tenue));
        afficherBrouillon();
        // On fait défiler le flow en cours jusqu'à la nouvelle étape.
        const bande = listeCreation.querySelector(".carrousel");
        if (bande) bande.scrollTo({ left: bande.scrollWidth, behavior: "smooth" });
    });
    return bouton;
}

function afficherChoixPostures() {
    const texte = rechercheCreation.value.trim().toLowerCase();
    const postures = POSTURES.filter((p) =>
        (p.nom + " " + p.nomSanskrit).toLowerCase().includes(texte));
    if (postures.length === 0) {
        const vide = document.createElement("p");
        vide.className = "compteur";
        vide.textContent = "No pose matches your search.";
        choixPostures.replaceChildren(vide);
        return;
    }
    choixPostures.replaceChildren(creerCadreDefilant(postures.map(creerMiniPosture)));
}
rechercheCreation.addEventListener("input", afficherChoixPostures);
afficherChoixPostures();

// Onglet 2 : le générateur
for (const focus of ["Any", ...TYPES]) {
    const option = document.createElement("option");
    option.value = focus;
    option.textContent = focus === "Any" ? "Any type" : focus;
    choixFocus.append(option);
}
curseurNombre.addEventListener("input", () => {
    valeurNombre.textContent = curseurNombre.value;
});
document.getElementById("bouton-generer").addEventListener("click", () => {
    brouillon = genererEtapes(choixFocus.value, Number(curseurNombre.value), choixNiveau.value);
    if (champNom.value.trim() === "" || champNom.dataset.genere === "oui") {
        // Exemple : « Beginner hip opening flow ».
        champNom.value = choixNiveau.value + " " +
            (choixFocus.value === "Any" ? "" : choixFocus.value.toLowerCase() + " ") + "flow";
        champNom.dataset.genere = "oui"; // on pourra le remplacer à la prochaine génération
    }
    afficherBrouillon();
});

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

    carte.append(numero, dessinerPosture(posture), nom, ligneRespirations, boutons);
    return carte;
}

// « 8 poses · 3 min » au-dessus du flow en cours.
function afficherResumeCreation() {
    resumeCreation.textContent = brouillon.length === 0 ? "" :
        brouillon.length + " poses · " + formaterDuree(dureeFlow({ etapes: brouillon }));
}

// Les conseils de la boîte « Flow advice » (calculés par conseils-flow.js).
function afficherConseilsFlow() {
    const conseils = conseilsPourFlow(brouillon, choixNiveau.value);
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
                brouillon.splice(conseil.suggestion.position, 0, etapeTenue(posture, posture.tenue));
                afficherBrouillon();
            });
            element.append(ajouter);
        }
        return element;
    }));
}

// À chaque changement : on enregistre, on met à jour le résumé et les conseils.
function brouillonModifie() {
    sauvegarderBrouillon();
    afficherResumeCreation();
    afficherConseilsFlow();
}

choixNiveau.addEventListener("change", afficherConseilsFlow);

function afficherBrouillon() {
    brouillonModifie();
    if (brouillon.length === 0) {
        const vide = document.createElement("p");
        vide.className = "compteur";
        vide.textContent = "No poses yet: pick some above or generate a flow.";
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
    try {
        await ajouterFlow(nom, brouillon);
    } catch (erreur) {
        message.textContent = "Your flow couldn't be saved. " + erreur.message;
        bouton.disabled = false;
        return;
    }
    bouton.disabled = false;
    effacerBrouillon();
    fenetre.close();
    await afficherVitrine();
    // On fait défiler la page jusqu'au nouveau flow, tout en bas.
    vitrine.lastElementChild.scrollIntoView({ behavior: "smooth" });
});

// Si on se connecte ou se déconnecte, la liste change : on la recharge.
window.addEventListener("yogia:compte", afficherVitrine);
// Retour d'internet : les flows en attente sont partis, on rafraîchit la liste.
window.addEventListener("yogia:synchronise", afficherVitrine);

// « flow.html?creer=1 » : on revient de la bibliothèque, on rouvre la création.
if (new URLSearchParams(window.location.search).get("creer") === "1") {
    ouvrirCreation();
}

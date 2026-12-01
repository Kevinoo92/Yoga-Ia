// La page Flows : une vitrine avec un flow par ligne, et la création de flows.

const vitrine = document.getElementById("vitrine");

// --- La vitrine ---

function formaterDuree(secondes) {
    const minutes = Math.round(secondes / 60);
    return minutes < 1 ? "< 1 min" : minutes + " min";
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

    const details = document.createElement("span");
    details.className = "details-etape";
    details.textContent = posture.nomSanskrit + (etape.note ? ", " + etape.note : "");

    const respiration = document.createElement("span");
    respiration.className = "respiration";
    respiration.textContent = etape.respiration;

    carte.append(numeroEtape, dessinerAvatar(posture.avatar), nom, details, respiration);
    return carte;
}

function creerLigneFlow(flow) {
    const ligne = document.createElement("section");
    ligne.className = "ligne-flow";

    // En-tête : titre, infos et boutons
    const entete = document.createElement("div");
    entete.className = "entete-flow";

    const textes = document.createElement("div");
    const titre = document.createElement("h2");
    titre.textContent = flow.titre;
    const infos = document.createElement("p");
    infos.className = "compteur";
    infos.textContent = flow.etapes.length + " steps · " + formaterDuree(dureeFlow(flow)) +
        (flow.description ? " · " + flow.description : "");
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
        supprimer.className = "bouton-salutation";
        supprimer.textContent = "Delete";
        supprimer.addEventListener("click", () => {
            supprimerFlow(flow.id);
            afficherVitrine();
        });
        boutons.append(supprimer);
    }
    entete.append(textes, boutons);

    // Le carrousel : les étapes défilent horizontalement
    const carrousel = document.createElement("div");
    carrousel.className = "carrousel";
    flow.etapes.forEach((etape, index) => carrousel.append(creerCarteEtape(etape, index + 1)));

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

    ligne.append(entete, cadre);
    return ligne;
}

function afficherVitrine() {
    vitrine.replaceChildren(...tousLesFlows().map(creerLigneFlow));
}

afficherVitrine();

// --- La création d'un flow ---

const fenetre = document.getElementById("fenetre-creation");
const champNom = document.getElementById("nom-flow");
const listeCreation = document.getElementById("etapes-creation");
const message = document.getElementById("message-creation");
const choixPostures = document.getElementById("choix-postures");
const rechercheCreation = document.getElementById("recherche-creation");
const choixFocus = document.getElementById("focus");
const curseurNombre = document.getElementById("nombre");
const valeurNombre = document.getElementById("valeur-nombre");

// Le flow en cours de création : une liste d'étapes.
let brouillon = [];

document.getElementById("bouton-nouveau").addEventListener("click", () => {
    brouillon = [];
    champNom.value = "";
    message.textContent = "";
    afficherBrouillon();
    fenetre.showModal();
});

document.getElementById("bouton-annuler").addEventListener("click", () => fenetre.close());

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

// Onglet 1 : la liste des postures à ajouter
function afficherChoixPostures() {
    const texte = rechercheCreation.value.trim().toLowerCase();
    const postures = POSTURES.filter((p) =>
        (p.nom + " " + p.nomSanskrit).toLowerCase().includes(texte));
    choixPostures.replaceChildren(...postures.map((posture) => {
        const bouton = document.createElement("button");
        bouton.className = "mini-posture";
        bouton.title = "Add " + posture.nom;
        const nom = document.createElement("span");
        nom.textContent = posture.nom;
        bouton.append(dessinerAvatar(posture.avatar), nom);
        bouton.addEventListener("click", () => {
            brouillon.push({ posture: posture.id, respiration: "Hold for 5 breaths", respirations: 5 });
            afficherBrouillon();
        });
        return bouton;
    }));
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
    brouillon = genererEtapes(choixFocus.value, Number(curseurNombre.value));
    if (champNom.value.trim() === "") {
        champNom.value = choixFocus.value === "Any" ? "Generated flow" : choixFocus.value + " flow";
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

function afficherBrouillon() {
    if (brouillon.length === 0) {
        const vide = document.createElement("li");
        vide.className = "compteur";
        vide.textContent = "No poses yet: pick some above or generate a flow.";
        listeCreation.replaceChildren(vide);
        return;
    }
    listeCreation.replaceChildren(...brouillon.map((etape, index) => {
        const element = document.createElement("li");
        element.className = "etape-creation";

        const nom = document.createElement("span");
        nom.className = "nom-etape";
        nom.textContent = trouverPosture(etape.posture).nom;

        const respirations = document.createElement("input");
        respirations.type = "number";
        respirations.min = 1;
        respirations.max = 30;
        respirations.value = etape.respirations || 1;
        respirations.setAttribute("aria-label", "Breaths");
        respirations.addEventListener("change", () => {
            const n = Math.max(1, Math.min(30, Number(respirations.value) || 1));
            etape.respirations = n;
            etape.respiration = n === 1 ? "1 breath" : "Hold for " + n + " breaths";
        });

        const unite = document.createElement("span");
        unite.className = "compteur";
        unite.textContent = "breaths";

        element.append(nom, respirations, unite,
            creerBouton("↑", "Move up", () => deplacer(index, -1)),
            creerBouton("↓", "Move down", () => deplacer(index, 1)),
            creerBouton("✕", "Remove", () => {
                brouillon.splice(index, 1);
                afficherBrouillon();
            }));
        return element;
    }));
}

document.getElementById("bouton-enregistrer").addEventListener("click", () => {
    const nom = champNom.value.trim();
    if (nom === "") {
        message.textContent = "Give your flow a name.";
        return;
    }
    if (brouillon.length === 0) {
        message.textContent = "Add at least one pose.";
        return;
    }
    ajouterFlow(nom, brouillon);
    fenetre.close();
    afficherVitrine();
    // On fait défiler la page jusqu'au nouveau flow, tout en bas.
    vitrine.lastElementChild.scrollIntoView({ behavior: "smooth" });
});

// La bibliothèque : affiche les postures et permet de les filtrer.

const grille = document.getElementById("grille-postures");
const zoneFiltres = document.getElementById("groupes-filtres");
const champRecherche = document.getElementById("recherche");
const compteur = document.getElementById("compteur-postures");
const boutonEffacer = document.getElementById("effacer-filtres");

// « index.html?pour=alignement » : on vient de la page Alignment pour choisir
// une posture. Dans ce mode, on ne montre que les postures corrigeables,
// et un clic sur une carte renvoie vers la page Alignment.
const modeChoix = new URLSearchParams(window.location.search).get("pour") === "alignement";
const POSTURES_AFFICHEES = modeChoix ? posturesCorrigeables() : POSTURES;
if (modeChoix) {
    document.getElementById("titre-bibliotheque").textContent = "Choose a pose";
    document.getElementById("bandeau-choix").hidden = false;
}

function adresseAlignement(posture) {
    return "camera.html?posture=" + encodeURIComponent(posture.id);
}

// Les groupes de filtres. « champ » est le nom de l'information dans chaque posture.
const GROUPES = [
    { titre: "Type", champ: "types", valeurs: TYPES },
    { titre: "Position", champ: "position", valeurs: POSITIONS },
    { titre: "Series", champ: "series", valeurs: SERIES },
];

// Les filtres choisis : pour chaque groupe, un « Set », c'est-à-dire
// une liste sans doublons, très pratique pour ajouter et retirer des valeurs.
const filtresChoisis = {};
for (const groupe of GROUPES) {
    filtresChoisis[groupe.champ] = new Set();
}

// --- Fabrication des filtres ---

for (const groupe of GROUPES) {
    const ligne = document.createElement("div");
    ligne.className = "groupe-filtres";

    const titre = document.createElement("span");
    titre.className = "titre-groupe";
    titre.textContent = groupe.titre;
    ligne.append(titre);

    for (const valeur of groupe.valeurs) {
        const puce = document.createElement("button");
        puce.className = "puce";
        puce.textContent = valeur;
        puce.addEventListener("click", () => {
            const choix = filtresChoisis[groupe.champ];
            if (choix.has(valeur)) {
                choix.delete(valeur);
            } else {
                choix.add(valeur);
            }
            puce.classList.toggle("active", choix.has(valeur));
            afficherPostures();
        });
        ligne.append(puce);
    }
    zoneFiltres.append(ligne);
}

// --- Le filtrage ---

// Une posture est gardée si, pour chaque groupe où quelque chose est choisi,
// elle a au moins une des valeurs choisies.
function correspondAuxFiltres(posture) {
    for (const groupe of GROUPES) {
        const choix = filtresChoisis[groupe.champ];
        if (choix.size === 0) continue;
        // [].concat(...) transforme « Standing » en ["Standing"] : on peut alors
        // traiter de la même façon les champs à une ou plusieurs valeurs.
        const valeurs = [].concat(posture[groupe.champ]);
        if (!valeurs.some((valeur) => choix.has(valeur))) {
            return false;
        }
    }
    const texte = champRecherche.value.trim().toLowerCase();
    if (texte !== "") {
        const nomComplet = (posture.nom + " " + posture.nomSanskrit).toLowerCase();
        if (!nomComplet.includes(texte)) return false;
    }
    return true;
}

// --- L'affichage des cartes ---

function creerCarte(posture) {
    const carte = document.createElement("article");
    carte.className = "carte-posture";

    const titre = document.createElement("h3");
    titre.textContent = posture.nom;

    const sanskrit = document.createElement("p");
    sanskrit.className = "traduction";
    sanskrit.textContent = posture.nomSanskrit;

    const description = document.createElement("p");
    description.textContent = posture.description;

    const etiquettes = document.createElement("div");
    etiquettes.className = "etiquettes";
    for (const valeur of [posture.position, ...posture.types]) {
        const badge = document.createElement("span");
        badge.className = valeur === posture.position ? "badge" : "badge clair";
        badge.textContent = valeur;
        etiquettes.append(badge);
    }

    carte.append(dessinerAvatar(posture.avatar), titre, sanskrit, description, creerConseils(posture), etiquettes);

    // Les postures avec des règles d'alignement peuvent être vérifiées à la caméra.
    if (posture.alignement) {
        const lien = document.createElement("a");
        lien.className = modeChoix ? "bouton-principal lien-alignement" : "bouton-secondaire lien-alignement";
        lien.href = adresseAlignement(posture);
        lien.textContent = modeChoix ? "Choose this pose" : "🎯 Check alignment";
        carte.append(lien);
    }
    if (modeChoix) {
        // Toute la carte est cliquable.
        carte.classList.add("carte-cliquable");
        carte.addEventListener("click", () => {
            window.location.href = adresseAlignement(posture);
        });
    }
    return carte;
}

// Les conseils : en petit et coupés au début, le bouton « More » les agrandit.
function creerConseils(posture) {
    const zone = document.createElement("div");
    zone.className = "conseils-carte";

    const liste = document.createElement("ul");
    liste.id = "conseils-" + posture.id;
    for (const conseil of posture.conseils) {
        const element = document.createElement("li");
        element.textContent = conseil;
        liste.append(element);
    }

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "lien-bouton bouton-plus";
    bouton.setAttribute("aria-controls", liste.id);
    function afficherEtat(ouvert) {
        zone.classList.toggle("ouvert", ouvert);
        bouton.setAttribute("aria-expanded", ouvert);
        bouton.textContent = ouvert ? "Less ▴" : "More tips ▾";
    }
    bouton.addEventListener("click", (evenement) => {
        // En mode « choisir une posture », un clic sur la carte change de page :
        // stopPropagation empêche ce clic-ci d'arriver jusqu'à la carte.
        evenement.stopPropagation();
        afficherEtat(!zone.classList.contains("ouvert"));
    });
    afficherEtat(false);

    const titre = document.createElement("span");
    titre.className = "titre-conseils";
    titre.textContent = "Tips";
    zone.append(titre, liste, bouton);
    return zone;
}

function afficherPostures() {
    const visibles = POSTURES_AFFICHEES.filter(correspondAuxFiltres);
    grille.replaceChildren(...visibles.map(creerCarte));
    compteur.textContent = visibles.length + " of " + POSTURES_AFFICHEES.length + " poses";
}

champRecherche.addEventListener("input", afficherPostures);

boutonEffacer.addEventListener("click", () => {
    for (const groupe of GROUPES) filtresChoisis[groupe.champ].clear();
    for (const puce of document.querySelectorAll(".puce")) puce.classList.remove("active");
    champRecherche.value = "";
    afficherPostures();
});

afficherPostures();

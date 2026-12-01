// La bibliothèque : affiche les postures et permet de les filtrer.

const grille = document.getElementById("grille-postures");
const zoneFiltres = document.getElementById("groupes-filtres");
const champRecherche = document.getElementById("recherche");
const compteur = document.getElementById("compteur-postures");
const boutonEffacer = document.getElementById("effacer-filtres");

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

    carte.append(dessinerAvatar(posture.avatar), titre, sanskrit, description, etiquettes);
    return carte;
}

function afficherPostures() {
    const visibles = POSTURES.filter(correspondAuxFiltres);
    grille.replaceChildren(...visibles.map(creerCarte));
    compteur.textContent = visibles.length + " of " + POSTURES.length + " poses";
}

champRecherche.addEventListener("input", afficherPostures);

boutonEffacer.addEventListener("click", () => {
    for (const groupe of GROUPES) filtresChoisis[groupe.champ].clear();
    for (const puce of document.querySelectorAll(".puce")) puce.classList.remove("active");
    champRecherche.value = "";
    afficherPostures();
});

afficherPostures();

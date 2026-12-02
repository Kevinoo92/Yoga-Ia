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

// « index.html?pour=flow » : on vient du créateur de flows pour ajouter des
// postures. Chaque carte a alors un bouton « Add to flow ».
const modeFlow = new URLSearchParams(window.location.search).get("pour") === "flow";
const texteBandeauFlow = document.getElementById("texte-bandeau-flow");

function afficherBandeauFlow() {
    const brouillon = lireBrouillon();
    const nombre = brouillon ? brouillon.etapes.length : 0;
    texteBandeauFlow.textContent = "Adding poses to your new flow: " + nombre +
        (nombre === 1 ? " pose" : " poses") + " so far. Click « + Add » on the poses you want.";
}

if (modeFlow) {
    document.getElementById("titre-bibliotheque").textContent = "Add poses to your flow";
    document.getElementById("bandeau-flow").hidden = false;
    afficherBandeauFlow();
}

function adresseAlignement(posture) {
    return "camera.html?posture=" + encodeURIComponent(posture.id);
}

// Les groupes de filtres. « champ » est le nom de l'information dans chaque posture.
const GROUPES = [
    { titre: "Type", champ: "types", valeurs: TYPES },
    { titre: "Position", champ: "position", valeurs: POSITIONS },
    { titre: "Series", champ: "series", valeurs: SERIES },
    // Ce groupe n'est pas une information de la posture : on la calcule avec « lire ».
    { titre: "Movement", champ: "mouvement", valeurs: ["Static", "Dynamic"],
        lire: (posture) => posture.dynamique ? "Dynamic" : "Static" },
];

// Les valeurs d'une posture pour un groupe de filtres.
function valeursPosture(posture, groupe) {
    return [].concat(groupe.lire ? groupe.lire(posture) : posture[groupe.champ]);
}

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
        const valeurs = valeursPosture(posture, groupe);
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
    // Le niveau (en pêche), puis la position et les types.
    const niveau = document.createElement("span");
    niveau.className = "badge niveau";
    niveau.textContent = posture.niveau;
    etiquettes.append(niveau);
    for (const valeur of [posture.position, ...posture.types]) {
        const badge = document.createElement("span");
        badge.className = valeur === posture.position ? "badge" : "badge clair";
        badge.textContent = valeur;
        etiquettes.append(badge);
    }

    carte.append(dessinerPosture(posture), titre, sanskrit, description, creerConseils(posture), etiquettes);

    // Les postures avec des règles d'alignement peuvent être vérifiées à la caméra.
    if (posture.alignement) {
        const lien = document.createElement("a");
        lien.className = modeChoix ? "bouton-principal lien-alignement" : "bouton-secondaire lien-alignement";
        lien.href = adresseAlignement(posture);
        lien.textContent = modeChoix ? "Choose this pose" : "🎯 Check alignment";
        carte.append(lien);
    }
    // Mode « ajouter à un flow » : un bouton pour ajouter la posture au brouillon.
    if (modeFlow) {
        const ajouter = document.createElement("button");
        ajouter.type = "button";
        ajouter.className = "bouton-principal bouton-ajouter-flow";
        ajouter.textContent = "+ Add to flow";
        ajouter.addEventListener("click", (evenement) => {
            evenement.stopPropagation(); // le clic ne doit pas aussi ouvrir la fiche
            ajouterAuBrouillon(posture);
            afficherBandeauFlow();
            const fois = lireBrouillon().etapes.filter((etape) => etape.posture === posture.id).length;
            ajouter.textContent = "✓ Added" + (fois > 1 ? " ×" + fois : "") + ", add again";
        });
        carte.append(ajouter);
    }

    // Le badge « Dynamic » dans le coin de la carte.
    if (posture.dynamique) {
        const ruban = document.createElement("span");
        ruban.className = "ruban-dynamique";
        ruban.textContent = "Dynamic";
        carte.prepend(ruban);
    }

    // Un clic sur la carte : choisir la posture (mode Alignment) ou ouvrir sa fiche.
    carte.classList.add("carte-cliquable");
    carte.tabIndex = 0;
    carte.setAttribute("aria-label", posture.nom + (modeChoix ? ": choose this pose" : ": see details"));
    const action = () => {
        if (modeChoix) {
            window.location.href = adresseAlignement(posture);
        } else {
            ouvrirFiche(posture.id);
        }
    };
    carte.addEventListener("click", (evenement) => {
        // Les liens et boutons de la carte gardent leur propre action.
        if (evenement.target.closest("a, button")) return;
        action();
    });
    carte.addEventListener("keydown", (evenement) => {
        if (evenement.target === carte && (evenement.key === "Enter" || evenement.key === " ")) {
            evenement.preventDefault();
            action();
        }
    });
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

// Quand aucune posture ne correspond : un petit pantin au repos et un bouton pour tout effacer.
function creerEtatVide() {
    const zone = document.createElement("div");
    zone.className = "etat-vide";
    const texte = document.createElement("p");
    texte.textContent = "No pose matches these filters. Take a breath and try other ones.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-secondaire";
    bouton.textContent = "Clear filters";
    bouton.addEventListener("click", () => boutonEffacer.click());
    zone.append(dessinerAvatar(trouverPosture("padmasana").avatar), texte, bouton);
    return zone;
}

function afficherPostures() {
    const visibles = POSTURES_AFFICHEES.filter(correspondAuxFiltres);
    grille.replaceChildren(...(visibles.length > 0 ? visibles.map(creerCarte) : [creerEtatVide()]));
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

// « index.html?posture=cat-cow » : un lien direct vers la fiche d'une posture.
const postureDemandee = new URLSearchParams(window.location.search).get("posture");
if (postureDemandee && trouverPosture(postureDemandee)) {
    ouvrirFiche(postureDemandee);
}

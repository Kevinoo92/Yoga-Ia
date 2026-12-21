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
    texteBandeauFlow.textContent = "Your flow: " + nombre + (nombre === 1 ? " pose" : " poses") +
        ". Tap a picture to add that pose, or a name to see its details.";
}

// Dans ce mode, la page devient un « sélecteur » : des cartes compactes (dessin et nom),
// beaucoup plus de postures à l'écran.
if (modeFlow) {
    document.getElementById("titre-bibliotheque").textContent = "Add a pose to your flow";
    document.body.classList.add("selecteur-flow");
    document.getElementById("bandeau-flow").hidden = false;
    afficherBandeauFlow();
}

// On ajoute la posture au brouillon et on revient au flow en création.
function ajouterEtRevenir(posture) {
    ajouterAuBrouillon(posture);
    window.location.href = "flow.html?creer=1&ajoute=1";
}

function adresseAlignement(posture) {
    return "camera.html?posture=" + encodeURIComponent(posture.id);
}

// Les groupes de filtres. « champ » est le nom de l'information dans chaque posture.
const GROUPES = [
    { titre: "Level", champ: "niveau", valeurs: NIVEAUX },
    { titre: "Type", champ: "types", valeurs: TYPES },
    { titre: "Position", champ: "position", valeurs: POSITIONS },
    { titre: "Series", champ: "series", valeurs: SERIES },
    // Ce groupe n'est pas une information de la posture : on la calcule avec « lire ».
    { titre: "Movement", champ: "mouvement", valeurs: ["Static", "Dynamic"],
        lire: (posture) => posture.dynamique ? "Dynamic" : "Static" },
    // Version 31 : une posture peut être « Expert » et « High risk » à la fois.
    { titre: "Safety", champ: "risque", valeurs: ["Standard", "⚠️ Expert", "⚠️ High risk"],
        lire: (posture) => jamaisProposee(posture)
            ? [estExperte(posture) ? "⚠️ Expert" : null, estARisque(posture) ? "⚠️ High risk" : null].filter(Boolean)
            : "Standard" },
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
        puce.type = "button";
        puce.setAttribute("aria-pressed", "false");
        puce.textContent = valeur;
        puce.addEventListener("click", () => {
            const choix = filtresChoisis[groupe.champ];
            if (choix.has(valeur)) {
                choix.delete(valeur);
            } else {
                choix.add(valeur);
            }
            puce.classList.toggle("active", choix.has(valeur));
            puce.setAttribute("aria-pressed", String(choix.has(valeur)));
            afficherPostures();
        });
        ligne.append(puce);
    }
    zoneFiltres.append(ligne);
}

// --- Le filtrage ---

// Une posture est gardée si, pour chaque groupe où quelque chose est choisi,
// elle a au moins une des valeurs choisies. (La recherche par mots est à part :
// voir rechercherPostures dans recherche.js.)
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
    return true;
}

// Combien de filtres sont choisis (pour le bouton « Filters (2) » du téléphone).
function nombreFiltresChoisis() {
    return GROUPES.reduce((total, groupe) => total + filtresChoisis[groupe.champ].size, 0);
}

// Sur téléphone, les filtres sont repliés derrière le bouton « Filters ».
const boutonFiltres = document.getElementById("bouton-filtres");
const sectionFiltres = document.querySelector(".filtres");
boutonFiltres.addEventListener("click", () => {
    const ouvert = !sectionFiltres.classList.contains("ouverts");
    sectionFiltres.classList.toggle("ouverts", ouvert);
    boutonFiltres.setAttribute("aria-expanded", String(ouvert));
});

function afficherBoutonFiltres() {
    const nombre = nombreFiltresChoisis();
    boutonFiltres.textContent = nombre > 0 ? "Filters (" + nombre + ")" : "Filters";
    boutonFiltres.classList.toggle("actif", nombre > 0);
}

// --- L'affichage des cartes ---

// La carte compacte du sélecteur : le dessin ajoute la posture, le nom ouvre sa fiche.
function creerCarteCompacte(posture) {
    const carte = document.createElement("article");
    carte.className = "carte-compacte";

    const image = document.createElement("button");
    image.type = "button";
    image.className = "image-ajout";
    image.setAttribute("aria-label", "Add " + posture.nom + " to your flow");
    const plus = document.createElement("span");
    plus.className = "plus-ajout";
    plus.setAttribute("aria-hidden", "true");
    plus.textContent = "+";
    image.append(dessinerPlusTard(posture), plus);
    image.addEventListener("click", () => ajouterEtRevenir(posture));

    const nom = document.createElement("button");
    nom.type = "button";
    nom.className = "nom-compact";
    nom.setAttribute("aria-label", posture.nom + ": see details");
    const titre = document.createElement("strong");
    titre.textContent = posture.nom;
    const details = document.createElement("span");
    details.className = "compteur";
    details.textContent = posture.niveau + (posture.dynamique ? " · Dynamic" : "") + textePrudence(posture);
    nom.append(titre, details);
    // La fiche s'ouvre par-dessus le sélecteur : en la fermant, on y revient.
    nom.addEventListener("click", () => ouvrirFicheListe(posture, { ajout: (choisie) => ajouterEtRevenir(choisie) }));

    carte.append(image, nom);
    return carte;
}

function creerCarte(posture) {
    if (modeFlow) return creerCarteCompacte(posture);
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
    etiquettes.append(...badgesPrudence(posture));
    etiquettes.append(niveau);
    for (const valeur of [posture.position, ...posture.types]) {
        const badge = document.createElement("span");
        badge.className = valeur === posture.position ? "badge" : "badge clair";
        badge.textContent = valeur;
        etiquettes.append(badge);
    }

    carte.append(dessinerPlusTard(posture), titre, sanskrit, description, creerConseils(posture), etiquettes);

    // Version 31 : une posture experte montre ses variantes plus faciles juste à côté.
    if (estExperte(posture)) {
        const faciles = variantesPlusFacilesSures(posture, 2);
        const texteFaciles = document.createElement("p");
        texteFaciles.className = "compteur faciles-carte";
        texteFaciles.textContent = "With a teacher only." + (faciles.length > 0 ? " Start with: " + faciles.map((p) => p.nom).join(", ") + "." : "");
        carte.append(texteFaciles);
    }

    // Combien de variantes (plus faciles ou plus difficiles) cette posture a dans sa famille.
    const variantes = variantesDePosture(posture.id);
    const nombreVariantes = variantes ? variantes.plusFaciles.length + variantes.plusDifficiles.length : 0;
    if (nombreVariantes > 0) {
        const texteVariantes = document.createElement("p");
        texteVariantes.className = "compteur nombre-variantes";
        texteVariantes.textContent = "↕ " + nombreVariantes + (nombreVariantes === 1 ? " variation" : " variations");
        carte.append(texteVariantes);
    }

    // Les postures avec des règles d'alignement peuvent être vérifiées à la caméra.
    if (posture.alignement) {
        const lien = document.createElement("a");
        lien.className = modeChoix ? "bouton-principal lien-alignement" : "bouton-secondaire lien-alignement";
        lien.href = adresseAlignement(posture);
        lien.textContent = modeChoix ? "Choose this pose" : "🎯 Check alignment";
        carte.append(lien);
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
    carte.setAttribute("aria-label", posture.nom + (estExperte(posture) ? ", expert" : "") + (estARisque(posture) ? ", high risk" : "") + (modeChoix ? ": choose this pose" : ": see details"));
    const action = () => {
        if (modeChoix) {
            window.location.href = adresseAlignement(posture);
        } else {
            ouvrirFicheListe(posture);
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

// Quand aucune posture ne correspond : un petit pantin au repos, le mot le plus
// proche (« Did you mean Warrior? ») et un bouton pour tout effacer.
function creerEtatVide() {
    const zone = document.createElement("div");
    zone.className = "etat-vide";
    const texte = document.createElement("p");
    texte.textContent = "No pose matches these filters. Take a breath and try other ones.";
    const suggestion = suggestionRecherche(champRecherche.value, POSTURES_AFFICHEES);
    if (suggestion) {
        const proposition = document.createElement("button");
        proposition.type = "button";
        proposition.className = "bouton-principal";
        proposition.textContent = "Did you mean " + suggestion + "?";
        proposition.addEventListener("click", () => {
            champRecherche.value = suggestion;
            afficherPostures();
        });
        zone.append(dessinerPosture(trouverPosture("padmasana")), texte, proposition);
        return zone;
    }
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-secondaire";
    bouton.textContent = "Clear filters";
    bouton.addEventListener("click", () => boutonEffacer.click());
    zone.append(dessinerPosture(trouverPosture("padmasana")), texte, bouton);
    return zone;
}

// Les postures visibles en ce moment (gardées pour les flèches ‹ › de la fiche).
let posturesVisibles = POSTURES_AFFICHEES;

// Version 38 : les premières cartes tout de suite, les autres par petits paquets quand le
// téléphone est libre. La page répond aussitôt, même sur un vieux téléphone.
const PREMIERES_CARTES = 24;
const CARTES_PAR_PAQUET = 30;
let affichageEnCours = 0;

function afficherCartes(postures) {
    const numero = ++affichageEnCours; // un nouveau filtre arrête le remplissage précédent
    if (postures.length === 0) {
        grille.replaceChildren(creerEtatVide());
        return;
    }
    grille.replaceChildren(...postures.slice(0, PREMIERES_CARTES).map(creerCarte));
    const attendre = window.requestIdleCallback ? (f) => requestIdleCallback(f, { timeout: 300 }) : (f) => setTimeout(f, 16);
    function suite(debut) {
        if (numero !== affichageEnCours || debut >= postures.length) return;
        grille.append(...postures.slice(debut, debut + CARTES_PAR_PAQUET).map(creerCarte));
        attendre(() => suite(debut + CARTES_PAR_PAQUET));
    }
    attendre(() => suite(PREMIERES_CARTES));
}

function afficherPostures() {
    const filtrees = POSTURES_AFFICHEES.filter(correspondAuxFiltres);
    let visibles = rechercherPostures(filtrees, champRecherche.value);
    // Version 23 (revue mobile) : une faute de frappe (« warior ») montre tout de suite
    // les résultats du mot le plus proche, avec « Showing results for Warrior ».
    let corrige = null;
    if (visibles.length === 0) {
        const suggestion = suggestionRecherche(champRecherche.value, POSTURES_AFFICHEES);
        const resultats = suggestion ? rechercherPostures(filtrees, suggestion) : [];
        if (resultats.length > 0) {
            corrige = suggestion;
            visibles = resultats;
        }
    }
    posturesVisibles = visibles;
    afficherCartes(visibles);
    compteur.textContent = (corrige ? "Showing results for “" + corrige + "” · " : "") +
        visibles.length + " of " + POSTURES_AFFICHEES.length + " poses";
    // Version 39 : « Clear filters » seulement s'il y a quelque chose à effacer.
    boutonEffacer.hidden = champRecherche.value.trim() === "" && GROUPES.every((g) => filtresChoisis[g.champ].size === 0);
    afficherBoutonFiltres();
}

// La fiche s'ouvre avec la liste des postures visibles : ses flèches ‹ › passent
// à la posture voisine sans fermer la fenêtre.
function ouvrirFicheListe(posture, options = {}) {
    ouvrirFiche(posture.id, { ...options, liste: posturesVisibles.map((p) => p.id) });
}

champRecherche.addEventListener("input", afficherPostures);

boutonEffacer.addEventListener("click", () => {
    for (const groupe of GROUPES) filtresChoisis[groupe.champ].clear();
    for (const puce of document.querySelectorAll(".puce")) {
        puce.classList.remove("active");
        puce.setAttribute("aria-pressed", "false");
    }
    champRecherche.value = "";
    afficherPostures();
});

afficherPostures();

// « index.html?posture=cat-cow » : un lien direct vers la fiche d'une posture.
const postureDemandee = new URLSearchParams(window.location.search).get("posture");
if (postureDemandee && trouverPosture(postureDemandee)) {
    ouvrirFiche(postureDemandee);
}

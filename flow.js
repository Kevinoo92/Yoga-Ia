// Affiche les étapes de la salutation choisie (A ou B).

const titreFlow = document.getElementById("titre-flow");
const listeEtapes = document.getElementById("liste-etapes");
const boutons = document.querySelectorAll(".bouton-salutation");

function afficherSalutation(lettre) {
    const salutation = SALUTATIONS[lettre];
    titreFlow.textContent = salutation.titre;

    // On vide la liste avant de la remplir à nouveau.
    listeEtapes.replaceChildren();

    for (const etape of salutation.etapes) {
        const posture = trouverPosture(etape.posture);

        const element = document.createElement("li");
        element.className = "etape";

        const nom = document.createElement("strong");
        nom.textContent = posture.nomFrancais;

        const details = document.createElement("span");
        details.className = "details-etape";
        details.textContent = posture.nomSanskrit;
        if (etape.note) {
            details.textContent += ", " + etape.note;
        }

        const respiration = document.createElement("span");
        respiration.className = "respiration";
        respiration.textContent = etape.respiration;

        // L'avatar à gauche, les textes à droite
        const textes = document.createElement("div");
        textes.append(nom, details, respiration);
        element.append(dessinerAvatar(posture.avatar), textes);
        listeEtapes.append(element);
    }

    // Le bouton choisi est mis en valeur.
    for (const bouton of boutons) {
        bouton.classList.toggle("actif", bouton.dataset.salutation === lettre);
    }
}

// Quand on clique sur un bouton, on affiche sa salutation.
for (const bouton of boutons) {
    bouton.addEventListener("click", () => {
        afficherSalutation(bouton.dataset.salutation);
    });
}

// Au chargement de la page, on affiche la salutation A.
afficherSalutation("A");

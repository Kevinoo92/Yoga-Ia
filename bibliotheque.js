// Construit les cartes de la bibliothèque à partir de la liste POSTURES.

// 1. On récupère la zone de la page où mettre les cartes.
const grille = document.getElementById("grille-postures");

// 2. Pour chaque posture de la liste, on fabrique une carte.
for (const posture of POSTURES) {
    const carte = document.createElement("article");
    carte.className = "carte-posture";

    const titre = document.createElement("h3");
    titre.textContent = posture.nomSanskrit;

    const traduction = document.createElement("p");
    traduction.className = "traduction";
    traduction.textContent = posture.nomFrancais;

    const description = document.createElement("p");
    description.textContent = posture.description;

    // Le petit avatar, dessiné par avatar.js
    const image = dessinerAvatar(posture.avatar);

    carte.append(image, titre, traduction, description);

    // Un badge pour chaque salutation où apparaît la posture.
    for (const lettre of posture.salutations) {
        const badge = document.createElement("span");
        badge.className = "badge";
        badge.textContent = lettre;
        carte.append(badge);
    }

    // 3. On ajoute la carte terminée dans la grille.
    grille.append(carte);
}

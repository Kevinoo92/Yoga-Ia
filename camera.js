// La page Camera : choisir une posture et recevoir des conseils en direct.
// Toute la partie caméra et IA est dans correcteur.js.
import { demarrerCorrection, afficherConseils } from "./correcteur.js";

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");
const choixPosture = document.getElementById("choix-posture");
const modele = document.getElementById("modele");
const listeConseils = document.getElementById("conseils");

// Seules les postures qui ont des règles d'alignement peuvent être corrigées.
const POSTURES_CORRIGEABLES = POSTURES.filter((posture) => posture.alignement);
let postureChoisie = null;

for (const posture of POSTURES_CORRIGEABLES) {
    const option = document.createElement("option");
    option.value = posture.id;
    option.textContent = posture.nom + " (" + posture.nomSanskrit + ")";
    choixPosture.append(option);
}

function choisirPosture(id) {
    postureChoisie = trouverPosture(id);
    modele.replaceChildren(dessinerAvatar(postureChoisie.avatar));
    listeConseils.replaceChildren();
}

choixPosture.addEventListener("change", () => choisirPosture(choixPosture.value));
choisirPosture(POSTURES_CORRIGEABLES[0].id);

function recevoirResultats(resultats) {
    if (resultats === null) {
        statut.textContent = "Step back so your whole body is in the picture.";
        return;
    }
    afficherConseils(listeConseils, resultats);
    const tousBons = resultats.every((r) => r.statut === "ok");
    statut.textContent = tousBons ? "Great pose! 🎉" : "Follow the tips below.";
}

// try / catch : si une étape échoue, on affiche l'erreur au lieu de planter.
boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    statut.textContent = "Loading the AI model, then please allow camera access…";
    try {
        await demarrerCorrection({
            video, calque,
            obtenirPosture: () => postureChoisie,
            surResultats: recevoirResultats,
        });
        boutonCamera.hidden = true;
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oops, something went wrong: " + erreur.message;
        boutonCamera.disabled = false;
    }
});

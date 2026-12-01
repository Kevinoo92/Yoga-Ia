// La page Alignment : la posture choisie dans la bibliothèque, et des conseils en direct.
// Toute la partie caméra et IA est dans correcteur.js.
import { demarrerCorrection, afficherConseils } from "./correcteur.js";

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");
const modele = document.getElementById("modele");
const listeConseils = document.getElementById("conseils");

// La posture vient de l'adresse (camera.html?posture=...), choisie dans
// la bibliothèque. Sinon, on reprend la dernière posture choisie.
const CLE_DERNIERE_POSTURE = "iaYoga.postureAlignement";
const idDemande = new URLSearchParams(window.location.search).get("posture") ||
    lireStockage(CLE_DERNIERE_POSTURE, null);
const postureChoisie = posturePourAlignement(idDemande);
ecrireStockage(CLE_DERNIERE_POSTURE, postureChoisie.id);

modele.replaceChildren(dessinerAvatar(postureChoisie.avatar));
document.getElementById("nom-posture-choisie").textContent = postureChoisie.nom;
document.getElementById("sanskrit-posture-choisie").textContent = postureChoisie.nomSanskrit;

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

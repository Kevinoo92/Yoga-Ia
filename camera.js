// La page Alignment : la posture choisie dans la bibliothèque, et des conseils en direct.
// Toute la partie caméra et IA est dans correcteur.js.
import { demarrerCorrection, afficherConseils, verifierCreditsCamera, payerSeanceCamera } from "./correcteur.js";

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

modele.replaceChildren(dessinerPosture(postureChoisie));
document.getElementById("nom-posture-choisie").textContent = postureChoisie.nom;
document.getElementById("sanskrit-posture-choisie").textContent = postureChoisie.nomSanskrit;

// La voix et le coach vocal (voix.js et coach.js).
brancherBoutonsVoix(document.getElementById("bouton-voix"), document.getElementById("bouton-coaching"));
const coach = creerCoach(performance.now() / 1000);

// Le bilan par IA (ia-alignement.js) : il reçoit les angles, seulement pendant une vérification.
const bilanIA = creerBilanIA(document.getElementById("bilan-ia"), postureChoisie);

// La meilleure note d'alignement depuis que la caméra est allumée (version 21).
let meilleureNote = null;

// Le texte d'état : le placement d'abord, sinon un encouragement et la note.
function texteEtat(resultats, bilan) {
    if (bilan && bilan.placement) return bilan.placement;
    const tousBons = resultats.every((r) => r.statut === "ok");
    const debut = tousBons ? "Great pose! 🎉" : "Follow the tips below.";
    if (!bilan || bilan.note === null) return debut;
    meilleureNote = Math.max(meilleureNote ?? 0, bilan.note);
    return debut + " Alignment " + bilan.note + "% · best " + meilleureNote + "%";
}

function recevoirResultats(resultats, angles, bilan) {
    bilanIA.recevoir(resultats, angles);
    if (voixActive && coachingActif) {
        const phrase = analyserPourCoach(coach, resultats, performance.now() / 1000, voixOccupee());
        if (phrase) parler(phrase);
    }
    if (resultats === null) {
        statut.textContent = "Step back so your whole body is in the picture.";
        return;
    }
    afficherConseils(listeConseils, resultats);
    statut.textContent = texteEtat(resultats, bilan);
}

// try / catch : si une étape échoue, on affiche l'erreur au lieu de planter.
boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    // Version 22 : une vérification à la caméra coûte des crédits (Premium : illimité).
    if (!(await verifierCreditsCamera())) {
        boutonCamera.disabled = false;
        return;
    }
    statut.textContent = "Loading the AI model, then please allow camera access…";
    try {
        const controle = await demarrerCorrection({
            video, calque,
            obtenirPosture: () => postureChoisie,
            surResultats: recevoirResultats,
        });
        if (!(await payerSeanceCamera(controle, statut))) {
            boutonCamera.disabled = false;
            return;
        }
        boutonCamera.hidden = true;
        bilanIA.cameraPrete();
        // Le coach commence à compter à partir du moment où la caméra est allumée.
        reinitialiserCoach(coach, performance.now() / 1000);
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oops, something went wrong: " + erreur.message;
        boutonCamera.disabled = false;
    }
});

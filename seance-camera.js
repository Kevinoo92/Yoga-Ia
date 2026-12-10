// La caméra de la page Practice : elle vérifie la posture en cours du flow.
import { demarrerCorrection, afficherConseils, verifierCreditsCamera, payerSeanceCamera } from "./correcteur.js";

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");
const listeConseils = document.getElementById("conseils");

// Le coach vocal (coach.js) : il ne parle que pendant les postures tenues
// au moins 3 respirations, quand la séance tourne et que la voix est allumée.
const coach = creerCoach(0);
let etapeDuCoach = null;

function secondes() {
    return performance.now() / 1000;
}

function coacher(resultats) {
    const { index, etape } = etapeEnCours();
    const posture = trouverPosture(etape.posture);
    if (index !== etapeDuCoach) {
        etapeDuCoach = index;
        reinitialiserCoach(coach, secondes());
    }
    const tenueLongue = (etape.respirations || 1) >= 3 && !posture.dynamique;
    if (!seanceEnCours() || !voixActive || !coachingActif || !tenueLongue || !posture.alignement) return;
    const phrase = analyserPourCoach(coach, resultats, secondes(), voixOccupee());
    if (phrase) parler(phrase);
}

function recevoirResultats(resultats, angles, bilan) {
    coacher(resultats);
    if (resultats === null) {
        statut.textContent = "Step back so your whole body is in the picture.";
        listeConseils.replaceChildren();
        return;
    }
    if (resultats.length === 0) {
        statut.textContent = "No alignment tips for this pose yet: just enjoy it.";
        listeConseils.replaceChildren();
        return;
    }
    afficherConseils(listeConseils, resultats);
    if (bilan && bilan.placement) {
        statut.textContent = bilan.placement;
        return;
    }
    const tousBons = resultats.every((r) => r.statut === "ok");
    statut.textContent = (tousBons ? "Great pose! 🎉" : "Follow the tips below.") +
        (bilan && bilan.note !== null ? " Alignment " + bilan.note + "%" : "");
}

boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    // Version 22 : la séance avec la caméra coûte des crédits (Premium : illimité).
    if (!(await verifierCreditsCamera())) {
        boutonCamera.disabled = false;
        return;
    }
    statut.textContent = "Loading the AI model, then please allow camera access…";
    try {
        const controle = await demarrerCorrection({
            video, calque,
            // postureEnCours() vient de seance.js : la caméra suit le flow.
            obtenirPosture: () => postureEnCours(),
            surResultats: recevoirResultats,
        });
        if (!(await payerSeanceCamera(controle, statut))) {
            boutonCamera.disabled = false;
            return;
        }
        boutonCamera.hidden = true;
        document.querySelector(".cadre-camera").classList.add("allumee");
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oops, something went wrong: " + erreur.message;
        boutonCamera.disabled = false;
    }
});

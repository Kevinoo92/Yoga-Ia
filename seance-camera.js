// La caméra de la page Practice : elle vérifie la posture en cours du flow.
import { demarrerCorrection, afficherConseils } from "./correcteur.js";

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

function recevoirResultats(resultats) {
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
    const tousBons = resultats.every((r) => r.statut === "ok");
    statut.textContent = tousBons ? "Great pose! 🎉" : "Follow the tips below.";
}

boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    statut.textContent = "Loading the AI model, then please allow camera access…";
    try {
        await demarrerCorrection({
            video, calque,
            // postureEnCours() vient de seance.js : la caméra suit le flow.
            obtenirPosture: () => postureEnCours(),
            surResultats: recevoirResultats,
        });
        boutonCamera.hidden = true;
        document.querySelector(".cadre-camera").classList.add("allumee");
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oops, something went wrong: " + erreur.message;
        boutonCamera.disabled = false;
    }
});

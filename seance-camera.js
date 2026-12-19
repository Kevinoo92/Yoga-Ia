// La caméra de la page Practice : elle vérifie la posture en cours du flow.
import { demarrerCorrection, afficherConseils, verifierCreditsCamera, payerSeanceCamera, messageErreurCamera } from "./correcteur.js";

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");
const listeConseils = document.getElementById("conseils");

// Le coach vocal (coach.js) : il ne parle que pendant les postures tenues
// au moins 3 respirations, quand la séance tourne et que la voix est allumée.
const coach = creerCoach(0);
// Version 33 : le rythme du coach suit le niveau de pratique (historique-alignement.js).
if (typeof reglagesSelonNiveau === "function" && typeof niveauDePratique === "function") {
    coach.intervalle = reglagesSelonNiveau(niveauDePratique()).intervalle;
}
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
    // Version 37 : pendant les 5 secondes d'installation, le coach se tait.
    if (enInstallation()) {
        reinitialiserCoach(coach, secondes());
        return;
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

// Version 30 : on peut éteindre la caméra, et la rallumer sur la même page sans repayer.
let controleCamera = null;
let cameraPayee = false;
const texteAllumer = boutonCamera.textContent;

function eteindreCamera() {
    controleCamera.arreter();
    controleCamera = null;
    boutonCamera.textContent = texteAllumer;
    listeConseils.replaceChildren();
    statut.textContent = "The camera is off. You can turn it on again on this page without using more credits.";
    document.querySelector(".cadre-camera").classList.remove("allumee");
}

boutonCamera.addEventListener("click", async () => {
    if (controleCamera) {
        eteindreCamera();
        return;
    }
    boutonCamera.disabled = true;
    // Version 32 : le son « You're in frame » doit être préparé pendant le clic (iPhone).
    if (typeof preparerAudio === "function") preparerAudio();
    // Version 22 : la séance avec la caméra coûte des crédits (Premium : illimité).
    if (!cameraPayee && !(await verifierCreditsCamera())) {
        boutonCamera.disabled = false;
        return;
    }
    statut.textContent = "Please allow the camera. The first time, the AI model takes a moment to load…";
    try {
        const controle = await demarrerCorrection({
            video, calque,
            // postureEnCours() vient de seance.js : la caméra suit le flow.
            obtenirPosture: () => postureEnCours(),
            surResultats: recevoirResultats,
        });
        if (!cameraPayee && !(await payerSeanceCamera(controle, statut))) {
            boutonCamera.disabled = false;
            return;
        }
        cameraPayee = true;
        controleCamera = controle;
        boutonCamera.disabled = false;
        boutonCamera.textContent = "Turn off camera";
        const note = document.querySelector(".note-cout-camera");
        if (note) note.remove(); // déjà payé pour cette page
        document.querySelector(".cadre-camera").classList.add("allumee");
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = messageErreurCamera(erreur);
        boutonCamera.disabled = false;
    }
});

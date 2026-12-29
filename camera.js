// La page Alignment : la posture choisie dans la bibliothèque, et des conseils en direct.
// Toute la partie caméra et IA est dans correcteur.js.
import { demarrerCorrection, afficherConseils, verifierCreditsCamera, payerSeanceCamera, messageErreurCamera } from "./correcteur.js";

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

// Version 33 : la correction personnalisée. Le niveau règle la marge et le rythme du coach,
// et le défaut habituel de cette posture (s'il y en a un) est rappelé ici.
function afficherPointHabituel() {
    const zone = document.getElementById("point-habituel");
    if (typeof reglagesCorrection !== "function" || !postureChoisie.alignement) return;
    const reglages = reglagesCorrection(postureChoisie);
    coach.intervalle = reglages.intervalle;
    const morceaux = [];
    if (reglages.defaut) {
        morceaux.push("🎯 Your usual point here: " + lettreMinuscule(reglages.defaut.message) +
            " (" + reglages.defaut.fois + " of your last " + reglages.defaut.sur + " checks).");
    } else if (reglages.tendances && reglages.tendances.seances > 0) {
        morceaux.push("🎯 " + reglages.tendances.seances + (reglages.tendances.seances === 1 ? " earlier check" : " earlier checks") +
            " of this pose" + (reglages.tendances.derniereNote !== null ? ", last score " + reglages.tendances.derniereNote + "%" : "") + ".");
    }
    if (reglages.niveau) morceaux.push("Tips adapted to your level: " + reglages.niveau + ".");
    zone.textContent = morceaux.join(" ");
    zone.hidden = morceaux.length === 0;
}
afficherPointHabituel();
window.addEventListener("yogavela:alignement", afficherPointHabituel);

// Le bilan par IA (ia-alignement.js) : il reçoit les angles, seulement pendant une vérification.
// 28 décembre 2026 : ce que la télé reliée affiche (ecran-tele.js), du texte seulement.
window.etatPourTele = () => ({
    mode: "alignement",
    titre: "Alignment",
    posture: postureChoisie.id,
    vue: vueCameraPour(postureChoisie),
    details: postureChoisie.nomSanskrit,
    ...etatCameraPourTele(),
});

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

// 28 décembre 2026 : le guide vocal (guide-alignement.js) dit où se placer, comment se mettre
// dans la posture, puis les conseils pendant la tenue. Créé quand la caméra s'allume.
let guide = null;
let derniereCorrection = -Infinity;
window.addEventListener("yogavela:bilan-ia", (evenement) => {
    if (!guide) return;
    guide.enPause = evenement.detail.enCours;
    guide.derniereParole = performance.now() / 1000; // pas de phrase juste après le bilan
});

function recevoirResultats(resultats, angles, bilan) {
    const temps = performance.now() / 1000;
    bilanIA.recevoir(resultats, angles);
    if (voixActive && coachingActif && coachPermisParGuide(guide)) {
        const phrase = analyserPourCoach(coach, resultats, temps, voixOccupee());
        if (phrase) {
            parler(phrase);
            derniereCorrection = temps;
        }
    }
    if (guide && voixActive) {
        const placement = bilan && bilan.placement;
        const phraseGuide = avancerGuideAlignement(guide, {
            temps,
            visible: resultats !== null && !placement,
            conseilCourt: placement ? (TEXTES_CADRAGE_COURTS[placement] || null) : null,
            voixLibre: !voixOccupee() && temps - derniereCorrection > 4,
        });
        if (phraseGuide) parler(phraseGuide);
    }
    if (resultats === null) {
        statut.textContent = "Step back so your whole body is in the picture.";
        return;
    }
    afficherConseils(listeConseils, resultats);
    statut.textContent = texteEtat(resultats, bilan);
}

// try / catch : si une étape échoue, on affiche l'erreur au lieu de planter.
// Version 30 : on peut éteindre la caméra, et la rallumer sur la même page sans repayer.
let controleCamera = null;
let cameraPayee = false;
const texteAllumer = boutonCamera.textContent;

function eteindreCamera() {
    controleCamera.arreter();
    controleCamera = null;
    boutonCamera.textContent = texteAllumer;
    document.querySelector(".cadre-camera").classList.remove("allumee");
    listeConseils.replaceChildren();
    guide = null;
    statut.textContent = "The camera is off. You can turn it on again on this page without using more credits.";
    bilanIA.cameraEteinte();
}

// Audit du 27 décembre 2026 : la fin de l'essai sans compte éteint la caméra ; la rallumer
// demandera un compte (cameraPayee repasse à false).
window.addEventListener("yogavela:fin-essai-camera", () => {
    if (controleCamera) eteindreCamera();
    cameraPayee = false;
    statut.textContent = MESSAGE_FIN_ESSAI_CAMERA;
});

boutonCamera.addEventListener("click", async () => {
    if (controleCamera) {
        eteindreCamera();
        return;
    }
    boutonCamera.disabled = true;
    // Version 32 : le son « You're in frame » doit être préparé pendant le clic (iPhone).
    if (typeof preparerAudio === "function") preparerAudio();
    // Version 22 : une vérification à la caméra coûte des crédits (Premium : illimité).
    if (!cameraPayee && !(await verifierCreditsCamera())) {
        boutonCamera.disabled = false;
        return;
    }
    statut.textContent = "Please allow the camera. The first time, the AI model takes a moment to load…";
    try {
        const controle = await demarrerCorrection({
            video, calque,
            obtenirPosture: () => postureChoisie,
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
        // Audit du 27 décembre 2026 : éteinte, la vidéo est un petit cadre (le bouton reste visible)
        document.querySelector(".cadre-camera").classList.add("allumee");
        const note = document.querySelector(".note-cout-camera");
        if (note) note.remove(); // déjà payé pour cette page
        bilanIA.cameraPrete();
        // Le coach commence à compter à partir du moment où la caméra est allumée.
        reinitialiserCoach(coach, performance.now() / 1000);
        guide = creerGuideAlignement(postureChoisie, performance.now() / 1000);
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = messageErreurCamera(erreur);
        boutonCamera.disabled = false;
    }
});

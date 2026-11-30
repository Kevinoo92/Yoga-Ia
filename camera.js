// Affiche la caméra et dessine le squelette détecté par MediaPipe Pose.

// On importe MediaPipe depuis internet, en précisant la version exacte.
// Bonne pratique : une version fixe ne change pas sans prévenir.
import {
    PoseLandmarker,
    FilesetResolver,
    DrawingUtils,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";

const ADRESSE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const ADRESSE_MODELE =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const contexte = calque.getContext("2d");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");

let detecteur = null;      // le modèle MediaPipe, une fois chargé
let dernierTemps = -1;     // pour ne pas analyser deux fois la même image

// 1. Charger le modèle d'IA (une seule fois).
async function chargerDetecteur() {
    statut.textContent = "Chargement du modèle d'IA…";
    const fichiers = await FilesetResolver.forVisionTasks(ADRESSE_WASM);
    detecteur = await PoseLandmarker.createFromOptions(fichiers, {
        baseOptions: { modelAssetPath: ADRESSE_MODELE, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
    });
}

// 2. Allumer la caméra frontale.
async function allumerCamera() {
    const flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
    });
    video.srcObject = flux;
    await video.play();
    // Le calque prend exactement la taille de la vidéo.
    calque.width = video.videoWidth;
    calque.height = video.videoHeight;
}

// 3. Analyser chaque image de la vidéo et dessiner le squelette.
function analyserImage() {
    if (video.currentTime !== dernierTemps) {
        dernierTemps = video.currentTime;
        const resultat = detecteur.detectForVideo(video, performance.now());

        contexte.clearRect(0, 0, calque.width, calque.height);

        // resultat.landmarks contient une liste de 33 points par personne détectée.
        if (resultat.landmarks.length > 0) {
            const points = resultat.landmarks[0];
            const dessin = new DrawingUtils(contexte);
            dessin.drawConnectors(points, PoseLandmarker.POSE_CONNECTIONS, {
                color: "white",
                lineWidth: 4,
            });
            dessin.drawLandmarks(points, { color: "#c2703d", radius: 4 });
            statut.textContent = "Je te vois ! " + points.length + " points détectés.";
        } else {
            statut.textContent = "Recule pour que ton corps entier soit dans l'image.";
        }
    }
    // On recommence à la prochaine image.
    requestAnimationFrame(analyserImage);
}

// Quand on clique sur le bouton : on charge l'IA, on allume la caméra, on analyse.
// try / catch : si une étape échoue, on affiche l'erreur au lieu de planter.
boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    try {
        if (detecteur === null) {
            await chargerDetecteur();
        }
        statut.textContent = "Autorise l'accès à la caméra…";
        await allumerCamera();
        boutonCamera.hidden = true;
        analyserImage();
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oups, ça n'a pas marché : " + erreur.message;
        boutonCamera.disabled = false;
    }
});

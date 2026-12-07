// La caméra et l'IA, réunies dans un « module » réutilisable :
// la page Camera et la page Practice s'en servent toutes les deux.
// « export » rend une fonction utilisable par les fichiers qui l'importent.

// On importe MediaPipe depuis internet, en précisant la version exacte.
// Bonne pratique : une version fixe ne change pas sans prévenir.
import {
    PoseLandmarker,
    FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";

const ADRESSE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const ADRESSE_MODELE =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Les conseils sont envoyés toutes les 500 millisecondes,
// sinon le texte changerait trop vite pour être lu.
const INTERVALLE_CONSEILS = 500;

let detecteur = null; // le modèle MediaPipe, chargé une seule fois

async function chargerDetecteur() {
    if (detecteur !== null) return;
    const fichiers = await FilesetResolver.forVisionTasks(ADRESSE_WASM);
    detecteur = await PoseLandmarker.createFromOptions(fichiers, {
        baseOptions: { modelAssetPath: ADRESSE_MODELE, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
    });
}

async function allumerCamera(video, calque) {
    const flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
    });
    video.srcObject = flux;
    await video.play();
    calque.width = video.videoWidth;
    calque.height = video.videoHeight;
}

// Dessine le squelette (sans le visage) : articulations rouges si à corriger.
function dessinerSquelette(contexte, points, resultats) {
    const l = contexte.canvas.width, h = contexte.canvas.height;
    contexte.clearRect(0, 0, l, h);
    const aCorriger = new Set(
        resultats.filter((r) => r.statut === "a-corriger").map((r) => r.sommet));

    contexte.strokeStyle = "white";
    contexte.lineWidth = 4;
    for (const [debut, fin] of CONNEXIONS_CORPS) {
        const a = points[debut], b = points[fin];
        if (estVisible(a) && estVisible(b)) {
            contexte.beginPath();
            contexte.moveTo(a.x * l, a.y * h);
            contexte.lineTo(b.x * l, b.y * h);
            contexte.stroke();
        }
    }
    for (const nom in POINTS) {
        const index = POINTS[nom];
        const point = points[index];
        if (estVisible(point)) {
            contexte.fillStyle = aCorriger.has(index) ? "#e53935" : "#43a047";
            contexte.beginPath();
            contexte.arc(point.x * l, point.y * h, aCorriger.has(index) ? 9 : 6, 0, 2 * Math.PI);
            contexte.fill();
        }
    }
}

// Démarre la caméra et l'analyse.
// - obtenirPosture() : renvoie la posture à vérifier à cet instant
// - surResultats(resultats, angles) : reçoit les conseils (ou null si personne n'est visible)
//   et les angles du corps (mesuresCompletes, dans alignement.js)
export async function demarrerCorrection({ video, calque, obtenirPosture, surResultats }) {
    await chargerDetecteur();
    await allumerCamera(video, calque);
    const contexte = calque.getContext("2d");
    let dernierTemps = -1;
    let derniersConseils = 0;

    function analyserImage() {
        if (video.currentTime !== dernierTemps) {
            dernierTemps = video.currentTime;
            const resultat = detecteur.detectForVideo(video, performance.now());
            const maintenant = performance.now();
            const tempsDesConseils = maintenant - derniersConseils > INTERVALLE_CONSEILS;

            if (resultat.landmarks.length > 0) {
                const points = resultat.landmarks[0];
                const posture = obtenirPosture();
                // Certaines postures n'ont pas encore de règles : on dessine
                // quand même le squelette, sans conseils.
                const resultats = posture && posture.alignement
                    ? verifierPosture(points, posture, calque.width, calque.height)
                    : [];
                dessinerSquelette(contexte, points, resultats);
                if (tempsDesConseils) {
                    derniersConseils = maintenant;
                    // Les angles des deux côtés : seulement des nombres (pour le bilan par IA).
                    surResultats(resultats, mesuresCompletes(points, calque.width, calque.height));
                }
            } else {
                contexte.clearRect(0, 0, calque.width, calque.height);
                if (tempsDesConseils) {
                    derniersConseils = maintenant;
                    surResultats(null);
                }
            }
        }
        requestAnimationFrame(analyserImage);
    }
    analyserImage();
}

// Affiche une liste de conseils dans un élément <ul>.
const NOMS_MESURES = {
    genou: "Knee",
    hanche: "Hip",
    coude: "Elbow",
    epaule: "Shoulder",
    genouLePlusPlie: "Front knee",
    genouLePlusTendu: "Back knee",
};

export function afficherConseils(liste, resultats) {
    liste.replaceChildren(...resultats.map((r) => {
        const element = document.createElement("li");
        element.className = "conseil " + r.statut;
        const angle = r.angle === undefined ? "" : " (" + r.angle + "°)";
        element.textContent = NOMS_MESURES[r.regle.mesure] + angle + ": " + r.message;
        return element;
    }));
}

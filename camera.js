// Affiche la caméra, dessine le squelette détecté par MediaPipe Pose
// et donne des conseils d'alignement pour la posture choisie.

// On importe MediaPipe depuis internet, en précisant la version exacte.
// Bonne pratique : une version fixe ne change pas sans prévenir.
import {
    PoseLandmarker,
    FilesetResolver,
} from "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";

const ADRESSE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
const ADRESSE_MODELE =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Les conseils sont mis à jour toutes les 500 millisecondes,
// sinon le texte changerait trop vite pour être lu.
const INTERVALLE_CONSEILS = 500;

const video = document.getElementById("video");
const calque = document.getElementById("calque");
const contexte = calque.getContext("2d");
const statut = document.getElementById("statut");
const boutonCamera = document.getElementById("bouton-camera");
const choixPosture = document.getElementById("choix-posture");
const modele = document.getElementById("modele");
const listeConseils = document.getElementById("conseils");

let detecteur = null;        // le modèle MediaPipe, une fois chargé
let dernierTemps = -1;       // pour ne pas analyser deux fois la même image
let derniersConseils = 0;    // quand les conseils ont été affichés pour la dernière fois
let postureChoisie = null;

// --- Le choix de la posture ---

// Seules les postures qui ont des règles d'alignement peuvent être corrigées.
const POSTURES_CORRIGEABLES = POSTURES.filter((posture) => posture.alignement);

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

// --- La caméra et l'IA ---

async function chargerDetecteur() {
    statut.textContent = "Loading the AI model…";
    const fichiers = await FilesetResolver.forVisionTasks(ADRESSE_WASM);
    detecteur = await PoseLandmarker.createFromOptions(fichiers, {
        baseOptions: { modelAssetPath: ADRESSE_MODELE, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
    });
}

async function allumerCamera() {
    const flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
    });
    video.srcObject = flux;
    await video.play();
    calque.width = video.videoWidth;
    calque.height = video.videoHeight;
}

// --- Le dessin du squelette (sans le visage) ---

function dessinerSquelette(points, resultats) {
    const l = calque.width, h = calque.height;
    contexte.clearRect(0, 0, l, h);

    // Les articulations à corriger, repérées par leur numéro MediaPipe.
    const aCorriger = new Set(
        resultats.filter((r) => r.statut === "a-corriger").map((r) => r.sommet));

    // Les os, en blanc.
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

    // Les articulations : rouges si elles sont à corriger, vertes sinon.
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

// --- Les conseils ---

const NOMS_MESURES = {
    genou: "Knee",
    hanche: "Hip",
    coude: "Elbow",
    epaule: "Shoulder",
    genouLePlusPlie: "Front knee",
    genouLePlusTendu: "Back knee",
};

function afficherConseils(resultats) {
    listeConseils.replaceChildren();
    for (const r of resultats) {
        const element = document.createElement("li");
        element.className = "conseil " + r.statut;
        const angle = r.angle === undefined ? "" : " (" + r.angle + "°)";
        element.textContent = NOMS_MESURES[r.regle.mesure] + angle + " : " + r.message;
        listeConseils.append(element);
    }
}

// --- La boucle : chaque image de la vidéo est analysée ---

function analyserImage() {
    if (video.currentTime !== dernierTemps) {
        dernierTemps = video.currentTime;
        const resultat = detecteur.detectForVideo(video, performance.now());

        if (resultat.landmarks.length > 0) {
            const points = resultat.landmarks[0];
            const resultats = verifierPosture(points, postureChoisie, calque.width, calque.height);
            dessinerSquelette(points, resultats);

            const maintenant = performance.now();
            if (maintenant - derniersConseils > INTERVALLE_CONSEILS) {
                derniersConseils = maintenant;
                afficherConseils(resultats);
                const tousBons = resultats.every((r) => r.statut === "ok");
                statut.textContent = tousBons ? "Great pose! 🎉" : "Follow the tips below.";
            }
        } else {
            contexte.clearRect(0, 0, calque.width, calque.height);
            statut.textContent = "Step back so your whole body is in the picture.";
        }
    }
    requestAnimationFrame(analyserImage);
}

// try / catch : si une étape échoue, on affiche l'erreur au lieu de planter.
boutonCamera.addEventListener("click", async () => {
    boutonCamera.disabled = true;
    try {
        if (detecteur === null) {
            await chargerDetecteur();
        }
        statut.textContent = "Please allow camera access…";
        await allumerCamera();
        boutonCamera.hidden = true;
        analyserImage();
    } catch (erreur) {
        console.error(erreur);
        statut.textContent = "Oops, something went wrong: " + erreur.message;
        boutonCamera.disabled = false;
    }
});

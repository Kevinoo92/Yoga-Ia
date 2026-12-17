// La caméra et l'IA, réunies dans un « module » réutilisable :
// la page Camera et la page Practice s'en servent toutes les deux.
// « export » rend une fonction utilisable par les fichiers qui l'importent.

// On importe MediaPipe depuis internet, en précisant la version exacte.
// Bonne pratique : une version fixe ne change pas sans prévenir.
// Version 30 : seulement au moment d'allumer la caméra (import() au lieu d'un import en haut).
// Avant, tout le fichier attendait ce téléchargement : sur une connexion lente ou sans
// internet, le bouton « Turn on camera » ne répondait pas, sans rien dire.
const ADRESSE_MEDIAPIPE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";

const ADRESSE_WASM = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm";
// Version 21 : le modèle « full », plus précis que « lite » (un peu plus lourd à
// télécharger, gardé ensuite par le navigateur). Si l'appareil n'y arrive pas, on
// revient au modèle « lite ».
const ADRESSE_MODELE =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task";
const ADRESSE_MODELE_LEGER =
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task";

// Les conseils sont envoyés toutes les 500 millisecondes,
// sinon le texte changerait trop vite pour être lu.
const INTERVALLE_CONSEILS = 500;

let detecteur = null; // le modèle MediaPipe, chargé une seule fois

async function chargerDetecteur() {
    if (detecteur !== null) return;
    const { PoseLandmarker, FilesetResolver } = await import(ADRESSE_MEDIAPIPE);
    const fichiers = await FilesetResolver.forVisionTasks(ADRESSE_WASM);
    const options = (adresse) => ({
        baseOptions: { modelAssetPath: adresse, delegate: "GPU" },
        runningMode: "VIDEO",
        numPoses: 1,
        // On ignore une personne vue trop vaguement (moins de fausses mesures).
        minPoseDetectionConfidence: 0.6,
        minPosePresenceConfidence: 0.6,
        minTrackingConfidence: 0.6,
    });
    try {
        detecteur = await PoseLandmarker.createFromOptions(fichiers, options(ADRESSE_MODELE));
    } catch (erreur) {
        console.warn("Full pose model unavailable, using the lite one.", erreur);
        detecteur = await PoseLandmarker.createFromOptions(fichiers, options(ADRESSE_MODELE_LEGER));
    }
}

function eteindreVideo(video) {
    if (video.srcObject) video.srcObject.getTracks().forEach((piste) => piste.stop());
    video.srcObject = null;
}

// Une erreur de caméra en phrase simple (version 30) : avant, on lisait « Permission denied ».
export function messageErreurCamera(erreur) {
    const nom = (erreur && erreur.name) || "";
    if (nom === "NotAllowedError" || nom === "SecurityError") {
        return "The camera is blocked. Allow it for YogaVela in your browser or phone settings, then try again. No credits were used.";
    }
    if (nom === "NotFoundError" || nom === "OverconstrainedError") return "No camera was found on this device. No credits were used.";
    if (nom === "NotReadableError" || nom === "AbortError") return "Another app is using the camera. Close it, then try again. No credits were used.";
    if (nom === "ModeleIndisponible") return "The pose detector couldn't load. Check your internet connection, then try again. No credits were used.";
    if (nom === "SansCamera") return "This browser can't use the camera here. Try Safari or Chrome. No credits were used.";
    return "The camera couldn't start. Please try again. No credits were used.";
}

async function allumerCamera(video, calque) {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw Object.assign(new Error("getUserMedia missing"), { name: "SansCamera" });
    }
    const flux = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: 640, height: 480 },
        audio: false,
    });
    video.srcObject = flux;
    await video.play();
    calque.width = video.videoWidth;
    calque.height = video.videoHeight;
}

// Les couleurs du squelette viennent des variables CSS (style.css), comme le reste de l'appli.
function couleurCss(nom) {
    return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
}

// Dessine le squelette (sans le visage) : articulations rouges si à corriger,
// orange si « presque », vertes sinon.
function dessinerSquelette(contexte, points, resultats) {
    const l = contexte.canvas.width, h = contexte.canvas.height;
    contexte.clearRect(0, 0, l, h);
    const aCorriger = new Set(
        resultats.filter((r) => r.statut === "a-corriger").map((r) => r.sommet));
    const presque = new Set(
        resultats.filter((r) => r.statut === "presque").map((r) => r.sommet));
    const couleurs = {
        trait: couleurCss("--couleur-squelette"),
        ok: couleurCss("--couleur-squelette-ok"),
        presque: couleurCss("--couleur-squelette-presque"),
        erreur: couleurCss("--couleur-squelette-erreur"),
    };

    contexte.strokeStyle = couleurs.trait;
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
            const etat = aCorriger.has(index) ? "erreur" : presque.has(index) ? "presque" : "ok";
            contexte.fillStyle = couleurs[etat];
            contexte.beginPath();
            contexte.arc(point.x * l, point.y * h, etat === "ok" ? 6 : 9, 0, 2 * Math.PI);
            contexte.fill();
        }
    }
}

// Démarre la caméra et l'analyse.
// - obtenirPosture() : renvoie la posture à vérifier à cet instant
// - surResultats(resultats, angles, bilan) : reçoit les conseils (ou null si personne n'est
//   visible), les angles du corps (mesuresCompletes, dans alignement.js) et le bilan
//   { note, placement } (version 21 : la note de 0 à 100, ou le conseil pour se placer)
export async function demarrerCorrection({ video, calque, obtenirPosture, surResultats }) {
    // Version 30 : la caméra d'abord (la question du navigateur arrive tout de suite), puis
    // le modèle, qui peut être long à télécharger la première fois.
    await allumerCamera(video, calque);
    try {
        await chargerDetecteur();
    } catch (erreur) {
        eteindreVideo(video);
        throw Object.assign(new Error("The pose detector couldn't load."), { name: "ModeleIndisponible", cause: erreur });
    }
    const contexte = calque.getContext("2d");
    let dernierTemps = -1;
    let derniersConseils = 0;
    let arrete = false;
    const lisser = creerLisseur(); // des mesures plus stables (alignement.js)

    function analyserImage() {
        if (arrete) return;
        if (video.currentTime !== dernierTemps) {
            dernierTemps = video.currentTime;
            const resultat = detecteur.detectForVideo(video, performance.now());
            const maintenant = performance.now();
            const tempsDesConseils = maintenant - derniersConseils > INTERVALLE_CONSEILS;

            if (resultat.landmarks.length > 0) {
                const points = lisser(resultat.landmarks[0], maintenant / 1000);
                const posture = obtenirPosture();
                // Certaines postures n'ont pas encore de règles : on dessine
                // quand même le squelette, sans conseils.
                const bilan = analyserAlignement(points, posture, calque.width, calque.height);
                dessinerSquelette(contexte, points, bilan.resultats);
                if (tempsDesConseils) {
                    derniersConseils = maintenant;
                    // Les angles des deux côtés : seulement des nombres (pour le bilan par IA).
                    surResultats(bilan.resultats, mesuresCompletes(points, calque.width, calque.height),
                        { note: bilan.note, placement: bilan.placement });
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
    // Version 22 : on peut éteindre la caméra (par exemple s'il manque des crédits).
    return {
        arreter() {
            arrete = true;
            eteindreVideo(video);
            contexte.clearRect(0, 0, calque.width, calque.height);
        },
    };
}

// Version 22 : la caméra coûte des crédits (credits.js). Avant d'allumer : un premier
// contrôle (sans rien dépenser). Renvoie true si on peut continuer.
export async function verifierCreditsCamera() {
    if (typeof payerCamera !== "function") return true;
    const profil = await utilisateurConnecte();
    if (!profil) {
        ouvrirOffres({ action: "camera", message: "Create a free account to try the camera coach: " + CREDITS_BIENVENUE + " credits are on us." });
        return false;
    }
    const etat = await lireEtatCredits();
    if (etat && !peutPayer(etat, "camera")) {
        ouvrirOffres({ action: "camera", message: messageManqueCredits("camera", etat) });
        return false;
    }
    return true;
}

// Une fois la caméra allumée : on paie la séance. Si ça échoue, on éteint la caméra.
export async function payerSeanceCamera(controle, statut) {
    if (typeof payerCamera !== "function") return true;
    const paiement = await payerCamera();
    if (paiement.ok) return true;
    controle.arreter();
    statut.textContent = paiement.message;
    if (paiement.raison !== "reseau") ouvrirOffres({ action: "camera", message: paiement.message });
    return false;
}

// Affiche une liste de conseils dans un élément <ul>.
const NOMS_MESURES = {
    genou: "Knee",
    hanche: "Hip",
    coude: "Elbow",
    epaule: "Shoulder",
    genouLePlusPlie: "Front knee",
    genouLePlusTendu: "Back knee",
    buste: "Back",
    brasHorizontaux: "Arms",
    brasVerticaux: "Arms",
    tibiaAvant: "Front shin",
    epaulesNiveau: "Shoulders",
    hanchesNiveau: "Hips",
    placement: "Camera",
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

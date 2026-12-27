// Le banc d'essai de la caméra (27 décembre 2026, développement seulement).
// Il utilise EXACTEMENT les mêmes règles que l'appli (alignement.js, coach.js, donnees.js) et le
// même modèle MediaPipe que correcteur.js, pour mesurer ce que la caméra voit vraiment.
//
// Trois usages :
// 1. Webcam : on voit en direct le squelette, chaque règle, la note et les phrases du coach.
// 2. Enregistrer : 5 s de compte à rebours, puis 12 s de vidéo, téléchargée avec un nom qui dit
//    la posture, la prise (bien faite ou avec une erreur) et la vue. À ranger dans banc/videos/.
// 3. Rejouer : une vidéo enregistrée passe dans les mêmes règles, image par image.
//    window.analyserVideo(adresse, idPosture) renvoie un rapport en chiffres (pour les essais
//    automatiques, scripts/banc-camera.js).
import { dessinerSquelette } from "../correcteur.js";

const ADRESSE_MEDIAPIPE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21";
const ADRESSE_WASM = ADRESSE_MEDIAPIPE + "/wasm";
const MODELES = {
    full: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/pose_landmarker_full.task",
    lite: "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
};
const DUREE_PRISE = 12;      // secondes enregistrées
const COMPTE_A_REBOURS = 5;  // le temps d'aller se placer

const parametres = new URLSearchParams(location.search);
const $ = (id) => document.getElementById(id);
const lecteur = $("banc-lecteur");
const calque = $("banc-calque");
const contexte = calque.getContext("2d");
const choixPosture = $("banc-posture");
const etat = $("banc-etat");

// --- Le modèle : le même que l'appli (« full », sinon « lite »), sur la carte graphique sinon le processeur ---
let detecteur = null;
let tempsModele = 0; // MediaPipe veut des temps toujours croissants
async function chargerDetecteur() {
    if (detecteur) return detecteur;
    const { PoseLandmarker, FilesetResolver } = await import(ADRESSE_MEDIAPIPE);
    const fichiers = await FilesetResolver.forVisionTasks(ADRESSE_WASM);
    const modele = MODELES[parametres.get("modele")] || MODELES.full;
    const options = (delegate) => ({
        baseOptions: { modelAssetPath: modele, delegate },
        runningMode: "VIDEO", numPoses: 1,
        minPoseDetectionConfidence: 0.6, minPosePresenceConfidence: 0.6, minTrackingConfidence: 0.6,
    });
    // ?delegate=CPU : pour les essais automatiques (Chrome sans fenêtre n'a pas de carte graphique).
    if (parametres.get("delegate") === "CPU") detecteur = await PoseLandmarker.createFromOptions(fichiers, options("CPU"));
    else {
        try {
            detecteur = await PoseLandmarker.createFromOptions(fichiers, options("GPU"));
        } catch {
            detecteur = await PoseLandmarker.createFromOptions(fichiers, options("CPU"));
        }
    }
    return detecteur;
}

// --- Les postures qui ont des règles ---
const posturesVerifiables = POSTURES.filter((p) => Array.isArray(p.alignement) && p.alignement.length > 0);
for (const posture of posturesVerifiables) {
    const option = document.createElement("option");
    option.value = posture.id;
    option.textContent = posture.nom + (vueCameraPour(posture) === "face" ? " (front)" : " (side)");
    choixPosture.append(option);
}
if (parametres.get("posture")) choixPosture.value = parametres.get("posture");
const postureChoisie = () => trouverPosture(choixPosture.value);
choixPosture.addEventListener("change", () => {
    $("banc-vue").value = vueCameraPour(postureChoisie());
    nouvelleAnalyse();
});
$("banc-vue").value = vueCameraPour(postureChoisie());
$("banc-zone-erreur").hidden = true;
$("banc-prise").addEventListener("change", () => { $("banc-zone-erreur").hidden = $("banc-prise").value !== "erreur"; });

// --- Une analyse : les mêmes étapes que correcteur.js, plus un rapport en chiffres ---
let analyse = null;
function nouvelleAnalyse() {
    analyse = {
        lisser: creerLisseur(),
        coach: creerCoach(0),
        rapport: { posture: choixPosture.value, images: 0, detectees: 0, placements: {}, notes: [], regles: {}, coach: [] },
    };
    $("banc-coach").replaceChildren();
}
nouvelleAnalyse();

function texteCible(regle) {
    return regle.mesure === "placement" ? "" : Math.round(regle.min) + "–" + Math.round(regle.max) + "°";
}

function afficher(bilan) {
    $("banc-score").textContent = bilan && bilan.note !== null ? bilan.note : "–";
    $("banc-placement").textContent = bilan && bilan.placement ? bilan.placement : "";
    const lignes = (bilan ? bilan.resultats : []).filter((r) => r.regle.mesure !== "placement").map((r) => {
        const ligne = document.createElement("tr");
        for (const [texte, classe] of [[r.regle.mesure, ""], [r.angle === undefined ? "–" : Math.round(r.angle) + "°", ""],
            [texteCible(r.regle), ""], [r.statut + (r.statut === "a-corriger" ? " · " + r.message : ""), r.statut]]) {
            const cellule = document.createElement("td");
            cellule.textContent = texte;
            if (classe) cellule.className = classe;
            ligne.append(cellule);
        }
        return ligne;
    });
    $("banc-regles").replaceChildren(...lignes);
}

// Une image : détection, lissage, règles, coach. « temps » en secondes (celui de la vidéo).
function analyserImage(temps) {
    const r = analyse.rapport;
    if (calque.width !== lecteur.videoWidth) { calque.width = lecteur.videoWidth; calque.height = lecteur.videoHeight; }
    tempsModele = Math.max(tempsModele + 1, performance.now());
    const resultat = detecteur.detectForVideo(lecteur, tempsModele);
    r.images++;
    let bilan = null;
    if (resultat.landmarks.length > 0) {
        r.detectees++;
        const points = analyse.lisser(resultat.landmarks[0], temps);
        bilan = analyserAlignement(points, postureChoisie(), calque.width, calque.height);
        dessinerSquelette(contexte, points, bilan.resultats);
        if (bilan.placement) r.placements[bilan.placement] = (r.placements[bilan.placement] || 0) + 1;
        if (bilan.note !== null) r.notes.push(bilan.note);
        for (const res of bilan.resultats) {
            if (res.regle.mesure === "placement") continue;
            const cle = res.regle.mesure;
            const regle = r.regles[cle] || (r.regles[cle] = { cible: texteCible(res.regle), statuts: {}, angles: [] });
            regle.statuts[res.statut] = (regle.statuts[res.statut] || 0) + 1;
            if (res.angle !== undefined) regle.angles.push(Math.round(res.angle));
        }
    } else {
        contexte.clearRect(0, 0, calque.width, calque.height);
    }
    const phrase = analyserPourCoach(analyse.coach, bilan ? bilan.resultats : null, temps, false);
    if (phrase) {
        r.coach.push({ temps: Math.round(temps * 10) / 10, phrase });
        const element = document.createElement("li");
        element.textContent = temps.toFixed(1) + " s · " + phrase;
        $("banc-coach").append(element);
    }
    afficher(bilan);
}

// --- 1. La webcam ---
let flux = null;
let enDirect = false;
$("banc-webcam").addEventListener("click", async () => {
    try {
        etat.textContent = "Loading the camera and the pose model…";
        flux = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user", width: 640, height: 480 }, audio: false });
        lecteur.srcObject = flux;
        await lecteur.play();
        await chargerDetecteur();
        nouvelleAnalyse();
        enDirect = true;
        $("banc-enregistrer").disabled = false;
        etat.textContent = "Live. Step back until your whole body is in view.";
        const depart = performance.now();
        const boucle = () => {
            if (!enDirect) return;
            analyserImage((performance.now() - depart) / 1000);
            requestAnimationFrame(boucle);
        };
        boucle();
    } catch (erreur) {
        console.error(erreur);
        etat.textContent = "The camera or the model couldn't start: " + erreur.name;
    }
});

// --- 2. Enregistrer une prise ---
function nomDeFichier(extension) {
    const prise = $("banc-prise").value === "erreur"
        ? "erreur-" + ($("banc-erreur").value.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "autre")
        : "bien";
    const heure = new Date().toISOString().slice(0, 19).replace(/[-:T]/g, "");
    return choixPosture.value + "__" + prise + "__" + $("banc-vue").value + "__" + heure + "." + extension;
}

$("banc-enregistrer").addEventListener("click", async () => {
    if (!flux) return;
    const bouton = $("banc-enregistrer");
    bouton.disabled = true;
    const compte = $("banc-compte");
    compte.hidden = false;
    for (let i = COMPTE_A_REBOURS; i > 0; i--) {
        compte.textContent = i;
        await new Promise((fin) => setTimeout(fin, 1000));
    }
    compte.textContent = "●";
    const type = ["video/webm;codecs=vp9", "video/webm", "video/mp4"].find((t) => MediaRecorder.isTypeSupported(t));
    const enregistreur = new MediaRecorder(flux, { mimeType: type, videoBitsPerSecond: 2_500_000 });
    const morceaux = [];
    enregistreur.ondataavailable = (e) => e.data.size && morceaux.push(e.data);
    enregistreur.onstop = () => {
        const extension = type.includes("mp4") ? "mp4" : "webm";
        const lien = document.createElement("a");
        lien.href = URL.createObjectURL(new Blob(morceaux, { type }));
        lien.download = nomDeFichier(extension);
        lien.click();
        compte.hidden = true;
        bouton.disabled = false;
        etat.textContent = "Saved to your Downloads: " + lien.download;
    };
    enregistreur.start();
    etat.textContent = "Recording… hold the pose.";
    setTimeout(() => enregistreur.stop(), DUREE_PRISE * 1000);
});

// --- 3. Rejouer une vidéo, image par image ---
function mediane(liste) {
    if (!liste.length) return null;
    const triee = [...liste].sort((a, b) => a - b);
    return triee[Math.floor(triee.length / 2)];
}

function resumerRapport(r) {
    const regles = {};
    for (const [cle, v] of Object.entries(r.regles)) {
        const total = Object.values(v.statuts).reduce((a, b) => a + b, 0);
        regles[cle] = {
            cible: v.cible,
            angleMedian: mediane(v.angles),
            parts: Object.fromEntries(Object.entries(v.statuts).map(([s, n]) => [s, Math.round((n * 100) / total)])),
        };
    }
    return {
        posture: r.posture, images: r.images,
        detection: r.images ? Math.round((r.detectees * 100) / r.images) : 0,
        noteMediane: mediane(r.notes), placements: r.placements, regles, coach: r.coach,
    };
}

window.analyserVideo = async function analyserVideo(adresse, idPosture) {
    enDirect = false;
    if (flux) { flux.getTracks().forEach((p) => p.stop()); flux = null; }
    if (idPosture) choixPosture.value = idPosture;
    await chargerDetecteur();
    nouvelleAnalyse();
    lecteur.srcObject = null;
    lecteur.src = adresse;
    lecteur.muted = true;
    await new Promise((ok, ko) => { lecteur.onloadeddata = ok; lecteur.onerror = () => ko(new Error("video")); });
    etat.textContent = "Replaying " + adresse.split("/").pop() + "…";
    await new Promise((fin) => {
        const surImage = (_maintenant, infos) => {
            analyserImage(infos.mediaTime);
            if (!lecteur.ended) lecteur.requestVideoFrameCallback(surImage);
        };
        lecteur.requestVideoFrameCallback(surImage);
        lecteur.onended = fin;
        lecteur.play();
    });
    const rapport = resumerRapport(analyse.rapport);
    etat.textContent = "Done: detection " + rapport.detection + " %, median score " + rapport.noteMediane;
    return rapport;
};

$("banc-fichier").addEventListener("change", async (e) => {
    const fichier = e.target.files[0];
    if (!fichier) return;
    // Le nom du fichier dit la posture (posture__prise__vue__heure.webm).
    const id = fichier.name.split("__")[0];
    if (trouverPosture(id)) choixPosture.value = id;
    const rapport = await window.analyserVideo(URL.createObjectURL(fichier), choixPosture.value);
    console.log(rapport);
});

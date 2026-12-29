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
    // Le cadre éteint reprend sa forme habituelle (version 39).
    const cadre = video.closest(".cadre-camera");
    if (cadre) cadre.style.removeProperty("--ratio-camera");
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
    ajusterCadre(video, calque);
}

// Version 39 : le calque du squelette et le cadre prennent la forme de l'image. Un iPhone
// tenu droit filme en hauteur (480 × 640), et l'image tourne avec le téléphone.
function ajusterCadre(video, calque) {
    const { videoWidth: largeur, videoHeight: hauteur } = video;
    if (!largeur || !hauteur) return;
    if (calque.width !== largeur) calque.width = largeur;
    if (calque.height !== hauteur) calque.height = hauteur;
    const cadre = calque.closest(".cadre-camera");
    if (cadre) cadre.style.setProperty("--ratio-camera", ratioCamera(largeur, hauteur));
}

// Les couleurs du squelette viennent des variables CSS (style.css), comme le reste de l'appli.
function couleurCss(nom) {
    return getComputedStyle(document.documentElement).getPropertyValue(nom).trim();
}

// Dessine le squelette (sans le visage) : articulations rouges si à corriger,
// orange si « presque », vertes sinon.
export function dessinerSquelette(contexte, points, resultats) {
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
    }    dessinerGuides(contexte, guidesVisuels(resultats, points, l, h), l, h, couleurs);
}

// 27 décembre 2026 : la correction visuelle. Pour chaque règle à corriger (2 au plus) :
// le membre tel qu'il est, en couleur ; le membre tel qu'il devrait être, en pointillés ;
// et une flèche courbe qui montre le geste. Pour les épaules ou les hanches pas à niveau :
// la ligne horizontale à viser. Tout est dessiné deux fois (contour sombre, puis couleur),
// pour rester lisible sur n'importe quelle vidéo.
function dessinerGuides(contexte, guides, l, h, couleurs) {
    if (!guides.length) return;
    const ideal = couleurCss("--couleur-guide-ideal");
    const fleche = couleurCss("--couleur-guide-fleche");
    const contour = couleurCss("--couleur-guide-contour");
    const px = (p) => [p.x * l, p.y * h];
    const trait = (de, a, couleur, epaisseur, pointilles = []) => {
        for (const [c, e] of [[contour, epaisseur + 3], [couleur, epaisseur]]) {
            contexte.strokeStyle = c;
            contexte.lineWidth = e;
            contexte.setLineDash(pointilles);
            contexte.beginPath();
            contexte.moveTo(...px(de));
            contexte.lineTo(...px(a));
            contexte.stroke();
        }
        contexte.setLineDash([]);
    };
    contexte.save();
    contexte.lineCap = "round";
    for (const { statut, guide } of guides) {
        const couleurMembre = statut === "a-corriger" ? couleurs.erreur : couleurs.presque;
        if (guide.type === "niveau") {
            trait(guide.a, guide.b, couleurMembre, 6);
            const marge = Math.abs(guide.b.x - guide.a.x) * 0.25;
            const gauche = { x: Math.min(guide.idealA.x, guide.idealB.x) - marge, y: guide.idealA.y };
            const droite = { x: Math.max(guide.idealA.x, guide.idealB.x) + marge, y: guide.idealA.y };
            trait(gauche, droite, ideal, 4, [10, 8]);
            continue;
        }
        const [sx, sy] = px(guide.sommet), [ax, ay] = px(guide.actuel), [ix, iy] = px(guide.ideal);
        trait(guide.sommet, guide.actuel, couleurMembre, 7);
        trait(guide.sommet, guide.ideal, ideal, 5, [12, 9]);
        // Le bout idéal : un rond vide, comme une cible.
        for (const [c, e] of [[contour, 6], [ideal, 3]]) {
            contexte.strokeStyle = c;
            contexte.lineWidth = e;
            contexte.beginPath();
            contexte.arc(ix, iy, 11, 0, 2 * Math.PI);
            contexte.stroke();
        }
        // La flèche courbe, du membre actuel vers le membre idéal, autour du sommet.
        const rayon = Math.hypot(ax - sx, ay - sy) * 0.6;
        const debut = Math.atan2(ay - sy, ax - sx);
        let ecart = Math.atan2(iy - sy, ix - sx) - debut;
        if (ecart > Math.PI) ecart -= 2 * Math.PI;
        if (ecart < -Math.PI) ecart += 2 * Math.PI;
        if (Math.abs(ecart) < 0.08 || rayon < 20) continue; // trop petit pour une flèche lisible
        const fin = debut + ecart * 0.85;
        const sensHoraire = ecart < 0;
        for (const [c, e] of [[contour, 7], [fleche, 4]]) {
            contexte.strokeStyle = c;
            contexte.lineWidth = e;
            contexte.beginPath();
            contexte.arc(sx, sy, rayon, debut, fin, sensHoraire);
            contexte.stroke();
        }
        // La pointe, tangente à l'arc.
        const px2 = sx + rayon * Math.cos(fin), py2 = sy + rayon * Math.sin(fin);
        const tangente = fin + (sensHoraire ? -Math.PI / 2 : Math.PI / 2);
        const taille = 16;
        const pointe = [[px2 + taille * Math.cos(tangente), py2 + taille * Math.sin(tangente)],
            [px2 + taille * 0.6 * Math.cos(tangente + 2.3), py2 + taille * 0.6 * Math.sin(tangente + 2.3)],
            [px2 + taille * 0.6 * Math.cos(tangente - 2.3), py2 + taille * 0.6 * Math.sin(tangente - 2.3)]];
        for (const [c, e] of [[contour, 3], [fleche, 0]]) {
            contexte.fillStyle = c === contour ? contour : fleche;
            contexte.beginPath();
            contexte.moveTo(...pointe[0]);
            contexte.lineTo(...pointe[1]);
            contexte.lineTo(...pointe[2]);
            contexte.closePath();
            if (e) { contexte.strokeStyle = contour; contexte.lineWidth = e; contexte.stroke(); }
            contexte.fill();
        }
    }
    contexte.restore();
}

// Version 33 : les réglages de la correction (niveau, défaut habituel) d'une posture,
// recalculés seulement quand la posture change ou quand une nouvelle trace est gardée.
function creerCacheReglages() {
    let cle = null;
    let reglages = {};
    return function reglagesPour(posture) {
        if (typeof reglagesCorrection !== "function" || !posture) return {};
        const nouvelleCle = posture.id + "|" + versionHistoriqueAlignement;
        if (nouvelleCle !== cle) {
            cle = nouvelleCle;
            reglages = reglagesCorrection(posture);
        }
        return reglages;
    };
}

// Version 32 : les points du corps qui manquent clignotent en orange (deux fois par
// seconde ; fixes si la personne préfère moins d'animations).
const MOUVEMENT_REDUIT = window.matchMedia("(prefers-reduced-motion: reduce)");

function dessinerPointsManquants(contexte, manquants, maintenant) {
    if (manquants.length === 0) return;
    const l = contexte.canvas.width, h = contexte.canvas.height;
    const opacite = MOUVEMENT_REDUIT.matches ? 1 : 0.25 + 0.75 * (0.5 + 0.5 * Math.sin(maintenant / 1000 * 4 * Math.PI));
    contexte.save();
    contexte.globalAlpha = opacite;
    contexte.fillStyle = couleurCss("--couleur-squelette-presque");
    contexte.strokeStyle = couleurCss("--couleur-squelette");
    contexte.lineWidth = 3;
    for (const point of manquants) {
        contexte.beginPath();
        contexte.arc(point.x * l, point.y * h, 12, 0, 2 * Math.PI);
        contexte.fill();
        contexte.stroke();
    }
    contexte.restore();
}

// Version 32 : la lumière de la pièce, mesurée une fois par seconde sur une toute
// petite copie de l'image (32 × 24 points). Rien ne quitte l'appareil.
function creerMesureLumiere(video) {
    const petit = document.createElement("canvas");
    petit.width = 32;
    petit.height = 24;
    const ctx = petit.getContext("2d", { willReadFrequently: true });
    let derniere = -Infinity;
    let estSombre = false;
    return {
        sombre(maintenant) {
            if (maintenant - derniere < 1000 || !ctx || video.readyState < 2) return estSombre;
            derniere = maintenant;
            try {
                ctx.drawImage(video, 0, 0, petit.width, petit.height);
                estSombre = manqueDeLumiere(luminositeMoyenne(ctx.getImageData(0, 0, petit.width, petit.height).data));
            } catch {
                estSombre = false;
            }
            return estSombre;
        },
    };
}

// Version 32 (idée de Kevin) : le cadre de la vidéo devient vert quand tout le corps
// est visible, orange s'il en manque une partie, rouge si personne n'est visible,
// avec une pastille courte en haut (« Whole body in view », « Show your feet »…).
// Le texte complet reste dans la ligne d'état (lue par les lecteurs d'écran).
function creerAffichageCadrage(calque) {
    const cadre = calque.closest(".cadre-camera");
    if (!cadre) return { mettreAJour() {}, retirer() {} };
    const pastille = document.createElement("p");
    pastille.className = "pastille-cadrage";
    pastille.setAttribute("aria-hidden", "true");
    cadre.append(pastille);
    const suivre = creerSuiviCadrage();
    const vus = {};
    let affichee = null;
    let derniereAnnonce = -Infinity;
    return {
        mettreAJour(etat, temps) {
            const cle = etat.etat + "|" + etat.texte;
            vus[cle] = etat;
            const cleStable = suivre(cle, temps);
            if (cleStable === affichee) return;
            const precedent = affichee ? vus[affichee] : null;
            affichee = cleStable;
            const stable = vus[cleStable];
            cadre.dataset.cadrage = stable.etat;
            pastille.textContent = (stable.etat === "visible" ? "✓ " : stable.etat === "partiel" ? "⚠️ " : "") + stable.texte;
            // Quand on passe au vert : un petit son, la voix « You're in frame » (si elle est
            // allumée et libre) et, sur téléphone, une petite vibration.
            if (doitAnnoncerCadrage(precedent && precedent.etat, stable.etat, temps, derniereAnnonce)) {
                derniereAnnonce = temps;
                if (typeof jouerSignalCadrage === "function") jouerSignalCadrage();
                if (typeof parler === "function" && typeof voixActive !== "undefined" && voixActive &&
                    !(typeof voixOccupee === "function" && voixOccupee())) {
                    parler("You're in frame");
                }
                if (typeof navigator.vibrate === "function" && window.matchMedia("(pointer: coarse)").matches) {
                    navigator.vibrate(40);
                }
            }
        },
        retirer() {
            delete cadre.dataset.cadrage;
            pastille.remove();
        },
    };
}

// Démarre la caméra et l'analyse.
// - obtenirPosture() : renvoie la posture à vérifier à cet instant
// - surResultats(resultats, angles, bilan) : reçoit les conseils (ou null si personne n'est
//   visible), les angles du corps (mesuresCompletes, dans alignement.js) et le bilan
//   { note, placement } (version 21 : la note de 0 à 100, ou le conseil pour se placer)
// - enregistrer() : facultatif (version 35), faux quand la mesure ne doit pas aller dans
//   l'historique (par exemple pendant qu'on s'installe dans la posture)
export async function demarrerCorrection({ video, calque, obtenirPosture, surResultats, enregistrer = () => true }) {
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
    const cadrage = creerAffichageCadrage(calque);
    const lumiere = creerMesureLumiere(video);
    // Version 33 : la correction personnalisée (historique-alignement.js) : chaque tenue
    // laisse une trace en chiffres, et la correction suit le niveau et le défaut habituel.
    const enregistreur = typeof creerEnregistreurAlignement === "function" ? creerEnregistreurAlignement() : null;
    const reglagesPour = creerCacheReglages();
    const quandOnQuitte = () => enregistreur && enregistreur.terminer();
    window.addEventListener("pagehide", quandOnQuitte);
    // Version 39 : le téléphone tourné pendant la vérification, et le retour après un appel
    // ou un passage par une autre appli (l'iPhone met alors la vidéo en pause).
    const quandLaTailleChange = () => ajusterCadre(video, calque);
    const quandOnRevient = () => {
        if (!arrete && document.visibilityState === "visible" && video.srcObject && video.paused) {
            video.play().catch(() => { /* la personne peut rallumer la caméra elle-même */ });
        }
    };
    video.addEventListener("resize", quandLaTailleChange);
    document.addEventListener("visibilitychange", quandOnRevient);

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
                const bilan = analyserAlignement(points, posture, calque.width, calque.height, reglagesPour(posture));
                dessinerSquelette(contexte, points, bilan.resultats);
                if (typeof liaisonTele !== "undefined") liaisonTele.squelette(points, bilan.resultats, calque.width, calque.height);
                const etatCadrage = cadrageCourt(points, calque.width, calque.height, lumiere.sombre(maintenant));
                // Version 32 : les points du corps qui manquent clignotent.
                if (etatCadrage.etat === "partiel") dessinerPointsManquants(contexte, pointsManquants(points), maintenant);
                cadrage.mettreAJour(etatCadrage, maintenant / 1000);
                if (tempsDesConseils) {
                    derniersConseils = maintenant;
                    if (enregistreur && enregistrer()) enregistreur.recevoir(posture, bilan.resultats, bilan, maintenant / 1000);
                    // Les angles des deux côtés : seulement des nombres (pour le bilan par IA).
                    surResultats(bilan.resultats, mesuresCompletes(points, calque.width, calque.height),
                        { note: bilan.note, placement: bilan.placement });
                }
            } else {
                contexte.clearRect(0, 0, calque.width, calque.height);
                if (typeof liaisonTele !== "undefined") liaisonTele.squelette(null);
                cadrage.mettreAJour(cadrageCourt(null, 1, 1, lumiere.sombre(maintenant)), maintenant / 1000);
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
            quandOnQuitte();
            window.removeEventListener("pagehide", quandOnQuitte);
            video.removeEventListener("resize", quandLaTailleChange);
            document.removeEventListener("visibilitychange", quandOnRevient);
            cadrage.retirer();
            eteindreVideo(video);
            contexte.clearRect(0, 0, calque.width, calque.height);
        },
    };
}

// Version 22 : la caméra coûte des crédits (credits.js). Avant d'allumer : un premier
// contrôle (sans rien dépenser). Renvoie true si on peut continuer.
// action : "camera", ou "circuit" (version 35).
let essaiInviteEnCours = false;

export async function verifierCreditsCamera(action = "camera") {
    if (typeof payerCamera !== "function") return true;
    const profil = await utilisateurConnecte();
    // Audit du 27 décembre 2026 : l'essai sans compte (60 s, une fois par appareil)
    if (!profil && typeof essaiCameraInviteDisponible === "function" &&
        essaiCameraInviteDisponible(lireEssaiCameraInvite(), action)) {
        essaiInviteEnCours = true;
        return true;
    }
    if (!profil) {
        ouvrirOffres({ action, message: "Create a free account to try the camera coach: " + JOURS_ESSAI + " days of Premium are on us." });
        return false;
    }
    const etat = await lireEtatCredits();
    if (etat && !peutPayer(etat, action)) {
        ouvrirOffres({ action, message: messageManqueCredits(action, etat) });
        return false;
    }
    return true;
}

// Une fois la caméra allumée : on paie la séance. Si ça échoue, on éteint la caméra.
export async function payerSeanceCamera(controle, statut, action = "camera") {
    if (typeof payerCamera !== "function") return true;
    if (essaiInviteEnCours) {
        // Rien à payer : on note l'essai, et la page éteint la caméra au bout de 60 s
        // (événement « yogavela:fin-essai-camera », écouté par Align et Practice).
        essaiInviteEnCours = false;
        noterEssaiCameraInvite();
        document.querySelectorAll(".note-cout-camera").forEach((note) => { note.hidden = true; });
        setTimeout(() => {
            window.dispatchEvent(new CustomEvent("yogavela:fin-essai-camera"));
            ouvrirOffres({ action, message: MESSAGE_FIN_ESSAI_CAMERA });
        }, SECONDES_ESSAI_CAMERA_INVITE * 1000);
        return true;
    }
    const paiement = await payerCamera(action);
    if (paiement.ok) return true;
    controle.arreter();
    statut.textContent = paiement.message;
    if (paiement.raison === "compte" || paiement.raison === "credits") ouvrirOffres({ action, message: paiement.message });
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
        element.className = "conseil " + r.statut + (r.habituel ? " conseil-habituel" : "");
        const angle = r.angle === undefined ? "" : " (" + r.angle + "°)";
        element.textContent = NOMS_MESURES[r.regle.mesure] + angle + ": " + r.message;
        // Version 33 : le défaut habituel de la personne est signalé.
        if (r.habituel && r.statut !== "ok" && r.statut !== "invisible") {
            const marque = document.createElement("span");
            marque.className = "badge badge-habituel";
            marque.textContent = "Your usual point";
            element.append(" ", marque);
        }
        return element;
    }));
}

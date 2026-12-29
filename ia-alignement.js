// Le bilan d'alignement par IA (version 17), sur la page Alignment.
//
// La personne garde sa posture quelques secondes devant la caméra. Pendant ce temps,
// l'appli note seulement les ANGLES du corps (des nombres). Ensuite, elle envoie
// ce petit résumé de nombres à la fonction « conseil-alignement-ia » (sur Supabase),
// qui demande un bilan à Claude. L'image de la caméra ne quitte jamais l'appareil.
// Le coach vocal local (coach.js) reste celui du temps réel.

const ATTENTE_MAX_ALIGNEMENT_IA = 60 * 1000; // 60 secondes au plus

// --- L'échange avec Supabase (testé avec le faux client) ---

async function demanderConseilAlignementIA(posture, resume) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in to get AI feedback." };
    // On vérifie ici aussi ce qu'on envoie : seulement des nombres.
    // Version 33 : les tendances de la personne pour cette posture (des nombres, gardés
    // sur l'appareil), revérifiées comme le reste.
    const tendances = typeof reglagesCorrection === "function"
        ? tendancesPourIA(reglagesCorrection(posture).tendances, niveauDePratique()) : null;
    const demande = validerResumeIA({ posture: posture.id, resume, tendances }, [posture]);
    if (!demande.ok) return demande;
    const reponse = await appelerConseilAlignement({ posture: posture.id, resume: demande.resume, tendances: demande.tendances });
    return reponse.ok ? { ...reponse, envoye: demande.resume, tendances: demande.tendances } : reponse;
}

// Version 35 : un seul bilan pour tout un circuit. etapes : [{ posture, resume, tendances }]
// (tendances : celles d'avant le circuit, ou null).
async function demanderBilanCircuitIA(etapes) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in to get AI feedback." };
    const demande = validerCircuitIA({
        circuit: etapes.map((e) => ({ posture: e.posture.id, resume: e.resume, tendances: tendancesPourIA(e.tendances, niveauDePratique()) })),
    }, etapes.map((e) => e.posture));
    if (!demande.ok) return demande;
    const reponse = await appelerConseilAlignement({
        circuit: demande.etapes.map((e) => ({ posture: e.posture.id, resume: e.resume, tendances: e.tendances })),
    });
    return reponse.ok ? { ...reponse, etapes: demande.etapes } : reponse;
}

// L'appel à la fonction « conseil-alignement-ia », et la lecture de sa réponse.
async function appelerConseilAlignement(corpsDemande) {
    if (!navigator.onLine) return { ok: false, erreur: "You're offline: the AI needs an internet connection." };

    let minuterie;
    const tropLong = new Promise((resoudre) => {
        minuterie = setTimeout(() => resoudre({ tropLong: true }), ATTENTE_MAX_ALIGNEMENT_IA);
    });
    const appel = clientSupabase.functions.invoke("conseil-alignement-ia", {
        body: corpsDemande,
    });
    const resultat = await Promise.race([appel, tropLong]);
    clearTimeout(minuterie);
    if (resultat.tropLong) return { ok: false, erreur: "The AI is taking too long to answer. Please try again in a moment." };

    const { data, error } = resultat;
    if (!error) {
        // On revérifie aussi côté appli : on n'utilise jamais une réponse sans contrôle.
        const verifie = validerConseilAlignementIA(data && data.conseil);
        if (!verifie.ok) return verifie;
        if (typeof noterSoldeRecu === "function") noterSoldeRecu(data && data.solde);
        return { ok: true, conseil: verifie.conseil, restants: data.restants };
    }
    let message = traduireErreur(error);
    let manqueCredits = false;
    try {
        const corps = await error.context.json();
        if (corps && corps.erreur) message = corps.erreur;
        // Version 22 : pas assez de crédits (réponse 402 de la fonction).
        if (corps && corps.credits) manqueCredits = true;
    } catch (erreurLecture) {
        // pas de corps lisible : on garde le message général
    }
    if (error.context && error.context.status === 404) {
        message = "The AI isn't set up yet on the server (the 'conseil-alignement-ia' function is missing).";
    }
    return { ok: false, erreur: message, credits: manqueCredits };
}

// --- La carte « ✨ AI feedback » de la page Alignment ---
// creerBilanIA(zone, posture) renvoie :
// - recevoir(resultats, angles) : à appeler à chaque mesure de la caméra ;
// - cameraPrete() : à appeler quand la caméra est allumée.

const NOMS_ZONES_IA = {
    knees: "Knees", hips: "Hips", shoulders: "Shoulders", arms: "Arms",
    back: "Back", legs: "Legs", balance: "Balance", breathing: "Breathing",
};

// Écrit le bilan reçu dans « resultat » (une posture ou tout un circuit).
function afficherBilanIA(resultat, reponse, texteEnvoye) {
    const titreBilan = document.createElement("h3");
    titreBilan.textContent = "✨ Your AI summary";
    const texteResume = document.createElement("p");
    texteResume.textContent = reponse.conseil.resume;
    const liste = document.createElement("ul");
    liste.append(...reponse.conseil.points.map((point) => {
        const element = document.createElement("li");
        const nom = document.createElement("strong");
        nom.textContent = NOMS_ZONES_IA[point.zone] + ": ";
        element.append(nom, point.conseil);
        return element;
    }));
    const encouragement = document.createElement("p");
    encouragement.className = "encouragement-ia";
    encouragement.textContent = reponse.conseil.encouragement;
    // Transparence : on montre exactement ce qui a été envoyé (des nombres).
    const details = document.createElement("details");
    const resumeDetails = document.createElement("summary");
    resumeDetails.textContent = "What was sent to the AI";
    const envoye = document.createElement("p");
    envoye.className = "compteur";
    envoye.textContent = texteEnvoye;
    details.append(resumeDetails, envoye);
    resultat.replaceChildren(titreBilan, texteResume, liste, encouragement, details);
    resultat.hidden = false;
    // Si la voix est allumée, le bilan est aussi lu à voix haute.
    if (typeof voixActive !== "undefined" && voixActive) {
        parler(reponse.conseil.resume + " " + reponse.conseil.points.map((p) => p.conseil).join(" "));
    }
}

// La carte du récapitulatif d'un check-up (version 35) : le bilan est compris dans le prix,
// mais rien ne part vers l'IA sans un clic de la personne.
function creerBilanCircuitIA(zone, etapes) {
    zone.hidden = etapes.length === 0;
    if (zone.hidden) return;
    const titre = document.createElement("h2");
    titre.textContent = "✨ Your AI summary is included";
    const explication = document.createElement("p");
    explication.className = "compteur";
    explication.textContent = "One personal summary of your whole check-up, at no extra cost. The AI reads your joint angles and scores: only numbers, never the video.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal";
    bouton.textContent = "✨ Get my AI summary";
    const message = document.createElement("p");
    message.className = "message-connexion";
    message.setAttribute("aria-live", "polite");
    message.hidden = true;
    const resultat = document.createElement("section");
    resultat.className = "boite-conseils conseils-ia bilan-ia";
    resultat.hidden = true;
    zone.replaceChildren(titre, explication, bouton, message, resultat);
    const afficherMessage = (texte, type) => {
        message.hidden = texte === "";
        message.className = "message-connexion " + type;
        message.textContent = texte;
    };

    bouton.addEventListener("click", async () => {
        bouton.disabled = true;
        afficherMessage("The AI is reading your check-up…", "info");
        let reponse;
        try {
            reponse = await demanderBilanCircuitIA(etapes);
        } catch (erreur) {
            reponse = { ok: false, erreur: traduireErreur(erreur) };
        }
        if (!reponse.ok) {
            afficherMessage(reponse.erreur, "erreur");
            bouton.disabled = false;
            return;
        }
        afficherMessage("", "info");
        bouton.hidden = explication.hidden = titre.hidden = true; // le bilan a son propre titre
        afficherBilanIA(resultat, reponse, reponse.etapes.map((e) => e.posture.nom + ": " + texteEnvoyeIA(e.resume, e.tendances)).join(" "));
    });
}

// 28 décembre 2026 (remarque de Kevin) : le téléphone est loin, posé au sol. Après le clic,
// un décompte pour retourner sur le tapis et se mettre dans la posture, avec la voix.
const SECONDES_PREPARATION_IA = 10;

// Prévient la page (camera.js : le guide vocal se tait pendant le bilan).
function signalerBilanIA(enCours) {
    window.dispatchEvent(new CustomEvent("yogavela:bilan-ia", { detail: { enCours } }));
}

function direBilanIA(phrase) {
    if (typeof parler === "function" && typeof voixActive !== "undefined" && voixActive) parler(phrase);
}

function creerBilanIA(zone, posture) {
    let camera = false;
    let collecte = null; // pendant la vérification : la liste des mesures

    const titre = document.createElement("h2");
    titre.textContent = "✨ AI feedback";
    const explication = document.createElement("p");
    explication.className = "compteur";
    explication.textContent = "After you tap, you have " + SECONDES_PREPARATION_IA + " seconds to get back on your mat, then hold the pose for " +
        LIMITES_ALIGNEMENT_IA.DUREE_SECONDES + " seconds. The AI reads your joint angles (only numbers, never the video) and gives you a short personal summary.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal";
    bouton.hidden = true; // montré par mettreAJour(), une fois qu'on sait si la personne est connectée
    const message = document.createElement("p");
    message.className = "message-connexion";
    message.setAttribute("aria-live", "polite");
    message.hidden = true;
    const resultat = document.createElement("section");
    resultat.className = "boite-conseils conseils-ia bilan-ia";
    resultat.hidden = true;
    zone.replaceChildren(titre, explication, bouton, message, resultat);

    function afficherMessage(texte, type) {
        message.hidden = texte === "";
        message.className = "message-connexion " + type;
        message.textContent = texte;
    }

    // Le bouton dépend de la connexion et de la caméra.
    async function mettreAJour() {
        const profil = await utilisateurConnecte();
        if (!profil) {
            bouton.hidden = true;
            afficherMessage("Log in (top right) to get AI feedback on your pose.", "info");
            message.dataset.connexion = "oui";
            return;
        }
        bouton.hidden = false;
        if (!collecte) {
            bouton.disabled = !camera;
            bouton.textContent = camera ? "✨ Check my pose with AI" : "✨ Turn on the camera first";
            if (message.dataset.connexion === "oui") {
                message.dataset.connexion = "";
                afficherMessage("", "info");
            }
        }
    }

    bouton.addEventListener("click", async () => {
        if (!camera || collecte) return;
        // Version 22 : on vérifie les crédits AVANT les 8 secondes de tenue.
        if (typeof lireEtatCredits === "function") {
            const etat = await lireEtatCredits();
            if (etat && !peutPayer(etat, "bilan-ia")) {
                ouvrirOffres({ action: "bilan-ia", message: messageManqueCredits("bilan-ia", etat) });
                return;
            }
        }
        resultat.hidden = true;
        bouton.disabled = true;
        signalerBilanIA(true);
        // 1. Le temps de retourner sur le tapis (rien n'est mesuré).
        collecte = "preparation";
        const finPreparation = Date.now() + SECONDES_PREPARATION_IA * 1000;
        const comptePreparation = () => {
            const reste = Math.max(0, Math.ceil((finPreparation - Date.now()) / 1000));
            bouton.textContent = "Get ready… " + reste + " s";
            afficherMessage("Get back on your mat and get into the pose.", "info");
        };
        comptePreparation();
        direBilanIA("Get back on your mat and get into the pose. The check starts in 10 seconds.");
        const intervallePreparation = setInterval(comptePreparation, 250);
        await new Promise((resoudre) => setTimeout(resoudre, SECONDES_PREPARATION_IA * 1000));
        clearInterval(intervallePreparation);
        if (!camera) { // caméra éteinte pendant le décompte
            collecte = null;
            signalerBilanIA(false);
            mettreAJour();
            return;
        }
        // 2. La mesure.
        collecte = [];
        direBilanIA("Hold still for 8 seconds.");
        const debut = Date.now();
        const total = LIMITES_ALIGNEMENT_IA.DUREE_SECONDES;
        const compte = () => {
            const reste = Math.max(0, total - Math.floor((Date.now() - debut) / 1000));
            bouton.textContent = "Hold still… " + reste + " s";
            afficherMessage("Measuring your angles. Keep breathing calmly.", "info");
        };
        compte();
        const intervalle = setInterval(compte, 1000);
        setTimeout(async () => {
            clearInterval(intervalle);
            const echantillons = Array.isArray(collecte) ? collecte : [];
            collecte = null;
            direBilanIA("Done. You can relax.");
            signalerBilanIA(false);
            if (echantillons.length < LIMITES_ALIGNEMENT_IA.ECHANTILLONS_MIN) {
                afficherMessage("I couldn't see you well enough. Step back so your whole body is in the picture, then try again.", "erreur");
                mettreAJour();
                return;
            }
            const resume = resumerEchantillons(echantillons);
            const attente = Date.now();
            const compteur = setInterval(() => {
                afficherMessage("The AI is reading your angles… " + Math.round((Date.now() - attente) / 1000) + " s", "info");
            }, 1000);
            afficherMessage("The AI is reading your angles… 0 s", "info");
            bouton.textContent = "✨ Checking…";
            let reponse;
            try {
                reponse = await demanderConseilAlignementIA(posture, resume);
            } catch (erreur) {
                reponse = { ok: false, erreur: traduireErreur(erreur) };
            }
            clearInterval(compteur);
            if (!reponse.ok) {
                afficherMessage(reponse.erreur, "erreur");
                if (reponse.credits && typeof ouvrirOffres === "function") ouvrirOffres({ action: "bilan-ia", message: reponse.erreur });
            } else {
                afficherMessage(typeof reponse.restants === "number" ? reponse.restants + " AI checks left today." : "", "info");
                afficherBilanIA(resultat, reponse, texteEnvoyeIA(reponse.envoye, reponse.tendances));
            }
            mettreAJour();
        }, total * 1000);
    });

    window.addEventListener("yogavela:compte", mettreAJour);
    mettreAJour();

    return {
        recevoir(resultats, angles) {
            // Pendant la vérification, on garde chaque mesure où la personne est visible.
            if (!Array.isArray(collecte) || resultats === null || !angles) return;
            collecte.push({
                angles,
                regles: resultats.map((r) => ({ mesure: r.regle.mesure, angle: r.angle, statut: r.statut })),
            });
        },
        cameraEteinte() {
            camera = false;
            mettreAJour();
        },
        cameraPrete() {
            camera = true;
            mettreAJour();
        },
    };
}

// Le texte « What was sent to the AI » : la posture et les angles, rien d'autre.
function texteEnvoyeIA(resume, tendances = null) {
    const angles = Object.entries(resume.angles).map(([nom, a]) => NOMS_ANGLES_IA[nom].split(" (")[0] + " " + a.mediane + "°");
    // Version 33 : et le résumé de ses vérifications précédentes, s'il y en a.
    const histoire = [];
    if (tendances && tendances.niveau) histoire.push("your level (" + tendances.niveau + ")");
    if (tendances && tendances.notes.length) histoire.push("your last scores (" + tendances.notes.join(", ") + ")");
    if (tendances && tendances.defaut) histoire.push("your usual point (" + NOMS_MESURES_IA[tendances.defaut.mesure].split(" (")[0] + ")");
    return "Only numbers, from " + resume.nombre + " measurements: " + (angles.length ? angles.join(", ") : "no joint angles") +
        (histoire.length ? "; and " + histoire.join(", ") : "") + ". No image or video ever leaves your device.";
}

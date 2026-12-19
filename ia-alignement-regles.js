// Les règles des conseils d'alignement par IA (version 17), en fonctions « pures ».
// Elles sont utilisées :
// - par l'appli (préparer le résumé des angles, revérifier la réponse, tests) ;
// - par l'Edge Function « conseil-alignement-ia », qui en reçoit une copie exacte
//   (voir scripts/creer-fonction-ia.js), avec les règles d'alignement des postures.
//
// La promesse « la vidéo ne quitte jamais l'appareil » reste vraie : l'appli
// n'envoie QUE des nombres (les angles du corps, mesurés pendant quelques secondes),
// jamais d'image. Et l'IA fait un bilan après la vérification, pas en temps réel :
// le coach vocal local reste le temps réel.

const LIMITES_ALIGNEMENT_IA = {
    PAR_JOUR: 10,            // bilans par personne, sur 24 heures
    PREMIUM_PAR_MOIS: 100,   // Premium : « utilisation raisonnable » sur 30 jours
    DUREE_SECONDES: 8,       // le temps pendant lequel on garde la posture
    ECHANTILLONS_MIN: 6,     // il faut au moins 6 mesures (environ 3 secondes visibles)
    ECHANTILLONS_MAX: 200,
    POINTS_MAX: 3,           // au plus 3 corrections dans le bilan
};

// Les angles mesurés des deux côtés du corps (voir mesuresCompletes dans alignement.js),
// avec leur nom pour l'IA.
const NOMS_ANGLES_IA = {
    genouGauche: "left knee (hip-knee-ankle)",
    genouDroit: "right knee (hip-knee-ankle)",
    hancheGauche: "left hip (shoulder-hip-knee)",
    hancheDroite: "right hip (shoulder-hip-knee)",
    coudeGauche: "left elbow (shoulder-elbow-wrist)",
    coudeDroit: "right elbow (shoulder-elbow-wrist)",
    epauleGauche: "left shoulder (hip-shoulder-elbow)",
    epauleDroite: "right shoulder (hip-shoulder-elbow)",
};

// Les mesures des règles d'alignement (donnees.js), avec leur nom pour l'IA.
const NOMS_MESURES_IA = {
    genou: "knee (best visible side)",
    hanche: "hip (best visible side)",
    coude: "elbow (best visible side)",
    epaule: "shoulder (best visible side)",
    genouLePlusPlie: "front knee (the more bent one)",
    genouLePlusTendu: "back knee (the straighter one)",
    buste: "torso tilt from vertical (0 = upright, 90 = parallel to the floor)",
    brasHorizontaux: "arms tilt from horizontal (0 = parallel to the floor, worst arm)",
    brasVerticaux: "arms tilt from vertical (0 = straight up or down, worst arm)",
    tibiaAvant: "bent-leg shin tilt from vertical (0 = knee right above the ankle)",
    epaulesNiveau: "shoulder line tilt (0 = level)",
    hanchesNiveau: "hip line tilt (0 = level)",
};

// Les parties du corps que l'IA peut citer (imposées par le schéma).
const ZONES_ALIGNEMENT_IA = ["knees", "hips", "shoulders", "arms", "back", "legs", "balance", "breathing"];

// La valeur du milieu d'une liste de nombres (la « médiane ») : moins sensible
// qu'une moyenne aux mesures ratées d'une seule image.
function mediane(nombres) {
    if (nombres.length === 0) return null;
    const tries = [...nombres].sort((a, b) => a - b);
    const milieu = Math.floor(tries.length / 2);
    return tries.length % 2 === 1 ? tries[milieu] : Math.round((tries[milieu - 1] + tries[milieu]) / 2);
}

// Transforme les mesures prises pendant la vérification en un petit résumé de nombres.
// « echantillons » : [{ angles: { genouGauche: 172, … }, regles: [{ mesure, angle, statut }] }]
// Renvoie { nombre, angles: { nom: { mediane, min, max } }, regles: [{ mesure, mediane, partOk }] }.
function resumerEchantillons(echantillons) {
    const angles = {};
    for (const nom of Object.keys(NOMS_ANGLES_IA)) {
        const valeurs = echantillons.map((e) => e.angles && e.angles[nom])
            .filter((v) => typeof v === "number" && Number.isFinite(v));
        // On ne garde un angle que s'il a été vu au moins une fois sur deux.
        if (valeurs.length * 2 < echantillons.length || valeurs.length === 0) continue;
        angles[nom] = { mediane: mediane(valeurs), min: Math.round(Math.min(...valeurs)), max: Math.round(Math.max(...valeurs)) };
    }
    const mesures = [...new Set(echantillons.flatMap((e) => (e.regles || []).map((r) => r.mesure)))];
    const regles = mesures.map((mesure) => {
        const vus = echantillons.flatMap((e) => (e.regles || []).filter((r) => r.mesure === mesure && typeof r.angle === "number"));
        return {
            mesure,
            mediane: mediane(vus.map((r) => r.angle)),
            partOk: vus.length === 0 ? 0 : Math.round(100 * vus.filter((r) => r.statut === "ok").length / vus.length),
        };
    });
    return { nombre: echantillons.length, angles, regles };
}

function estAngle(valeur) {
    return Number.isInteger(valeur) && valeur >= 0 && valeur <= 180;
}

// Vérifie (et nettoie) ce que l'appli envoie : une posture connue, et seulement des nombres.
// « postures » : les postures qui ont des règles d'alignement.
function validerResumeIA(entree, postures) {
    const posture = postures.find((p) => p.id === (entree && entree.posture));
    if (!posture || !Array.isArray(posture.alignement)) return { ok: false, erreur: "This pose can't be checked with AI yet." };
    const resume = entree.resume || {};
    const nombre = Number(resume.nombre);
    if (!Number.isInteger(nombre) || nombre < LIMITES_ALIGNEMENT_IA.ECHANTILLONS_MIN) {
        return { ok: false, erreur: "I couldn't see you well enough. Step back so your whole body is in the picture, then try again." };
    }
    const angles = {};
    for (const [nom, valeur] of Object.entries(resume.angles || {})) {
        if (!(nom in NOMS_ANGLES_IA)) continue; // un nom inconnu est ignoré
        if (!valeur || !estAngle(valeur.mediane) || !estAngle(valeur.min) || !estAngle(valeur.max)) {
            return { ok: false, erreur: "The measurements look wrong. Please try again." };
        }
        angles[nom] = { mediane: valeur.mediane, min: valeur.min, max: valeur.max };
    }
    const mesuresPosture = posture.alignement.map((r) => r.mesure);
    const regles = [];
    for (const regle of (Array.isArray(resume.regles) ? resume.regles : [])) {
        if (!regle || !mesuresPosture.includes(regle.mesure)) continue;
        const partOk = Number(regle.partOk);
        if ((regle.mediane !== null && !estAngle(regle.mediane)) || !Number.isInteger(partOk) || partOk < 0 || partOk > 100) {
            return { ok: false, erreur: "The measurements look wrong. Please try again." };
        }
        regles.push({ mesure: regle.mesure, mediane: regle.mediane, partOk });
    }
    if (Object.keys(angles).length === 0 && regles.every((r) => r.mediane === null)) {
        return { ok: false, erreur: "I couldn't see you well enough. Step back so your whole body is in the picture, then try again." };
    }
    return {
        ok: true, posture,
        resume: { nombre: Math.min(nombre, LIMITES_ALIGNEMENT_IA.ECHANTILLONS_MAX), angles, regles },
        tendances: validerTendancesIA(entree.tendances, posture),
    };
}

// --- Version 35 : un bilan pour tout un « Alignment Check-up » ---
// L'appli envoie { circuit: [{ posture, resume, tendances }, …] } : 1 à 4 postures
// différentes, chacune vérifiée comme une demande normale.
const POSTURES_CIRCUIT_IA = 4;

function validerCircuitIA(entree, postures) {
    const liste = entree && entree.circuit;
    if (!Array.isArray(liste) || liste.length < 1 || liste.length > POSTURES_CIRCUIT_IA) {
        return { ok: false, erreur: "The measurements look wrong. Please try again." };
    }
    const etapes = [];
    for (const element of liste) {
        const etape = validerResumeIA(element, postures);
        if (!etape.ok) return etape;
        if (etapes.some((e) => e.posture.id === etape.posture.id)) return { ok: false, erreur: "The measurements look wrong. Please try again." };
        etapes.push({ posture: etape.posture, resume: etape.resume, tendances: etape.tendances });
    }
    return { ok: true, etapes };
}

// Le bilan est compris dans les 5 crédits du check-up (décision de Kevin) : un seul bilan
// par check-up payé. Premium : toujours compris. Les dates viennent du serveur :
// dernierPaiement (credits_mouvements, « circuit »), dernierBilan (ia_utilisations, « circuit »).
const HEURES_BILAN_CIRCUIT = 24;

function bilanCircuitCompris({ premium, dernierPaiement, dernierBilan }, maintenant = new Date()) {
    if (premium) return true;
    if (!dernierPaiement) return false;
    const paiement = new Date(dernierPaiement).getTime();
    if (!(maintenant.getTime() - paiement <= HEURES_BILAN_CIRCUIT * 3600 * 1000)) return false;
    return !dernierBilan || new Date(dernierBilan).getTime() < paiement;
}

// Le message pour Claude : les postures l'une après l'autre, puis ce qu'on attend.
function messageCircuitIA(etapes) {
    return [
        "This is an alignment check-up: the person held " + etapes.length + " poses in a row, about 30 seconds each.",
        ...etapes.map((e, i) => "\n=== Pose " + (i + 1) + " of " + etapes.length + " ===\n" + messageAlignementIA(e.posture, e.resume, e.tendances)),
        "",
        "Give ONE summary for the whole check-up: what the poses have in common (a habit that comes back, a strength),",
        "then up to 3 corrections in total, the most useful first. Start each correction with the name of the pose it is about.",
    ].join("\n");
}

// --- Version 33 : les tendances de la personne (facultatives) ---
// L'appli peut joindre un tout petit résumé de ses vérifications précédentes pour
// cette posture, gardé sur son appareil : son niveau, le nombre de vérifications,
// ses dernières notes (0 à 100) et son défaut habituel (une règle de la posture, et
// si l'angle était en dessous ou au-dessus de la zone). Seulement des nombres et des
// mots connus. Tout ce qui n'est pas propre est ignoré (null) : le bilan se fait quand même.
const NIVEAUX_TENDANCES_IA = ["Beginner", "Intermediate", "Advanced"];

function validerTendancesIA(tendances, posture) {
    if (!tendances || typeof tendances !== "object" || !posture || !Array.isArray(posture.alignement)) return null;
    const propres = { niveau: NIVEAUX_TENDANCES_IA.includes(tendances.niveau) ? tendances.niveau : null, seances: 0, notes: [], defaut: null };
    const seances = Number(tendances.seances);
    if (Number.isInteger(seances) && seances >= 0 && seances <= 10000) propres.seances = seances;
    if (Array.isArray(tendances.notes)) {
        propres.notes = tendances.notes.filter((n) => Number.isInteger(n) && n >= 0 && n <= 100).slice(-5);
    }
    const defaut = tendances.defaut;
    if (defaut && posture.alignement.some((r) => r.mesure === defaut.mesure) && ["below", "above"].includes(defaut.sens) &&
        Number.isInteger(defaut.fois) && Number.isInteger(defaut.sur) && defaut.fois >= 1 && defaut.fois <= defaut.sur && defaut.sur <= 20) {
        propres.defaut = { mesure: defaut.mesure, sens: defaut.sens, fois: defaut.fois, sur: defaut.sur };
    }
    if (!propres.niveau && propres.seances === 0 && propres.notes.length === 0 && !propres.defaut) return null;
    return propres;
}

// Les lignes ajoutées au message pour Claude (vide si pas de tendances).
function lignesTendancesIA(posture, tendances) {
    if (!tendances) return [];
    const lignes = ["", "About this person (numbers only, kept on their device):"];
    if (tendances.niveau) lignes.push("- Practice level: " + tendances.niveau);
    if (tendances.seances > 0) lignes.push("- Earlier camera checks of this pose: " + tendances.seances);
    if (tendances.notes.length > 0) lignes.push("- Recent alignment scores, oldest first (0-100): " + tendances.notes.join(", "));
    if (tendances.defaut) {
        const regle = posture.alignement.find((r) => r.mesure === tendances.defaut.mesure);
        lignes.push("- Usual issue: " + NOMS_MESURES_IA[tendances.defaut.mesure] + " was " +
            (tendances.defaut.sens === "below" ? "below" : "above") + " its target range (" + regle.min + "° to " + regle.max + "°) in " +
            tendances.defaut.fois + " of their last " + tendances.defaut.sur + " checks.");
    }
    return lignes;
}

// Le « schéma » : la forme exacte de la réponse attendue de Claude.
function schemaConseilAlignementIA() {
    return {
        type: "object",
        properties: {
            resume: { type: "string", description: "One or two short sentences: how the pose looks overall." },
            points: {
                type: "array",
                description: "Up to 3 corrections, the most useful first. Empty if the pose looks good.",
                items: {
                    type: "object",
                    properties: {
                        zone: { type: "string", enum: ZONES_ALIGNEMENT_IA },
                        conseil: { type: "string", description: "One short, practical instruction the person can feel in their body." },
                    },
                    required: ["zone", "conseil"],
                    additionalProperties: false,
                },
            },
            encouragement: { type: "string", description: "One short, kind sentence." },
        },
        required: ["resume", "points", "encouragement"],
        additionalProperties: false,
    };
}

// La consigne donnée à Claude (le « system prompt »).
function consigneAlignementIA() {
    return [
        "You are the yoga teacher inside YogaVela, a yoga app. The person just held a pose in front of their camera for a few seconds.",
        "You never see any image: the app only sends you joint angles, measured in 2D from the camera, over those seconds.",
        "",
        "How to read the numbers:",
        "- Angles are in degrees, from 0 to 180. 180 means a fully straight joint (for a knee or an elbow) or a fully open hip.",
        "- Shoulder angle (hip-shoulder-elbow): about 0 = arm along the body, 90 = arm forward or sideways, 180 = arm overhead.",
        "- Each angle has a median and a min-max range. A wide range means the person was moving or unsteady.",
        "- For each alignment rule of the pose, you get the median and the share of time it was inside the target range.",
        "- 2D measurements depend on the camera angle: stay modest, and never pretend to be precise to the degree.",
        "",
        "Your answer:",
        "- A short overall summary, then up to 3 corrections, the most useful first, then one encouraging sentence.",
        "- Write simple, kind, practical instructions the person can feel (\"press the back heel down\"), not numbers.",
        "- If a rule was inside its range most of the time, say what is already good instead of inventing a problem.",
        "- If left and right differ a lot, you may mention it gently.",
        "- You may also get a short history of this person (level, recent scores, usual issue). Adapt to the level:",
        "  simpler cues and more reassurance for beginners, finer details for advanced people.",
        "- If their usual issue shows up again today, put it first and name it kindly as a habit to work on.",
        "  If today it is fixed, or the scores go up, say so warmly. Never blame.",
        "",
        "Safety, always:",
        "- You are not a doctor. Never diagnose anything or promise a medical result.",
        "- Respect the pose's cautions. Never push the person to go deeper into a stretch: suggest easing off if something hurts.",
        "- English only, no markdown.",
    ].join("\n");
}

// Le message envoyé à Claude : la posture, ses règles, et les nombres mesurés.
function messageAlignementIA(posture, resume, tendances = null) {
    const lignes = ["Pose: " + posture.nom];
    if (posture.alignementCles && posture.alignementCles.length) lignes.push("Key alignment points: " + posture.alignementCles.join(" "));
    if (posture.precautions && posture.precautions.length) lignes.push("Cautions: " + posture.precautions.join(" "));
    lignes.push("", "Alignment rules (target range) and what was measured:");
    for (const regle of posture.alignement) {
        const mesure = resume.regles.find((r) => r.mesure === regle.mesure);
        const vu = !mesure || mesure.mediane === null ? "not visible" :
            "median " + mesure.mediane + "°, inside the range " + mesure.partOk + "% of the time";
        lignes.push("- " + NOMS_MESURES_IA[regle.mesure] + ": target " + regle.min + "° to " + regle.max + "°; " + vu);
    }
    lignes.push("", "All joint angles over " + resume.nombre + " measurements (median, min to max):");
    const noms = Object.keys(resume.angles);
    if (noms.length === 0) lignes.push("- none visible");
    for (const nom of noms) {
        const a = resume.angles[nom];
        lignes.push("- " + NOMS_ANGLES_IA[nom] + ": " + a.mediane + "° (" + a.min + "° to " + a.max + "°)");
    }
    lignes.push(...lignesTendancesIA(posture, tendances));
    return lignes.join("\n");
}

// Vérifie la réponse de Claude (longueurs, nombre de points, zones connues).
function validerConseilAlignementIA(reponse) {
    if (!reponse || typeof reponse.resume !== "string" || !Array.isArray(reponse.points)) {
        return { ok: false, erreur: "The AI's answer was incomplete. Please try again." };
    }
    const couper = (texte, longueur) => {
        const propre = String(texte || "").replace(/\s+/g, " ").trim();
        return propre.length > longueur ? propre.slice(0, longueur - 1).trimEnd() + "…" : propre;
    };
    const points = reponse.points
        .filter((p) => p && ZONES_ALIGNEMENT_IA.includes(p.zone) && String(p.conseil || "").trim() !== "")
        .slice(0, LIMITES_ALIGNEMENT_IA.POINTS_MAX)
        .map((p) => ({ zone: p.zone, conseil: couper(p.conseil, 200) }));
    const resume = couper(reponse.resume, 240);
    if (resume === "") return { ok: false, erreur: "The AI's answer was incomplete. Please try again." };
    return { ok: true, conseil: { resume, points, encouragement: couper(reponse.encouragement, 160) } };
}

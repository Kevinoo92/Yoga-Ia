// ============================================================
// Edge Function « conseil-alignement-ia » : un bilan d'alignement par Claude (V17).
//
// Fichier fabriqué par scripts/creer-fonction-ia.js à partir de source.ts :
//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie
//    des règles (ia-alignement-regles.js) et des postures (donnees.js). Ne pas le modifier à la main.
//
// Ce que la fonction reçoit : UNIQUEMENT des nombres (les angles du corps mesurés
// pendant quelques secondes à la caméra) et l'identifiant de la posture.
// Jamais d'image : la vidéo ne quitte jamais l'appareil.
//
// Le chemin d'une demande :
// 1. on vérifie que la personne est connectée (son jeton) ;
// 2. on vérifie les nombres et la limite du jour (table ia_utilisations, type « alignement ») ;
// 3. on demande à Claude un bilan, dans une forme imposée (schéma JSON) ;
// 4. on revérifie la réponse ; 5. on compte l'utilisation (sans rien garder d'autre).
//
// Le secret ANTHROPIC_API_KEY est le même que pour « creer-flow-ia ».
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";

// ----- Copie de ia-alignement-regles.js (ne pas modifier ici : modifier ia-alignement-regles.js) -----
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
// ----- Fin de la copie de ia-alignement-regles.js -----

// ----- Les 142 postures, lues dans donnees.js -----
const POSTURES_ALIGNEMENT_IA = [{"id":"samasthiti","nom":"Equal Standing","alignement":[{"mesure":"genou","min":165,"max":180},{"mesure":"hanche","min":165,"max":180},{"mesure":"buste","min":0,"max":8}],"alignementCles":["Feet together or hip-width, weight even.","Hips stacked over the ankles.","Shoulders relaxed over the hips."],"precautions":["Stand with feet apart if balance is difficult."]},{"id":"urdhva-hastasana","nom":"Upward Salute","alignement":[{"mesure":"epaule","min":150,"max":180},{"mesure":"coude","min":160,"max":180},{"mesure":"genou","min":165,"max":180}],"alignementCles":["Arms straight, beside the ears.","Ribs drawn in, lower back long.","Legs straight and active."],"precautions":["Keep the arms wider apart if the shoulders are tight."]},{"id":"utkatasana","nom":"Chair Pose","alignement":[{"mesure":"genou","min":90,"max":140},{"mesure":"epaule","min":140,"max":180},{"mesure":"buste","min":10,"max":45}],"alignementCles":["Knees in line with the toes.","Weight in the heels.","Arms in line with the back."],"precautions":["Bend less if the knees hurt.","Rest the hands on the hips if the shoulders are tight."]},{"id":"uttanasana","nom":"Standing Forward Bend","alignement":[{"mesure":"hanche","min":0,"max":60},{"mesure":"genou","min":150,"max":180}],"alignementCles":["Hips above the heels.","Fold from the hips, not the waist.","Neck relaxed."],"precautions":["Bend the knees if the back is sensitive.","Come up slowly if you feel dizzy."]},{"id":"ardha-uttanasana","nom":"Half Standing Forward Bend","alignement":[{"mesure":"hanche","min":60,"max":110},{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":70,"max":110}],"alignementCles":["Back flat, parallel to the floor.","Hips above the heels.","Neck in line with the spine."],"precautions":["Bend the knees to keep the back flat."]},{"id":"chaturanga","nom":"Four-Limbed Staff Pose","alignement":[{"mesure":"coude","min":70,"max":110},{"mesure":"hanche","min":160,"max":180},{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":70,"max":100}],"alignementCles":["Elbows above the wrists, close to the ribs.","Body in one straight line.","Shoulders at elbow height, not lower."],"precautions":["Lower the knees if the shoulders or wrists hurt."]},{"id":"chien-tete-en-haut","nom":"Upward-Facing Dog","alignement":[{"mesure":"coude","min":160,"max":180},{"mesure":"genou","min":150,"max":180}],"alignementCles":["Shoulders above the wrists.","Thighs lifted off the floor.","Shoulders away from the ears."],"precautions":["Do Cobra instead if the lower back or wrists hurt."]},{"id":"chien-tete-en-bas","nom":"Downward-Facing Dog","alignement":[{"mesure":"hanche","min":50,"max":100},{"mesure":"genou","min":150,"max":180},{"mesure":"epaule","min":150,"max":180}],"alignementCles":["Hands shoulder-width, feet hip-width.","Hips high, back long.","Head between the arms."],"precautions":["Rest on the forearms if the wrists hurt.","Avoid with high blood pressure that is not under control."]},{"id":"guerrier-1","nom":"Warrior I","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":155,"max":180},{"mesure":"epaule","min":150,"max":180},{"mesure":"tibiaAvant","min":0,"max":15},{"mesure":"buste","min":0,"max":15}],"alignementCles":["Front knee above the ankle.","Hips facing forward.","Back heel grounded."],"precautions":["Shorten the stance if the knees or hips hurt."]},{"id":"padangusthasana","nom":"Big Toe Pose","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":0,"max":60}],"alignementCles":["Feet hip-width, parallel.","Fold from the hips.","Elbows wide."],"precautions":["Bend the knees with a sensitive back."]},{"id":"padahastasana","nom":"Hand Under Foot Pose","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":0,"max":60}],"alignementCles":["Hands fully under the feet.","Weight towards the toes.","Neck relaxed."],"precautions":["Skip it if your wrists are sore."]},{"id":"utthita-trikonasana","nom":"Extended Triangle","alignement":[{"mesure":"genouLePlusPlie","min":160,"max":180},{"mesure":"brasVerticaux","min":0,"max":20},{"mesure":"buste","min":50,"max":100}],"alignementCles":["Front heel in line with the back arch.","Both legs straight.","Shoulders stacked."],"precautions":["Look down if the neck is tense."]},{"id":"parivrtta-trikonasana","nom":"Revolved Triangle","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":70,"max":115}],"alignementCles":["Hips square to the front.","Spine long before twisting.","Shoulders stacked."],"precautions":["Be gentle with back problems.","Avoid deep twists during pregnancy."]},{"id":"utthita-parsvakonasana","nom":"Extended Side Angle","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":115},{"mesure":"tibiaAvant","min":0,"max":15},{"mesure":"genouLePlusTendu","min":155,"max":180}],"alignementCles":["Front knee above the ankle.","One line from back foot to fingertips.","Chest open."],"precautions":["Use the forearm on the thigh if the knee or back is sensitive."]},{"id":"parivrtta-parsvakonasana","nom":"Revolved Side Angle","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee above the ankle.","Elbow outside the knee.","Spine long."],"precautions":["Avoid deep twists during pregnancy."]},{"id":"prasarita-padottanasana","nom":"Wide-Legged Forward Bend","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":0,"max":60}],"alignementCles":["Feet parallel and wide.","Hands under the shoulders.","Back long."],"precautions":["Come up slowly if you feel dizzy."]},{"id":"parsvottanasana","nom":"Intense Side Stretch","alignement":[{"mesure":"genouLePlusPlie","min":155,"max":180},{"mesure":"hanche","min":0,"max":60}],"alignementCles":["Hips square to the front.","Front leg straight, not locked.","Back long."],"precautions":["Use blocks if the back rounds."]},{"id":"utthita-hasta-padangusthasana","nom":"Extended Hand-to-Big-Toe Pose","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":0,"max":25}],"alignementCles":["Standing leg straight and strong.","Hips level.","Chest lifted."],"precautions":["Hold the knee or use a strap if needed."]},{"id":"ardha-baddha-padmottanasana","nom":"Half Bound Lotus Forward Bend","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180}],"alignementCles":["Lifted knee pointing down.","Standing leg strong.","Hips level."],"precautions":["Skip the lotus with any knee pain."]},{"id":"virabhadrasana-2","nom":"Warrior II","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":155,"max":180},{"mesure":"brasHorizontaux","min":0,"max":15},{"mesure":"tibiaAvant","min":0,"max":15},{"mesure":"buste","min":0,"max":12}],"alignementCles":["Front knee above the ankle.","Arms at shoulder height.","Shoulders above the hips."],"precautions":["Shorten the stance if the knees hurt."]},{"id":"vrksasana","nom":"Tree Pose","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"hanchesNiveau","min":0,"max":10},{"mesure":"epaulesNiveau","min":0,"max":10},{"mesure":"buste","min":0,"max":10}],"alignementCles":["Foot above or below the knee.","Hips level.","Spine tall."],"precautions":["Keep a hand on a wall if needed."]},{"id":"virabhadrasana-3","nom":"Warrior III","alignement":[{"mesure":"genou","min":165,"max":180},{"mesure":"buste","min":70,"max":105}],"alignementCles":["One line from hands to back heel.","Hips level.","Standing leg firm."],"precautions":["Keep the hands on blocks if balance is hard."]},{"id":"natarajasana","nom":"Dancer Pose","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":25,"max":75}],"alignementCles":["Standing leg strong.","Knee of the lifted leg in line with the hip.","Chest lifted."],"precautions":["Be careful with lower back pain."]},{"id":"garudasana","nom":"Eagle Pose","alignement":[{"mesure":"buste","min":0,"max":20}],"alignementCles":["Knees bent and stacked.","Elbows at shoulder height.","Hips square."],"precautions":["Rest the toes on the floor if the knees hurt."]},{"id":"ardha-chandrasana","nom":"Half Moon Pose","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"brasVerticaux","min":0,"max":20},{"mesure":"buste","min":70,"max":105}],"alignementCles":["Hips stacked.","Hand under the shoulder.","Lifted leg at hip height."],"precautions":["Use a block or a wall for support."]},{"id":"malasana","nom":"Garland Pose","alignement":[{"mesure":"genou","min":0,"max":85},{"mesure":"buste","min":0,"max":30}],"alignementCles":["Knees in line with the toes.","Chest lifted.","Heels down or on a blanket."],"precautions":["Sit on a block if the knees are sensitive."]},{"id":"anjaneyasana","nom":"Low Lunge","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":125},{"mesure":"tibiaAvant","min":0,"max":20},{"mesure":"buste","min":0,"max":20}],"alignementCles":["Front knee above the ankle.","Hips sinking forward.","Back knee padded."],"precautions":["Put a blanket under the back knee."]},{"id":"dandasana","nom":"Staff Pose","alignement":[{"mesure":"hanche","min":75,"max":110},{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":0,"max":15}],"alignementCles":["Sit on the sit bones.","Legs together, feet flexed.","Spine tall."],"precautions":["Sit on a cushion if the back rounds."]},{"id":"paschimottanasana","nom":"Seated Forward Bend","alignement":[{"mesure":"genou","min":150,"max":180},{"mesure":"hanche","min":0,"max":75}],"alignementCles":["Fold from the hips.","Spine long.","Feet flexed."],"precautions":["Bend the knees with a sensitive back."]},{"id":"purvottanasana","nom":"Upward Plank","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"genou","min":160,"max":180},{"mesure":"coude","min":160,"max":180}],"alignementCles":["Hands under the shoulders.","Hips lifted.","Legs straight and together."],"precautions":["Bend the knees if the wrists or shoulders are sensitive."]},{"id":"ardha-baddha-padma-paschimottanasana","nom":"Half Bound Lotus Seated Forward Bend","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180}],"alignementCles":["Bent knee relaxed down.","Spine long.","Fold over the straight leg."],"precautions":["Skip the lotus with any knee pain."]},{"id":"triang-mukhaikapada-paschimottanasana","nom":"Three-Limbed Forward Bend","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"hanche","min":15,"max":70}],"alignementCles":["Hips level.","Bent knee pointing forward.","Spine long."],"precautions":["Sit on a cushion if the knee is sensitive."]},{"id":"janu-sirsasana","nom":"Head-to-Knee Pose","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"buste","min":40,"max":120}],"alignementCles":["Foot against the inner thigh.","Chest towards the straight leg.","Spine long."],"precautions":["Put a cushion under the bent knee if needed."]},{"id":"marichyasana-a","nom":"Marichi's Pose A","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"hanche","min":15,"max":70}],"alignementCles":["Bent knee pointing up.","Spine long.","Shoulders relaxed."],"precautions":["Hold the knee instead of binding."]},{"id":"marichyasana-c","nom":"Marichi's Pose C","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"buste","min":0,"max":15}],"alignementCles":["Sit tall.","Twist from the belly.","Both sit bones down."],"precautions":["Be gentle with back problems.","Avoid deep twists during pregnancy."]},{"id":"navasana","nom":"Boat Pose","alignement":[{"mesure":"hanche","min":55,"max":100},{"mesure":"genou","min":150,"max":180}],"alignementCles":["Chest lifted.","Back long.","Shins parallel to the floor or higher."],"precautions":["Bend the knees with lower back pain."]},{"id":"baddha-konasana","nom":"Bound Angle Pose","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Soles of the feet together.","Spine tall.","Knees relaxed down."],"precautions":["Support the knees with cushions."]},{"id":"upavistha-konasana","nom":"Wide-Angle Seated Forward Bend","alignement":[{"mesure":"genou","min":160,"max":180}],"alignementCles":["Kneecaps pointing up.","Fold from the hips.","Back long."],"precautions":["Bend the knees slightly if the back rounds."]},{"id":"gomukhasana","nom":"Cow Face Pose","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Knees stacked.","Both sit bones down.","Upper elbow pointing up."],"precautions":["Use a strap for the hands.","Sit on a cushion if the knees hurt."]},{"id":"ardha-matsyendrasana","nom":"Half Lord of the Fishes","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Sit tall.","Twist from the belly.","Both sit bones down."],"precautions":["Be gentle with back problems.","Avoid deep twists during pregnancy."]},{"id":"balasana","nom":"Child's Pose","alignement":[{"mesure":"hanche","min":0,"max":45}],"alignementCles":["Hips towards the heels.","Forehead on the floor.","Arms relaxed."],"precautions":["Put a cushion under the hips if the knees hurt."]},{"id":"phalakasana","nom":"Plank Pose","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"coude","min":160,"max":180},{"mesure":"brasVerticaux","min":0,"max":15}],"alignementCles":["Shoulders above the wrists.","Body in one straight line.","Belly drawn in."],"precautions":["Lower the knees if the wrists or back hurt."]},{"id":"vasisthasana","nom":"Side Plank","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"coude","min":160,"max":180},{"mesure":"brasVerticaux","min":0,"max":20}],"alignementCles":["Hand under the shoulder.","Hips lifted.","Body in one line."],"precautions":["Lower the bottom knee if the wrist hurts."]},{"id":"marjaryasana","nom":"Cat Pose","alignement":[{"mesure":"brasVerticaux","min":0,"max":15},{"mesure":"genou","min":75,"max":105}],"alignementCles":["Hands under the shoulders.","Knees under the hips.","Back rounded evenly."],"precautions":["Pad the knees with a blanket."]},{"id":"bitilasana","nom":"Cow Pose","alignement":[{"mesure":"brasVerticaux","min":0,"max":15},{"mesure":"genou","min":75,"max":105}],"alignementCles":["Hands under the shoulders.","Knees under the hips.","Neck long."],"precautions":["Move gently with a sensitive lower back."]},{"id":"bhujangasana","nom":"Cobra Pose","alignement":[{"mesure":"coude","min":85,"max":170},{"mesure":"genou","min":160,"max":180}],"alignementCles":["Elbows close to the body.","Shoulders away from the ears.","Legs on the floor."],"precautions":["Stay low with lower back pain.","Avoid lying on the belly during pregnancy."]},{"id":"salabhasana","nom":"Locust Pose","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"coude","min":150,"max":180}],"alignementCles":["Neck long.","Legs straight.","Chest and legs lift together."],"precautions":["Avoid lying on the belly during pregnancy."]},{"id":"dhanurasana","nom":"Bow Pose","alignement":[{"mesure":"genou","min":45,"max":100},{"mesure":"hanche","min":120,"max":175}],"alignementCles":["Knees hip-width.","Feet kick into the hands.","Chest lifted."],"precautions":["Be careful with back problems.","Avoid during pregnancy."]},{"id":"ustrasana","nom":"Camel Pose","alignement":[{"mesure":"hanche","min":120,"max":180}],"alignementCles":["Hips above the knees.","Chest lifted.","Neck relaxed."],"precautions":["Keep the hands on the lower back with neck or back problems."]},{"id":"eka-pada-rajakapotasana","nom":"Pigeon Pose","alignement":[{"mesure":"buste","min":0,"max":25}],"alignementCles":["Hips level.","Front foot flexed.","Back leg straight behind."],"precautions":["Use a cushion under the hip.","Skip it with knee pain."]},{"id":"setu-bandha-sarvangasana","nom":"Bridge Pose","alignement":[{"mesure":"hanche","min":145,"max":180},{"mesure":"tibiaAvant","min":0,"max":25}],"alignementCles":["Feet under the knees.","Knees hip-width.","Head still."],"precautions":["Don't turn the head in the pose."]},{"id":"urdhva-dhanurasana","nom":"Wheel Pose","alignement":[{"mesure":"coude","min":155,"max":180}],"alignementCles":["Hands under the shoulders.","Knees in line with the feet.","Arms as straight as possible."],"precautions":["Avoid with back, wrist or shoulder problems.","Warm up well before."]},{"id":"supta-padangusthasana","nom":"Reclining Big Toe Pose","alignement":[{"mesure":"genouLePlusPlie","min":150,"max":180}],"alignementCles":["Lower leg long on the floor.","Hips level.","Shoulders down."],"precautions":["Use a strap and bend the knee if needed."]},{"id":"matsyasana","nom":"Fish Pose","alignement":[{"mesure":"genou","min":160,"max":180}],"alignementCles":["Weight in the forearms.","Chest lifted.","Little weight on the head."],"precautions":["Avoid with neck problems."]},{"id":"marichyasana-d","nom":"Marichi's Pose D","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Sit tall.","Lotus foot high on the hip.","Twist from the belly."],"precautions":["Skip the half lotus with any knee pain.","Avoid deep twists during pregnancy."]},{"id":"ubhaya-padangusthasana","nom":"Both Big Toes Pose","alignement":[{"mesure":"genou","min":155,"max":180},{"mesure":"hanche","min":20,"max":60}],"alignementCles":["Long spine.","Balance on the sit bones.","Shoulders relaxed."],"precautions":["Avoid with lower back pain.","Keep the knees bent if the hamstrings are tight."]},{"id":"urdhva-mukha-paschimottanasana","nom":"Upward-Facing Forward Bend","alignement":[{"mesure":"genou","min":150,"max":180}],"alignementCles":["Long spine.","Legs together.","Balance on the sit bones."],"precautions":["Avoid with lower back pain.","Skip during pregnancy."]},{"id":"sukhasana","nom":"Easy Pose","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Sit bones grounded.","Long spine.","Relaxed shoulders."],"precautions":["Use a cushion with knee or hip discomfort."]},{"id":"virasana","nom":"Hero Pose","alignement":[{"mesure":"buste","min":0,"max":15},{"mesure":"genou","min":0,"max":40}],"alignementCles":["Knees together.","Feet straight back.","Long spine."],"precautions":["Use a cushion or skip with knee pain."]},{"id":"ananda-balasana","nom":"Happy Baby","alignement":[{"mesure":"genou","min":70,"max":130},{"mesure":"hanche","min":10,"max":70}],"alignementCles":["Knees wide.","Ankles over the knees.","Lower back relaxed."],"precautions":["Avoid with neck injuries.","Skip in late pregnancy."]},{"id":"viparita-karani","nom":"Legs Up the Wall","alignement":[{"mesure":"hanche","min":75,"max":115},{"mesure":"genou","min":150,"max":180}],"alignementCles":["Back relaxed on the floor.","Legs gently straight.","Arms open, palms up."],"precautions":["Avoid with glaucoma or high blood pressure.","Come down slowly."]},{"id":"apanasana","nom":"Knees-to-Chest Pose","alignement":[{"mesure":"hanche","min":30,"max":80}],"alignementCles":["Back flat on the floor.","Shoulders relaxed.","Knees together."],"precautions":["Hold behind the thighs with knee pain.","Skip in late pregnancy."]},{"id":"viparita-virabhadrasana","nom":"Reverse Warrior","alignement":[{"mesure":"genouLePlusPlie","min":85,"max":125},{"mesure":"genouLePlusTendu","min":155,"max":180}],"alignementCles":["Front knee over the ankle.","Long side body.","Shoulders relaxed."],"precautions":["Avoid with knee or hip injuries.","Keep the neck neutral."]},{"id":"utkata-konasana","nom":"Goddess Pose","alignement":[{"mesure":"genou","min":85,"max":130},{"mesure":"tibiaAvant","min":0,"max":20},{"mesure":"buste","min":0,"max":12}],"alignementCles":["Knees over the toes.","Long spine.","Shoulders relaxed."],"precautions":["Go less deep with knee pain."]},{"id":"ardha-hanumanasana","nom":"Half Splits","alignement":[{"mesure":"genouLePlusTendu","min":155,"max":180},{"mesure":"genouLePlusPlie","min":70,"max":110},{"mesure":"buste","min":20,"max":110}],"alignementCles":["Hips over the back knee.","Front toes up.","Long spine."],"precautions":["Go gently with hamstring injuries.","Pad the knee if it is sensitive."]},{"id":"ardha-pincha-mayurasana","nom":"Dolphin Pose","alignement":[{"mesure":"hanche","min":45,"max":100},{"mesure":"coude","min":75,"max":110}],"alignementCles":["Elbows shoulder-width apart.","Hips high.","Head relaxed."],"precautions":["Avoid with shoulder or neck injuries.","Avoid with high blood pressure."]},{"id":"uttana-shishosana","nom":"Puppy Pose","alignement":[{"mesure":"genou","min":75,"max":105},{"mesure":"coude","min":150,"max":180}],"alignementCles":["Hips over the knees.","Arms long.","Neck relaxed."],"precautions":["Avoid with shoulder or knee injuries."]},{"id":"salamba-bhujangasana","nom":"Sphinx Pose","alignement":[{"mesure":"coude","min":70,"max":115},{"mesure":"hanche","min":140,"max":180}],"alignementCles":["Elbows under the shoulders.","Legs relaxed.","Long neck."],"precautions":["Come down with any lower back pain.","Skip in pregnancy."]},{"id":"parsva-balasana","nom":"Thread the Needle","alignement":[{"mesure":"genou","min":75,"max":105}],"alignementCles":["Hips over the knees.","Shoulder on the floor.","Neck relaxed."],"precautions":["Avoid with shoulder or neck injuries.","Pad the knees if needed."]},{"id":"svarga-dvijasana","nom":"Bird of Paradise","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":0,"max":12}],"alignementCles":["Standing leg strong.","Chest lifted.","Shoulders open."],"precautions":["Avoid with hamstring, hip or shoulder injuries.","Keep the lifted knee bent while learning."]},{"id":"parivrtta-svarga-dvijasana","nom":"Revolved Bird of Paradise","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":0,"max":12}],"alignementCles":["Standing leg strong.","Long spine.","Hips level."],"precautions":["Avoid with back, hip or shoulder injuries."]},{"id":"ashta-chandrasana","nom":"Crescent Lunge","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":155,"max":180},{"mesure":"tibiaAvant","min":0,"max":15},{"mesure":"buste","min":0,"max":20}],"alignementCles":["Front knee over the ankle.","Hips facing forward.","Long spine."],"precautions":["Put the back knee down if balance is hard.","Go gently with knee pain."]},{"id":"indudalasana","nom":"Standing Crescent Moon","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":10,"max":35},{"mesure":"hanchesNiveau","min":0,"max":10}],"alignementCles":["Feet together.","Long side body.","Chest facing forward."],"precautions":["Bend gently with back or shoulder injuries."]},{"id":"parivrtta-ardha-chandrasana","nom":"Revolved Half Moon","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":75,"max":115}],"alignementCles":["Standing leg straight.","Hips level.","Lifted leg active."],"precautions":["Avoid with back or ankle injuries.","Practise near a wall."]},{"id":"parivrtta-hasta-padangusthasana","nom":"Revolved Standing Hand to Big Toe","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":0,"max":25}],"alignementCles":["Standing leg strong.","Hips level.","Long spine."],"precautions":["Avoid with hamstring or back injuries.","Practise near a wall."]},{"id":"urdhva-prasarita-eka-padasana","nom":"Standing Splits","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":0,"max":40}],"alignementCles":["Hips square.","Standing leg firm.","Head relaxed."],"precautions":["Avoid with high blood pressure.","Use blocks under the hands."]},{"id":"dandayamana-dhanurasana","nom":"Standing Bow","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":35,"max":85}],"alignementCles":["Standing leg firm.","Hips level.","Chest open."],"precautions":["Avoid with lower back or knee injuries.","Practise near a wall."]},{"id":"utthita-tadasana","nom":"Five-Pointed Star","alignement":[{"mesure":"genou","min":165,"max":180},{"mesure":"brasHorizontaux","min":0,"max":15},{"mesure":"buste","min":0,"max":12},{"mesure":"epaulesNiveau","min":0,"max":10}],"alignementCles":["Feet wide and parallel.","Arms at shoulder height.","Long spine."],"precautions":["Lower the arms if the shoulders tire."]},{"id":"agnistambhasana","nom":"Fire Log","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Shins stacked.","Feet flexed.","Long spine."],"precautions":["Avoid with knee pain: cross the legs simply instead."]},{"id":"parighasana","nom":"Gate Pose","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"buste","min":25,"max":55}],"alignementCles":["Hips over the knee.","Chest facing forward.","Long side body."],"precautions":["Use a cushion with knee pain."]},{"id":"krounchasana","nom":"Heron Pose","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"buste","min":0,"max":20}],"alignementCles":["Long spine.","Lifted leg active.","Shoulders relaxed."],"precautions":["Avoid with knee or hamstring injuries."]},{"id":"hindolasana","nom":"Rock the Baby","alignement":[{"mesure":"buste","min":0,"max":20}],"alignementCles":["Long spine.","Shin close to the chest.","Relaxed shoulders."],"precautions":["Go gently with knee pain."]},{"id":"bharadvajasana","nom":"Bharadvaja's Twist","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Long spine.","Both sit bones heavy.","Shoulders relaxed."],"precautions":["Avoid deep twists during pregnancy or with back injuries."]},{"id":"skandasana","nom":"Side Lunge","alignement":[{"mesure":"genouLePlusPlie","min":40,"max":85},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"buste","min":0,"max":30}],"alignementCles":["Bent knee over the toes.","Straight-leg toes up.","Chest lifted."],"precautions":["Go gently with knee or groin pain."]},{"id":"vajrasana","nom":"Thunderbolt Pose","alignement":[{"mesure":"buste","min":0,"max":15},{"mesure":"genou","min":0,"max":45}],"alignementCles":["Knees together.","Long spine.","Relaxed shoulders."],"precautions":["Use a cushion or skip with knee pain."]},{"id":"akarna-dhanurasana","nom":"Archer Pose","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180}],"alignementCles":["Long spine.","Straight leg grounded.","Shoulders relaxed."],"precautions":["Avoid with hip or hamstring injuries."]},{"id":"sarpasana","nom":"Snake Pose","alignement":[{"mesure":"genou","min":165,"max":180}],"alignementCles":["Legs grounded.","Shoulders back.","Long neck."],"precautions":["Avoid with lower back injuries.","Skip in pregnancy."]},{"id":"chakravakasana","nom":"Tabletop","alignement":[{"mesure":"hanche","min":75,"max":110},{"mesure":"brasVerticaux","min":0,"max":15},{"mesure":"buste","min":70,"max":110}],"alignementCles":["Hands under the shoulders.","Knees under the hips.","Flat back."],"precautions":["Use a cushion under sensitive knees or fists for sore wrists."]},{"id":"utthan-pristhasana","nom":"Lizard Pose","alignement":[{"mesure":"tibiaAvant","min":0,"max":25},{"mesure":"genouLePlusTendu","min":120,"max":180}],"alignementCles":["Front knee over the ankle.","Long spine.","Neck relaxed."],"precautions":["Go gently with hip or knee pain."]},{"id":"vyaghrasana","nom":"Tiger Pose","alignement":[{"mesure":"coude","min":160,"max":180},{"mesure":"buste","min":75,"max":105}],"alignementCles":["Hands under the shoulders.","Hips level.","Long neck."],"precautions":["Avoid with knee or wrist injuries."]},{"id":"parivrtta-utkatasana","nom":"Revolved Chair","alignement":[{"mesure":"genou","min":80,"max":130},{"mesure":"buste","min":25,"max":60}],"alignementCles":["Knees side by side.","Weight in the heels.","Chest open, thumbs near the sternum."],"precautions":["Twist less if the lower back or knees complain."]},{"id":"eka-pada-utkatasana","nom":"Figure Four","alignement":[{"mesure":"genouLePlusTendu","min":80,"max":130},{"mesure":"buste","min":10,"max":45}],"alignementCles":["Standing knee over the ankle.","Lifted foot flexed.","Hips level."],"precautions":["Stay higher or keep a hand on a wall if balance is hard.","Avoid with knee pain in the crossed leg."]},{"id":"ragdoll-fold","nom":"Ragdoll Fold","alignement":[{"mesure":"genou","min":100,"max":170},{"mesure":"hanche","min":0,"max":45}],"alignementCles":["Knees soft.","Neck relaxed.","Weight slightly forward on the feet."],"precautions":["Roll up slowly to avoid dizziness.","Avoid with high blood pressure or glaucoma."]},{"id":"parivrtta-uttanasana","nom":"Revolved Forward Fold","alignement":[{"mesure":"genou","min":150,"max":180},{"mesure":"hanche","min":0,"max":50}],"alignementCles":["Hand under the shoulder.","Hips level.","Top arm in line with the bottom arm."],"precautions":["Come up slowly.","Avoid with low back injuries."]},{"id":"down-dog-bent-knees","nom":"Downward Dog with Bent Knees","alignement":[{"mesure":"epaule","min":150,"max":180}],"alignementCles":["Long, straight back.","Hands shoulder-width apart.","Head between the arms."],"precautions":["Rest in Child's Pose if the wrists or shoulders tire."]},{"id":"eka-pada-adho-mukha-svanasana","nom":"Three-Legged Dog","alignement":[{"mesure":"coude","min":155,"max":180},{"mesure":"epaule","min":150,"max":180},{"mesure":"genouLePlusTendu","min":160,"max":180}],"alignementCles":["Hips level.","Lifted leg in line with the back.","Shoulders away from the ears."],"precautions":["Lower the leg if the wrists or shoulders hurt."]},{"id":"plank-on-knees","nom":"Plank on the Knees","alignement":[{"mesure":"hanche","min":145,"max":180},{"mesure":"brasVerticaux","min":0,"max":15}],"alignementCles":["Straight line from head to knees.","Shoulders over the wrists.","Neck long."],"precautions":["Pad the knees if they are sensitive.","Rest if the wrists hurt."]},{"id":"forearm-plank","nom":"Forearm Plank","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"coude","min":75,"max":105}],"alignementCles":["Straight line from head to heels.","Elbows under the shoulders.","Hips neither too high nor too low."],"precautions":["Lower the knees if the lower back sags.","Avoid with shoulder injuries."]},{"id":"side-plank-on-knee","nom":"Side Plank on the Knee","alignement":[{"mesure":"hanche","min":145,"max":180}],"alignementCles":["Hand under the shoulder.","Hips lifted.","Top arm in line with the bottom arm."],"precautions":["Avoid with wrist or shoulder injuries."]},{"id":"side-forearm-plank","nom":"Side Forearm Plank","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"genou","min":160,"max":180}],"alignementCles":["Elbow under the shoulder.","Body in one line.","Top hip over the bottom hip."],"precautions":["Lower the bottom knee if you need to."]},{"id":"ardha-bhujangasana","nom":"Low Cobra","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":55,"max":87}],"alignementCles":["Elbows hugging the ribs.","Shoulders away from the ears.","Hips on the floor."],"precautions":["Stay low if the lower back is sensitive.","Avoid in late pregnancy."]},{"id":"ardha-salabhasana","nom":"Half Locust","alignement":[{"mesure":"genou","min":165,"max":180},{"mesure":"hanche","min":140,"max":175}],"alignementCles":["Hips down.","Lifted leg long.","Neck relaxed."],"precautions":["Lift less if the lower back hurts."]},{"id":"supported-camel","nom":"Supported Camel","alignement":[{"mesure":"genou","min":75,"max":105},{"mesure":"hanche","min":140,"max":180}],"alignementCles":["Hips over the knees.","Chest lifting.","Neck long."],"precautions":["Avoid with neck or lower back injuries.","Pad the knees if needed."]},{"id":"eka-pada-setu-bandha-sarvangasana","nom":"One-Legged Bridge","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":125},{"mesure":"genouLePlusTendu","min":155,"max":180}],"alignementCles":["Hips level.","Standing knee over the ankle.","Lifted leg straight."],"precautions":["Avoid with neck injuries."]},{"id":"ashva-sanchalanasana","nom":"Equestrian Lunge","alignement":[{"mesure":"tibiaAvant","min":0,"max":20},{"mesure":"genouLePlusTendu","min":120,"max":180}],"alignementCles":["Front knee over the ankle.","Chest forward and long.","Back knee padded."],"precautions":["Pad the back knee.","Lift the hands onto blocks if the floor is far."]},{"id":"parivrtta-ashta-chandrasana","nom":"Revolved Crescent Lunge","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee over the ankle.","Hips square.","Thumbs near the sternum."],"precautions":["Avoid with low back or knee injuries."]},{"id":"lizard-on-knee","nom":"Lizard on the Knee","alignement":[{"mesure":"tibiaAvant","min":0,"max":20}],"alignementCles":["Front knee over the ankle.","Long back.","Back knee padded."],"precautions":["Pad the back knee.","Ease off with sharp hip or knee pain."]},{"id":"baddha-virabhadrasana","nom":"Humble Warrior","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":125},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee over the ankle.","Back heel rooted.","Neck relaxed."],"precautions":["Avoid with high blood pressure or shoulder injuries."]},{"id":"airplane-warrior-3","nom":"Airplane Warrior III","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":70,"max":105}],"alignementCles":["Hips level.","Back leg in line with the spine.","Standing knee soft."],"precautions":["Keep the hands on a wall or the hips if balance is hard."]},{"id":"ardha-chandra-chapasana","nom":"Sugarcane Pose","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":80,"max":125}],"alignementCles":["Standing leg strong.","Bottom hand under the shoulder.","Chest open."],"precautions":["Use a block under the bottom hand.","Avoid with knee or low back injuries."]},{"id":"kickstand-tree","nom":"Kickstand Tree","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":0,"max":12},{"mesure":"hanchesNiveau","min":0,"max":10}],"alignementCles":["Hips level.","Standing leg straight but not locked.","Spine tall."],"precautions":["Stand near a wall if needed."]},{"id":"standing-knee-to-chest","nom":"Standing Knee to Chest","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180},{"mesure":"buste","min":0,"max":15}],"alignementCles":["Standing leg strong.","Shoulders relaxed.","Spine tall."],"precautions":["Hold a wall if balance is hard."]},{"id":"parivrtta-prasarita-padottanasana","nom":"Revolved Wide-Legged Forward Bend","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":0,"max":60}],"alignementCles":["Feet parallel.","Hips level.","Arms in one line."],"precautions":["Come up slowly.","Avoid with low back injuries."]},{"id":"parivrtta-janu-sirsasana","nom":"Revolved Head-to-Knee","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180}],"alignementCles":["Both sit bones grounded.","Chest open.","Top arm over the ear."],"precautions":["Bend the long knee if the hamstrings are tight."]},{"id":"ardha-navasana","nom":"Half Boat","alignement":[{"mesure":"hanche","min":50,"max":100},{"mesure":"buste","min":10,"max":55}],"alignementCles":["Chest lifted.","Shins parallel to the floor.","Shoulders relaxed."],"precautions":["Keep the toes on the floor if the lower back strains."]},{"id":"parivrtta-sukhasana","nom":"Easy Seated Twist","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Spine tall.","Both sit bones grounded.","Shoulders relaxed."],"precautions":["Twist gently with back injuries.","Avoid deep twists in pregnancy."]},{"id":"ardha-padmasana","nom":"Half Lotus","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Spine tall.","Knees as low as is comfortable.","Shoulders relaxed."],"precautions":["Avoid with knee injuries.","Stop at once if you feel pain in the knee."]},{"id":"utthita-chakravakasana","nom":"Balancing Table","alignement":[{"mesure":"genouLePlusTendu","min":155,"max":180},{"mesure":"buste","min":65,"max":110}],"alignementCles":["Hips level.","Arm and leg in line with the back.","Neck long."],"precautions":["Pad the knee.","Keep the hand down if the shoulder hurts."]},{"id":"eka-pada-pavanamuktasana","nom":"One Knee to Chest","alignement":[{"mesure":"genouLePlusTendu","min":160,"max":180}],"alignementCles":["Head on the floor.","Shoulders relaxed.","Long leg active."],"precautions":["Hold behind the thigh if the knee is sensitive."]},{"id":"ardha-purvottanasana","nom":"Reverse Table","alignement":[{"mesure":"hanche","min":155,"max":180},{"mesure":"genou","min":75,"max":110},{"mesure":"coude","min":155,"max":180}],"alignementCles":["Knees over the ankles.","Hips level with the shoulders.","Shoulders over the wrists."],"precautions":["Keep the chin in if the neck is sensitive.","Avoid with wrist injuries."]},{"id":"supported-side-angle","nom":"Supported Side Angle","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee over the ankle.","Chest open.","Back foot rooted."],"precautions":["Don't lean heavily on the thigh.","Avoid with knee injuries."]},{"id":"cactus-mountain","nom":"Cactus Arms","alignement":[{"mesure":"buste","min":0,"max":12},{"mesure":"coude","min":75,"max":110},{"mesure":"epaule","min":75,"max":110}],"alignementCles":["Elbows in line with the shoulders.","Palms facing forward.","Weight even on both feet."],"precautions":["Lower the elbows a little if the shoulders pinch."]},{"id":"tiptoe-mountain","nom":"Tiptoe Mountain","alignement":[{"mesure":"genou","min":165,"max":180},{"mesure":"hanche","min":165,"max":180},{"mesure":"buste","min":0,"max":12}],"alignementCles":["Ankles straight, not rolling outwards.","Belly gently drawn in.","Crown of the head reaching up."],"precautions":["Stay near a wall if balance is hard.","Go gently with ankle or foot injuries."]},{"id":"anuvittasana","nom":"Standing Backbend","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":125,"max":170}],"alignementCles":["Feet hip-width apart.","Elbows drawing towards each other.","Neck long, chin slightly tucked."],"precautions":["Stay higher with lower back or neck pain.","Come up slowly if you feel dizzy."]},{"id":"chair-on-tiptoes","nom":"Chair on Tiptoes","alignement":[{"mesure":"genou","min":60,"max":120},{"mesure":"buste","min":5,"max":50}],"alignementCles":["Knees in line with the toes.","Heels lifted to the same height.","Shoulders away from the ears."],"precautions":["Put the heels down with knee or ankle pain."]},{"id":"prapadasana","nom":"Tiptoe Squat","alignement":[{"mesure":"genou","min":25,"max":70},{"mesure":"buste","min":0,"max":25}],"alignementCles":["Hips resting above the heels.","Spine tall.","Gaze steady."],"precautions":["Avoid with knee, ankle or toe injuries.","Keep the fingertips on the floor for support."]},{"id":"baddha-parsvakonasana","nom":"Bound Side Angle","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"genouLePlusTendu","min":160,"max":180},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee over the ankle.","Back leg straight and active.","Chest turned to the side, not to the floor."],"precautions":["Skip the bind with shoulder injuries.","Shorten the stance if the knee complains."]},{"id":"baddha-trikonasana","nom":"Bound Triangle","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"buste","min":60,"max":110}],"alignementCles":["Both legs straight, knees not locked.","Both sides of the waist long.","Top shoulder rolling back."],"precautions":["Use a strap between the hands.","Avoid with shoulder or hamstring injuries."]},{"id":"parivrtta-anjaneyasana","nom":"Low Lunge Twist","alignement":[{"mesure":"genouLePlusPlie","min":80,"max":120},{"mesure":"tibiaAvant","min":0,"max":15}],"alignementCles":["Front knee over the ankle.","Back knee resting on the floor.","Spine long, not rounded."],"precautions":["Pad the back knee.","Avoid deep twists during pregnancy."]},{"id":"low-lunge-quad-stretch","nom":"Low Lunge Quad Stretch","alignement":[{"mesure":"buste","min":0,"max":25}],"alignementCles":["Front knee over the ankle.","Hips facing forward.","Chest lifted."],"precautions":["Put a thick cushion under the back knee.","Avoid with knee injuries."]},{"id":"parivrtta-adho-mukha-svanasana","nom":"Twisted Downward Dog","alignement":[{"mesure":"genou","min":160,"max":180},{"mesure":"hanche","min":55,"max":100}],"alignementCles":["Hips high and level.","Supporting arm straight.","Neck relaxed."],"precautions":["Hold the thigh instead of the shin if it is too far.","Avoid with shoulder or wrist injuries, or uncontrolled high blood pressure."]},{"id":"open-hip-dog","nom":"Open-Hip Dog","alignement":[{"mesure":"genouLePlusTendu","min":165,"max":180}],"alignementCles":["Both arms straight.","Shoulders level.","Lifted knee pointing up and out."],"precautions":["Avoid with wrist or shoulder injuries.","Rest if you feel dizzy."]},{"id":"hovering-tabletop","nom":"Hovering Tabletop","alignement":[{"mesure":"genou","min":65,"max":110},{"mesure":"hanche","min":65,"max":110},{"mesure":"coude","min":155,"max":180}],"alignementCles":["Hands under the shoulders.","Knees under the hips.","Back level."],"precautions":["Lower the knees if the wrists or the back hurt."]},{"id":"eka-pada-phalakasana","nom":"One-Legged Plank","alignement":[{"mesure":"hanche","min":160,"max":180},{"mesure":"coude","min":160,"max":180},{"mesure":"brasVerticaux","min":0,"max":15}],"alignementCles":["Shoulders above the wrists.","Hips level.","Body in one long line."],"precautions":["Lower the leg or the knees if the lower back sags.","Avoid with wrist injuries."]},{"id":"viparita-shalabhasana","nom":"Superman Pose","alignement":[{"mesure":"genou","min":155,"max":180},{"mesure":"coude","min":150,"max":180}],"alignementCles":["Arms and legs at a similar height.","Neck in line with the spine.","Belly gently drawn in."],"precautions":["Lift less with lower back pain.","Avoid lying on the belly during pregnancy."]},{"id":"toe-stretch","nom":"Kneeling Toe Stretch","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Knees together.","Hips above the heels.","Spine tall."],"precautions":["Come out if the toes or the knees hurt.","Pad the knees."]},{"id":"ardha-ustrasana","nom":"Half Camel","alignement":[{"mesure":"genou","min":65,"max":105},{"mesure":"hanche","min":115,"max":175}],"alignementCles":["Knees hip-width apart.","Hips pressing forward.","Neck long."],"precautions":["Keep the hand on the lower back with back or neck pain.","Pad the knees."]},{"id":"parsva-sukhasana","nom":"Seated Side Bend","alignement":[{"mesure":"buste","min":12,"max":40}],"alignementCles":["Chest facing forward.","Top shoulder away from the ear.","Bottom elbow soft."],"precautions":["Sit on a cushion with hip or knee discomfort.","Bend gently with back pain."]},{"id":"seated-eagle-arms","nom":"Seated Eagle Arms","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Elbows at shoulder height.","Shoulders low.","Back long."],"precautions":["Hug the shoulders instead with a shoulder injury."]},{"id":"parsva-upavistha-konasana","nom":"Wide-Angle Side Bend","alignement":[{"mesure":"genou","min":160,"max":180}],"alignementCles":["Kneecaps and toes pointing up.","Both sides of the waist long.","Top shoulder stacked over the bottom one."],"precautions":["Bend the knees slightly if the hamstrings are tight.","Go gently with back or groin injuries."]},{"id":"mrigasana","nom":"Deer Pose","alignement":[{"mesure":"buste","min":0,"max":15}],"alignementCles":["Front shin parallel to the chest.","Spine tall.","Both knees on the floor."],"precautions":["Open the knees less with knee pain."]},{"id":"low-boat","nom":"Low Boat","alignement":[{"mesure":"genou","min":155,"max":180},{"mesure":"hanche","min":115,"max":165}],"alignementCles":["Shoulders off the floor.","Legs together.","Chin away from the chest."],"precautions":["Bend the knees with lower back pain.","Skip during pregnancy."]}];

// Sonnet 5.5, effort « low » : rapide et peu coûteux pour un court bilan.
const MODELE = "claude-sonnet-5-5";

const ORIGINES_AUTORISEES = [
    "https://yoga-ia-yvkl.netlify.app",
    "https://yogavela.app",      // le nom de domaine (acheté le 27 décembre 2026)
    "https://www.yogavela.app",
    "http://localhost:3000",
    "capacitor://localhost", // l'appli iPhone
    "https://localhost",     // l'appli Android
];

function entetesCors(origine: string | null): Record<string, string> {
    const autorisee = origine !== null && ORIGINES_AUTORISEES.includes(origine);
    return {
        "Access-Control-Allow-Origin": autorisee ? origine : ORIGINES_AUTORISEES[0],
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
    };
}

function reponse(corps: Record<string, unknown>, statut: number, origine: string | null): Response {
    return new Response(JSON.stringify(corps), {
        status: statut,
        headers: { ...entetesCors(origine), "Content-Type": "application/json" },
    });
}

function lireCleSecrete(): string | undefined {
    const cles = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (cles) {
        try {
            const dictionnaire = JSON.parse(cles);
            if (dictionnaire.default) return dictionnaire.default;
        } catch (_erreur) {
            // format inattendu : on essaie l'ancien nom
        }
    }
    return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

// Demande le bilan à Claude. Renvoie l'objet JSON de la réponse, ou une erreur claire.
async function demanderAClaude(claude: Anthropic, texteDemande: string): Promise<{ ok: boolean; reponse?: any; erreur?: string }> {
    const message = await claude.beta.messages.create({
        model: MODELE,
        max_tokens: 4000,
        // Si les filtres de sécurité de Claude refusent, Anthropic réessaie
        // automatiquement avec le modèle de secours recommandé.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
            effort: "low",
            format: { type: "json_schema", schema: schemaConseilAlignementIA() },
        },
        system: consigneAlignementIA(),
        messages: [{ role: "user", content: texteDemande }],
    });
    if (message.stop_reason === "refusal") {
        return { ok: false, erreur: "The AI can't help with this check. Please try again." };
    }
    if (message.stop_reason === "max_tokens") {
        return { ok: false, erreur: "The AI's answer was too long. Please try again." };
    }
    const texte = message.content.filter((bloc: any) => bloc.type === "text").map((bloc: any) => bloc.text).join("");
    try {
        return { ok: true, reponse: JSON.parse(texte) };
    } catch (_erreur) {
        return { ok: false, erreur: "The AI's answer couldn't be read. Please try again." };
    }
}

async function gererRequete(requete: Request): Promise<Response> {
    const origine = requete.headers.get("Origin");
    if (requete.method === "OPTIONS") return new Response("ok", { headers: entetesCors(origine) });
    if (requete.method !== "POST") return reponse({ erreur: "Use POST." }, 405, origine);

    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    const cleIA = Deno.env.get("ANTHROPIC_API_KEY");
    if (!cleSecrete || !adresse || !cleIA) {
        // On dit QUEL réglage manque (jamais sa valeur) : c'est plus facile à corriger.
        const manquant = !cleIA ? "ANTHROPIC_API_KEY" : !cleSecrete ? "SUPABASE_SECRET_KEYS" : "SUPABASE_URL";
        console.log("IA alignement : secret manquant", manquant);
        return reponse({ erreur: "The AI isn't set up on the server yet (missing secret: " + manquant + ")." }, 500, origine);
    }
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 1. Qui demande ?
    const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
    if (!jeton || erreurJeton || !donnees.user) return reponse({ erreur: "Log in to get AI feedback." }, 401, origine);
    const idPersonne = donnees.user.id;

    // 2. Les nombres, et la limite du jour.
    let corps: any = {};
    try {
        corps = await requete.json();
    } catch (_erreur) {
        // corps vide : la vérification ci-dessous répondra
    }
    // Version 35 : une posture, ou tout un « Alignment Check-up » (1 à 4 postures, un seul bilan).
    const circuit = corps && corps.circuit !== undefined ? validerCircuitIA(corps, POSTURES_ALIGNEMENT_IA) : null;
    const demande: any = circuit || validerResumeIA(corps, POSTURES_ALIGNEMENT_IA);
    if (!demande.ok) return reponse({ erreur: demande.erreur }, 400, origine);
    const texteDemande = circuit ? messageCircuitIA(demande.etapes)
        : messageAlignementIA(demande.posture, demande.resume, demande.tendances);

    // Les crédits (version 22, migration 007) : Premium = illimité.
    const { data: etatCredits, error: erreurCredits } = await admin.rpc("etat_credits_pour", { uid: idPersonne });
    if (erreurCredits) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
    const premium = Boolean(etatCredits && etatCredits.premiumJusquAu);
    const soldeAvant = Number((etatCredits && etatCredits.solde) || 0);

    // Le bilan d'un Alignment Check-up est compris dans ses 5 crédits : un seul par check-up
    // payé. C'est le serveur qui le vérifie (migration 012), jamais l'appli.
    if (circuit && !premium) {
        const dernier = (table: string, colonne: string) => admin.from(table).select("created_at")
            .eq("user_id", idPersonne).eq(colonne, "circuit").order("created_at", { ascending: false }).limit(1);
        const [paiements, bilans] = await Promise.all([dernier("credits_mouvements", "raison"), dernier("ia_utilisations", "type")]);
        if (paiements.error || bilans.error) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
        const compris = bilanCircuitCompris({
            premium, dernierPaiement: paiements.data?.[0]?.created_at, dernierBilan: bilans.data?.[0]?.created_at,
        });
        if (!compris) return reponse({ erreur: "The AI summary comes with a check-up, once each. Start a new check-up to get another one." }, 403, origine);
    }

    // La limite du jour (pas pour un check-up déjà payé).
    const typesComptes = ["alignement", "circuit"];
    let dejaUtilisees = 0;
    if (!circuit || premium) {
        const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { count, error: erreurCompte } = await admin.from("ia_utilisations")
            .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).in("type", premium ? typesComptes : ["alignement"]).gte("created_at", depuis);
        if (erreurCompte) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
        dejaUtilisees = count || 0;
        if (dejaUtilisees >= LIMITES_ALIGNEMENT_IA.PAR_JOUR) {
            return reponse({ erreur: "You've used your " + LIMITES_ALIGNEMENT_IA.PAR_JOUR + " AI checks for today. Come back tomorrow!", restants: 0 }, 429, origine);
        }
    }
    // Un bilan seul : il faut au moins 3 crédits, dépensés seulement après une réponse réussie.
    if (!circuit && !premium && soldeAvant < 3) {
        return reponse({ erreur: "AI feedback costs 3 credits, and you have " + soldeAvant + ".", credits: true, solde: soldeAvant }, 402, origine);
    }
    // Premium : un plafond d'utilisation raisonnable sur 30 jours.
    if (premium) {
        const depuis30 = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
        const { count: duMois } = await admin.from("ia_utilisations")
            .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).in("type", typesComptes).gte("created_at", depuis30);
        if ((duMois || 0) >= LIMITES_ALIGNEMENT_IA.PREMIUM_PAR_MOIS) {
            return reponse({ erreur: "You've reached the fair-use limit of " + LIMITES_ALIGNEMENT_IA.PREMIUM_PAR_MOIS +
                " AI checks in 30 days. It resets as the days go by: thank you for practising so much!", restants: 0 }, 429, origine);
        }
    }

    // 3. et 4. Claude, puis la vérification de sa réponse.
    try {
        const claude = new Anthropic({ apiKey: cleIA });
        const resultat = await demanderAClaude(claude, texteDemande);
        if (!resultat.ok) return reponse({ erreur: resultat.erreur }, 502, origine);
        const verifie = validerConseilAlignementIA(resultat.reponse);
        if (!verifie.ok) return reponse({ erreur: verifie.erreur }, 502, origine);

        // 5. On compte ce bilan (rien d'autre n'est gardé).
        await admin.from("ia_utilisations").insert({ user_id: idPersonne, type: circuit ? "circuit" : "alignement" });
        // Le bilan d'un check-up est déjà payé : on ne dépense que pour un bilan seul.
        const { data: depense } = circuit ? { data: null } : await admin.rpc("depenser_credits_pour", { uid: idPersonne, action: "bilan-ia" });
        console.log("bilan IA", JSON.stringify({ posture: circuit ? "circuit" : demande.posture.id, points: verifie.conseil.points.length }));
        return reponse({
            ok: true,
            conseil: verifie.conseil,
            restants: circuit && !premium ? null : LIMITES_ALIGNEMENT_IA.PAR_JOUR - dejaUtilisees - 1,
            solde: depense && typeof depense.solde === "number" ? depense.solde : null,
        }, 200, origine);
    } catch (erreur) {
        if (erreur instanceof Anthropic.RateLimitError) {
            console.log("IA alignement : limite d'Anthropic atteinte");
            return reponse({ erreur: "The AI is very busy right now. Please try again in a minute." }, 503, origine);
        }
        if (erreur instanceof Anthropic.AuthenticationError || erreur instanceof Anthropic.PermissionDeniedError) {
            console.log("IA alignement : clé refusée par Anthropic");
            return reponse({ erreur: "The AI isn't set up correctly on the server." }, 500, origine);
        }
        if (erreur instanceof Anthropic.APIError) {
            console.log("IA alignement : erreur d'Anthropic", erreur.status);
            return reponse({ erreur: "The AI couldn't answer. Please try again." }, 502, origine);
        }
        console.log("IA alignement : erreur inattendue");
        return reponse({ erreur: "Something went wrong with the AI. Please try again." }, 500, origine);
    }
}

export default { fetch: gererRequete };

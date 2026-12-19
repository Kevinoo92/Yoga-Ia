// La boîte « Flow advice » du créateur de flows : des conseils calculés à partir
// des postures choisies, avec des règles simples. Tout est calculé ici, dans
// le navigateur : rien n'est envoyé sur internet.
//
// conseilsPourFlow(etapes, niveau) renvoie une liste de conseils. Chaque conseil :
// - type : "attention" (⚠️), "idee" (💡) ou "bravo" (✅)
// - texte : la phrase affichée
// - suggestion (facultatif) : { posture: id, position: index } pour le bouton
//   « Add » : la posture proposée et l'endroit où l'insérer dans le flow.

const ICONES_CONSEILS = { attention: "⚠️", idee: "💡", bravo: "✅" };

const NOMS_ZONES = {
    spine: "spine", hips: "hips", hamstrings: "hamstrings", shoulders: "shoulders",
    wrists: "wrists", knees: "knees", core: "core", neck: "neck",
};

// Combien de postures d'affilée sur la même zone avant de prévenir.
const MAXIMUM_MEME_ZONE = 3;
// À partir de combien de postures sur les poignets on prévient.
const MAXIMUM_POIGNETS = 5;

// Les inversions qui chargent la nuque, et leur contre-posture habituelle.
const CONTRE_POSTURES_INVERSIONS = {
    "salamba-sarvangasana": "matsyasana",
    "halasana": "matsyasana",
    "sirsasana": "balasana",
};

// Une flexion arrière « pure » (Cat-Cow ou Cobra-Child contiennent déjà leur contre-posture).
// Les ouvertures de hanches comme la Fente basse ne comptent pas : la flexion arrière y est légère.
function estFlexionArriere(posture) {
    return posture.types.includes("Backbend") && !posture.types.includes("Forward Bend") &&
        !posture.types.includes("Hip Opening");
}

function estContrePostureDeFlexionArriere(posture) {
    return posture.types.includes("Forward Bend") || posture.id === "balasana" || posture.types.includes("Twist");
}

function conseilsPourFlow(etapes, niveau = "Intermediate") {
    const conseils = [];
    const postures = etapes.map((etape) => trouverPosture(etape.posture));
    // Les « vraies » postures, sans la position de départ (Samasthiti).
    const indexPratique = postures
        .map((posture, index) => index)
        .filter((index) => postures[index].id !== "samasthiti");

    // Règle 0 : un flow vide.
    if (indexPratique.length === 0) {
        conseils.push({ type: "idee", texte: "Start with a gentle warm-up, like Cat-Cow or Arm Sweeps.",
            suggestion: { posture: "cat-cow", position: etapes.length } });
        return conseils;
    }

    // Règle 1 : l'échauffement. La première posture ne doit pas être avancée,
    // ni une flexion arrière ou une inversion.
    const premiere = postures[indexPratique[0]];
    if (premiere.niveau === "Advanced" || estFlexionArriere(premiere) || premiere.types.includes("Inversion") && premiere.niveau !== "Beginner") {
        conseils.push({ type: "attention", texte: "Warm up before " + premiere.nom + ": start with gentler poses.",
            suggestion: { posture: premiere.position === "Standing" ? "arm-sweeps" : "cat-cow", position: indexPratique[0] } });
    }

    // Règle 2 : une contre-posture après une flexion arrière.
    for (const index of indexPratique) {
        const posture = postures[index];
        if (!estFlexionArriere(posture)) continue;
        const suivantes = postures.slice(index + 1, index + 3);
        // Plusieurs flexions arrière à la suite : on attend la dernière.
        if (suivantes.length > 0 && estFlexionArriere(suivantes[0])) continue;
        if (!suivantes.some(estContrePostureDeFlexionArriere)) {
            conseils.push({ type: "idee", texte: "After " + posture.nom + ", add a counter pose such as Child's Pose.",
                suggestion: { posture: "balasana", position: index + 1 } });
            break; // un seul conseil de ce genre à la fois
        }
    }

    // Règle 3 : une contre-posture après une inversion sur la nuque.
    for (const index of indexPratique) {
        const contre = CONTRE_POSTURES_INVERSIONS[postures[index].id];
        if (!contre) continue;
        const suivantes = postures.slice(index + 1, index + 3).map((p) => p.id);
        const encoreUneInversion = suivantes.length > 0 && CONTRE_POSTURES_INVERSIONS[suivantes[0]];
        if (!encoreUneInversion && !suivantes.includes(contre)) {
            conseils.push({ type: "idee", texte: "After " + postures[index].nom + ", rest with " + trouverPosture(contre).nom + ".",
                suggestion: { posture: contre, position: index + 1 } });
            break;
        }
    }

    // Règle 4 : les postures asymétriques, des deux côtés.
    for (const index of indexPratique) {
        const posture = postures[index];
        const fois = postures.filter((p) => p.id === posture.id).length;
        if (posture.deuxCotes && fois === 1 && !etapes[index].note) {
            conseils.push({ type: "idee", texte: "Do " + posture.nom + " on both sides: add it again for the other side.",
                suggestion: { posture: posture.id, position: index + 1, autreCote: true } });
            break;
        }
    }

    // Règle 5 : trop de postures d'affilée sur la même zone du corps.
    const zoneRepetee = trouverZoneRepetee(postures);
    if (zoneRepetee) {
        conseils.push({ type: "attention", texte: zoneRepetee.nombre + " poses in a row work the " +
            NOMS_ZONES[zoneRepetee.zone] + ": add a pose for another part of the body in between." });
    }

    // Règle 6 : trop de poids sur les poignets.
    const surLesPoignets = postures.filter((p) => p.zones.includes("wrists")).length;
    if (surLesPoignets >= MAXIMUM_POIGNETS) {
        conseils.push({ type: "attention", texte: surLesPoignets + " poses put weight on the wrists: give them a break, or shake them out between poses." });
    }

    // Règle 7 : le niveau.
    const avancees = postures.filter((p) => p.niveau === "Advanced");
    if (niveau === "Beginner" && avancees.length > 0) {
        conseils.push({ type: "attention", texte: "Your flow is for beginners but has advanced poses: " +
            avancees.map((p) => p.nom).join(", ") + "." });
    } else if (avancees.length >= 3 && avancees.length > indexPratique.length / 3) {
        conseils.push({ type: "attention", texte: "Many advanced poses: keep this flow for experienced practitioners, or swap some for easier ones." });
    }

    // Règle 11 (version 29) : les postures à risque.
    const aRisque = [...new Set(postures.filter((p) => estARisque(p)).map((p) => p.nom))];
    if (aRisque.length > 0) {
        conseils.push({ type: "attention", texte: "⚠️ High-risk pose" + (aRisque.length > 1 ? "s" : "") + " in your flow: " +
            aRisque.join(", ") + ". Only with a teacher's training and a good warm-up." });
    }

    // Règle 12 (version 31) : les postures expertes, avec une variante plus facile.
    const expertes = [...new Set(postures.filter((p) => estExperte(p)))];
    if (expertes.length > 0) {
        const faciles = expertes.map((p) => variantesPlusFacilesSures(p, 1)[0]).filter(Boolean);
        conseils.push({ type: "attention", texte: "⚠️ Expert pose" + (expertes.length > 1 ? "s" : "") + ": " +
            expertes.map((p) => p.nom).join(", ") + ". " + AVERTISSEMENT_EXPERT +
            (faciles.length > 0 ? " Easier: " + [...new Set(faciles.map((p) => p.nom))].join(", ") + "." : "") });
    }

    // Règle 8 : la durée totale.
    const minutes = dureeFlow({ etapes }) / 60;
    if (indexPratique.length >= 3 && minutes < 1) {
        conseils.push({ type: "idee", texte: "Your flow lasts under a minute: hold some poses a little longer." });
    } else if (niveau === "Beginner" && minutes > 30) {
        conseils.push({ type: "attention", texte: "Over 30 minutes is long for beginners: try a shorter flow first." });
    }

    // Règle 10 (version 21, idée de Kevin) : même en Vinyasa, on garde quelques
    // postures plusieurs respirations (Downward Dog, les guerriers, un équilibre…).
    const tenues = indexPratique.filter((index) => !postures[index].dynamique && postures[index].id !== "savasana" &&
        (etapes[index].respirations || 1) >= 3).length;
    if (typeof styleFlow === "function" && styleFlow({ etapes }) === "vinyasa" && indexPratique.length >= 6 && tenues < 2) {
        conseils.push({ type: "idee", texte: "Vinyasa doesn't mean always moving: hold a few key poses (Downward Dog, a Warrior, a balance) for 3 to 5 breaths." });
    }

    // Règle 9 : finir par Savasana.
    if (postures[postures.length - 1].id !== "savasana" && indexPratique.length >= 3) {
        conseils.push({ type: "idee", texte: "End with Savasana to let the body rest.",
            suggestion: { posture: "savasana", position: etapes.length } });
    }

    if (conseils.length === 0) {
        conseils.push({ type: "bravo", texte: "Nicely balanced flow!" });
    }
    return conseils;
}

// Cherche une zone du corps sollicitée par plus de MAXIMUM_MEME_ZONE postures d'affilée.
// Renvoie { zone, nombre } ou null.
// La même posture répétée juste après (l'autre côté) ne compte qu'une fois.
function trouverZoneRepetee(postures) {
    const sansRepetitions = postures.filter((posture, index) => index === 0 || postures[index - 1].id !== posture.id);
    for (const zone of ZONES) {
        let suite = 0;
        let meilleure = 0;
        for (const posture of sansRepetitions) {
            suite = posture.zones.includes(zone) ? suite + 1 : 0;
            meilleure = Math.max(meilleure, suite);
        }
        if (meilleure > MAXIMUM_MEME_ZONE) return { zone, nombre: meilleure };
    }
    return null;
}

// Tests automatiques : on vérifie que le code fait bien ce qu'on attend.
// Bonne pratique : relancer les tests après chaque modification,
// pour savoir tout de suite si on a cassé quelque chose.

const liste = document.getElementById("resultats");
let reussis = 0;
let echoues = 0;

function verifier(description, condition) {
    const element = document.createElement("li");
    element.textContent = (condition ? "✓ " : "✗ ") + description;
    element.className = condition ? "reussi" : "echoue";
    liste.append(element);
    if (condition) reussis++; else echoues++;
}

// Test 1 : le calcul d'angle donne les bonnes valeurs sur des cas simples.
const a = { x: 0, y: 0 }, b = { x: 1, y: 0 }, c = { x: 1, y: 1 };
verifier("A right angle measures 90°", Math.round(calculerAngle(a, b, c)) === 90);
verifier("A straight limb measures 180°", Math.round(calculerAngle(a, b, { x: 2, y: 0 })) === 180);

// Test 2 : les données sont cohérentes.
let problemes = 0;
const ids = POSTURES.map((posture) => posture.id);
verifier("All " + ids.length + " pose ids are unique", new Set(ids).size === ids.length);
for (const posture of POSTURES) {
    const typesValides = posture.types.every((type) => TYPES.includes(type));
    const positionValide = POSITIONS.includes(posture.position);
    const avatarComplet = ["tete", "epaule", "hanche", "coude", "main", "genou", "cheville", "pied"]
        .every((articulation) => Array.isArray(posture.avatar[articulation]));
    if (!typesValides || !positionValide || !avatarComplet) {
        verifier(posture.nom + " has valid categories and a complete avatar", false);
        problemes++;
    }
}
verifier("Every pose has valid categories and a complete avatar", problemes === 0);
for (const flow of FLOWS_DE_BASE) {
    const toutesExistent = flow.etapes.every((etape) => trouverPosture(etape.posture) !== undefined);
    verifier(flow.titre + ": every step points to an existing pose", toutesExistent);
}

// Test 3 : le générateur de flows.
const genere = genererEtapes("Hip Opening", 5);
verifier("The generator starts with Samasthiti and ends with Savasana",
    genere[0].posture === "samasthiti" && genere[genere.length - 1].posture === "savasana");
verifier("The generator picks only poses of the chosen type",
    genere.slice(1, -1).every((etape) => trouverPosture(etape.posture).types.includes("Hip Opening")));

// Test 4 : la voix et la durée des flows.
const sunA = FLOWS_DE_BASE[0];
verifier("The voice announces the pose name and the breath",
    texteAnnonce(sunA.etapes[1], trouverPosture(sunA.etapes[1].posture)) === "Upward Salute. Inhale.");
verifier("Sun Salutation A lasts 15 breaths", dureeFlow(sunA) === 15 * DUREE_RESPIRATION);

// Test 5 : chaque pantin doit réussir sa propre posture.
// On transforme ses articulations en « faux points MediaPipe ».
function pantinVersPoints(avatar) {
    const p = completerPoints(avatar);
    const points = [];
    const placer = (index, xy) => { points[index] = { x: xy[0] / 100, y: xy[1] / 100, visibility: 1 }; };
    placer(POINTS.nez, p.tete);
    placer(POINTS.epauleGauche, p.epaule); placer(POINTS.epauleDroite, p.epaule);
    placer(POINTS.coudeGauche, p.coude); placer(POINTS.coudeDroit, p.coude2);
    placer(POINTS.poignetGauche, p.main); placer(POINTS.poignetDroit, p.main2);
    placer(POINTS.hancheGauche, p.hanche); placer(POINTS.hancheDroite, p.hanche);
    placer(POINTS.genouGauche, p.genou); placer(POINTS.genouDroit, p.genou2);
    placer(POINTS.chevilleGauche, p.cheville); placer(POINTS.chevilleDroite, p.cheville2);
    placer(POINTS.piedGauche, p.pied); placer(POINTS.piedDroit, p.pied2);
    return points;
}

for (const posture of POSTURES.filter((p) => p.alignement)) {
    const resultats = verifierPosture(pantinVersPoints(posture.avatar), posture);
    for (const r of resultats) {
        verifier(posture.nom + ": " + r.regle.mesure + " = " + r.angle + "° (expected " +
            r.regle.min + " to " + r.regle.max + "°)", r.statut === "ok");
    }
}

// Test 6 : la page Alignment.
verifier("Alignment uses the requested pose when it has alignment tips",
    posturePourAlignement("utkatasana").id === "utkatasana");
verifier("Alignment falls back to a pose with tips for an unknown id",
    posturePourAlignement("not-a-pose").alignement !== undefined);

// Test 7 : le carrousel de la séance.
verifier("Practice carousel: steps before, at and after the current one",
    etatEtape(1, 3) === "passee" && etatEtape(3, 3) === "en-cours" && etatEtape(5, 3) === "a-venir");

// Test 8 : la connexion (vérifications simples, sans toucher aux vrais comptes).
verifier("A valid email is accepted, spaces and capitals are ignored", emailValide("  Kevin@Example.com "));
verifier("An email without @ or without a dot is refused", !emailValide("kevin.example.com") && !emailValide("kevin@example"));

// Test 9 : les conseils, les niveaux et les tenues de chaque posture.
const sansConseils = POSTURES.filter((p) =>
    !Array.isArray(p.conseils) || p.conseils.length < 2 || p.conseils.length > 3 ||
    p.conseils.some((c) => typeof c !== "string" || c.trim() === ""));
verifier("Every pose has 2 or 3 tips" + (sansConseils.length ? " (missing: " + sansConseils.map((p) => p.id).join(", ") + ")" : ""),
    sansConseils.length === 0);
verifier("Every pose has a valid level", POSTURES.every((p) => NIVEAUX.includes(p.niveau)));
verifier("Every pose has a hold between 1 and 15 breaths",
    POSTURES.every((p) => Number.isInteger(p.tenue) && p.tenue >= 1 && p.tenue <= 15));

// Test 10 : le générateur respecte le niveau et ajuste les tenues.
const debutant = genererEtapes("Any", 12, "Beginner");
verifier("The Beginner generator only picks Beginner poses",
    debutant.slice(1, -1).every((etape) => trouverPosture(etape.posture).niveau === "Beginner"));
const intermediaire = genererEtapes("Any", 12, "Intermediate");
verifier("The Intermediate generator never picks Advanced poses",
    intermediaire.slice(1, -1).every((etape) => trouverPosture(etape.posture).niveau !== "Advanced"));
const guerrier = trouverPosture("guerrier-1"); // tenue conseillée : 5 respirations
verifier("Holds get longer with the level: Warrior I = 3, 5 then 7 breaths",
    tenuePourNiveau(guerrier, "Beginner") === 3 && tenuePourNiveau(guerrier, "Intermediate") === 5 &&
    tenuePourNiveau(guerrier, "Advanced") === 7);
verifier("Generated holds are never shorter than 3 breaths",
    [...debutant, ...intermediaire].filter((etape) => etape.posture !== "samasthiti")
        .every((etape) => etape.respirations >= 3));

// Test 11 : des durées cohérentes dans les flows de base.
const inversionsTenues = FLOWS_DE_BASE.flatMap((flow) => flow.etapes)
    .filter((etape) => ["sirsasana", "salamba-sarvangasana", "savasana"].includes(etape.posture));
verifier("Headstand, Shoulder Stand and Savasana are held at least 10 breaths",
    inversionsTenues.every((etape) => etape.respirations >= 10));

// Les tests du mot de passe sont « async » : le calcul de l'empreinte prend un moment.
async function testsAsynchrones() {
    // L'empreinte SHA-256 de « abc » est connue : on vérifie qu'on trouve la même.
    const empreinteAbc = await empreinteMotDePasse("abc", "");
    verifier("The password fingerprint is a correct SHA-256",
        empreinteAbc === "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad");
    const avecSel1 = await empreinteMotDePasse("my password", genererSel());
    const avecSel2 = await empreinteMotDePasse("my password", genererSel());
    verifier("The same password gives a different fingerprint with a different salt", avecSel1 !== avecSel2);
}

testsAsynchrones().finally(() => {
    document.getElementById("resume").textContent =
        reussis + " tests passed, " + echoues + " failed.";
});

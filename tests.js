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

// Test 12 : la fiche détaillée de chaque posture.
const ficheIncomplete = POSTURES.filter((p) =>
    !Array.isArray(p.bienfaits) || p.bienfaits.length < 2 || p.bienfaits.length > 3 ||
    !Array.isArray(p.alignementCles) || p.alignementCles.length < 2 || p.alignementCles.length > 4 ||
    !Array.isArray(p.precautions) || p.precautions.length < 1 ||
    !Array.isArray(p.zones) || !p.zones.every((zone) => ZONES.includes(zone)) ||
    typeof p.deuxCotes !== "boolean");
verifier("Every pose has benefits, alignment points, precautions, zones and sides" +
    (ficheIncomplete.length ? " (missing: " + ficheIncomplete.map((p) => p.id).join(", ") + ")" : ""),
    ficheIncomplete.length === 0);

// Test 13 : les postures dynamiques.
const dynamiques = POSTURES.filter((p) => p.dynamique);
verifier("There are at least 6 dynamic poses", dynamiques.length >= 6);
const articulations = ["tete", "epaule", "hanche", "coude", "main", "genou", "cheville", "pied"];
verifier("Every dynamic pose has two complete shapes and two phases",
    dynamiques.every((p) => p.avatarB && articulations.every((a) => Array.isArray(p.avatarB[a])) &&
        Array.isArray(p.phases) && p.phases.length === 2));
verifier("A dynamic step says how many times to repeat it",
    etapeTenue(trouverPosture("cat-cow"), 6).respiration === "Repeat 6 times");
verifier("The voice announces the phases of a dynamic pose",
    texteAnnonce(etapeTenue(trouverPosture("cat-cow"), 6), trouverPosture("cat-cow")).includes("Inhale: Cow. Exhale: Cat."));

// Test 14 : la boîte « Flow advice ».
function conseilsDe(ids, niveau) {
    return conseilsPourFlow(ids.map((id) => etapeTenue(trouverPosture(id), trouverPosture(id).tenue)), niveau);
}
function suggere(conseils, id) {
    return conseils.some((c) => c.suggestion && c.suggestion.posture === id);
}
verifier("Flow advice: an empty flow suggests a warm-up", suggere(conseilsDe([]), "cat-cow"));
verifier("Flow advice: a backbend alone gets a counter pose",
    suggere(conseilsDe(["cat-cow", "bhujangasana", "savasana"]), "balasana"));
verifier("Flow advice: no counter pose needed when Child's Pose follows",
    !suggere(conseilsDe(["cat-cow", "bhujangasana", "balasana", "savasana"]), "balasana"));
verifier("Flow advice: Shoulder Stand is followed by Fish Pose",
    suggere(conseilsDe(["cat-cow", "salamba-sarvangasana", "savasana"]), "matsyasana"));
verifier("Flow advice: a one-sided pose is suggested again for the other side",
    suggere(conseilsDe(["cat-cow", "guerrier-1", "savasana"]), "guerrier-1") &&
    !suggere(conseilsDe(["cat-cow", "guerrier-1", "guerrier-1", "savasana"]), "guerrier-1"));
verifier("Flow advice: warns when 4 poses in a row work the same zone",
    conseilsDe(["cat-cow", "malasana", "baddha-konasana", "gomukhasana", "padmasana", "savasana"])
        .some((c) => c.type === "attention" && c.texte.includes("hips")));
verifier("Flow advice: warns about advanced poses in a beginner flow",
    conseilsDe(["cat-cow", "sirsasana", "balasana", "savasana"], "Beginner").some((c) => c.texte.includes("Headstand")));
verifier("Flow advice: suggests ending with Savasana", suggere(conseilsDe(["cat-cow", "chair-rises", "balasana"]), "savasana"));
verifier("Flow advice: a balanced flow gets a ✅",
    conseilsDe(["arm-sweeps", "chair-rises", "guerrier-1", "guerrier-1", "cat-cow", "cobra-child", "balasana", "savasana"])
        .every((c) => c.type === "bravo"));

// Test 15 : le coach vocal (le temps est donné en secondes, sans vraie horloge).
const regleGenou = { mesure: "genou", min: 90, max: 140, siTropGrand: "Bend your knees more" };
const genouTropDroit = [{ regle: regleGenou, angle: 160, statut: "a-corriger", message: "Bend your knees more" }];
const autreErreur = [{ regle: { mesure: "epaule", min: 150, max: 180 }, angle: 120, statut: "a-corriger", message: "Raise your arms higher" }];
const genouBien = [{ regle: regleGenou, angle: 120, statut: "ok", message: "Well done!" }];

let coachTest = creerCoach(0);
verifier("Coach: stays quiet while you get into the pose",
    analyserPourCoach(coachTest, genouTropDroit, 0.5) === null && analyserPourCoach(coachTest, genouTropDroit, 1.9) === null);
coachTest = creerCoach(0);
analyserPourCoach(coachTest, genouTropDroit, 2.5);
verifier("Coach: ignores an error that doesn't last", analyserPourCoach(coachTest, genouTropDroit, 3.0) === null);
verifier("Coach: says the correction when the error lasts", analyserPourCoach(coachTest, genouTropDroit, 4.3) === "Bend your knees more");
verifier("Coach: doesn't repeat the same correction within 12 s",
    analyserPourCoach(coachTest, genouTropDroit, 10.4) === null && analyserPourCoach(coachTest, genouTropDroit, 16.4) === "Bend your knees more");

coachTest = creerCoach(0);
analyserPourCoach(coachTest, genouTropDroit, 2.5);
analyserPourCoach(coachTest, genouTropDroit, 4.3);           // dit à 4,3 s
// À 5 s, le genou est corrigé (le coach félicite) mais une autre erreur apparaît.
const bravoA5 = analyserPourCoach(coachTest, autreErreur, 5);
verifier("Coach: waits 6 s between two sentences",
    FELICITATIONS.includes(bravoA5) && analyserPourCoach(coachTest, autreErreur, 7.5) === null &&
    analyserPourCoach(coachTest, autreErreur, 10.4) === null &&
    analyserPourCoach(coachTest, autreErreur, 11.1) === "Raise your arms higher");

coachTest = creerCoach(0);
analyserPourCoach(coachTest, genouTropDroit, 2.5);
analyserPourCoach(coachTest, genouTropDroit, 4.3);
verifier("Coach: congratulates as soon as the error is fixed", FELICITATIONS.includes(analyserPourCoach(coachTest, genouBien, 5)));
verifier("Coach: congratulates only once", analyserPourCoach(coachTest, genouBien, 12) === null);

coachTest = creerCoach(0);
analyserPourCoach(coachTest, genouTropDroit, 2.5);
verifier("Coach: never talks while the voice is already speaking", analyserPourCoach(coachTest, genouTropDroit, 4.3, true) === null);

coachTest = creerCoach(0);
analyserPourCoach(coachTest, null, 3);
verifier("Coach: asks to step back after 3 s out of the picture, only once",
    analyserPourCoach(coachTest, null, 5) === null && analyserPourCoach(coachTest, null, 6.1) === PHRASE_ABSENCE &&
    analyserPourCoach(coachTest, null, 20) === null);

// Test 16 : les vues de face.
const articulationsFace = ["tete", "epaule", "epaule2", "hanche", "hanche2", "coude", "main", "coude2", "main2",
    "genou", "cheville", "pied", "genou2", "cheville2", "pied2"];
const avecFace = POSTURES.filter((p) => p.avatarFace);
verifier("At least 10 poses have a front view", avecFace.length >= 10);
const faceIncomplete = avecFace.filter((p) => !articulationsFace.every((a) =>
    Array.isArray(p.avatarFace[a]) && p.avatarFace[a].every((v) => v >= 0 && v <= 100)));
verifier("Every front view has all its joints, inside the 0-100 box" +
    (faceIncomplete.length ? " (problem: " + faceIncomplete.map((p) => p.id).join(", ") + ")" : ""), faceIncomplete.length === 0);
const piedsEnLAir = avecFace.filter((p) => p.position === "Standing" &&
    Math.max(p.avatarFace.pied[1], p.avatarFace.pied2[1], p.avatarFace.cheville[1], p.avatarFace.cheville2[1]) < 90);
verifier("Standing poses seen from the front keep a foot on the ground" +
    (piedsEnLAir.length ? " (problem: " + piedsEnLAir.map((p) => p.id).join(", ") + ")" : ""), piedsEnLAir.length === 0);
verifier("A pose with vueParDefaut 'face' always has a front view",
    POSTURES.every((p) => p.vueParDefaut !== "face" || p.avatarFace));
verifier("Warrior II is shown from the front by default, Downward Dog from the side",
    vueParDefaut(trouverPosture("virabhadrasana-2")) === "face" && vueParDefaut(trouverPosture("chien-tete-en-bas")) === "profil");
verifier("Asking for the front view of a side-only pose gives its side view",
    avatarSelonVue(trouverPosture("chien-tete-en-bas"), "face") === trouverPosture("chien-tete-en-bas").avatar);
const melange = melangerPostures(trouverPosture("samasthiti").avatar, trouverPosture("samasthiti").avatarFace, 0.5);
verifier("Blending a side and a front view gives every joint (no hole in the drawing)",
    articulationsFace.every((a) => Array.isArray(melange[a]) && !melange[a].some(Number.isNaN)));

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

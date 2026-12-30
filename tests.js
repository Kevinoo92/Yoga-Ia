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
const installationsDe = (f) => f.etapes.reduce((total, e) => total + installationEtape(f, e), 0);
verifier("The voice says only the name in a quick sequence",
    texteAnnonce(sunA.etapes[1], trouverPosture(sunA.etapes[1].posture)) === "Upward Salute.");
verifier("Sun Salutation A lasts 15 breaths, plus the time to get into the held poses",
    dureeFlow(sunA) === 15 * DUREE_RESPIRATION + installationsDe(sunA));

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
    // Version 43 : le dessin (de profil ou de face) qui réussit le plus de règles.
    const resultats = [posture.avatar, posture.avatarFace].filter(Boolean)
        .map((dessin) => verifierPosture(pantinVersPoints(dessin), posture))
        .reduce((meilleur, r) => (r.filter((x) => x.statut === "ok").length > meilleur.filter((x) => x.statut === "ok").length ? r : meilleur));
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

// Test 7 bis : le glisser-déposer des postures dans la création d'un flow.
verifier("Drag and drop: a pose moves forward, backward, and the list is copied", (() => {
    const liste = ["a", "b", "c", "d"];
    const enAvant = deplacerElement(liste, 0, 2).join("");
    const enArriere = deplacerElement(liste, 3, 0).join("");
    return enAvant === "bcad" && enArriere === "dabc" && liste.join("") === "abcd";
})());
verifier("Drag and drop: out-of-range places stay inside the list",
    deplacerElement(["a", "b", "c"], 1, 99).join("") === "acb" &&
    deplacerElement(["a", "b", "c"], 1, -5).join("") === "bac" &&
    deplacerElement(["a", "b"], 7, 0).join("") === "ab");
verifier("Drag and drop: the drop place depends on the other cards' centres", (() => {
    const milieux = [50, 150, 250, 350]; // 4 cartes de 100 px
    return placeDeDepot(milieux, 10, 2) === 0 &&      // tout au début
        placeDeDepot(milieux, 200, 0) === 1 &&        // après la carte b
        placeDeDepot(milieux, 400, 1) === 3 &&        // tout à la fin
        placeDeDepot(milieux, 240, 2) === 2;          // la carte c reste à sa place
})());

verifier("Drag and drop: the other cards make room for the dragged pose", (() => {
    const avancer = decalagesPourDepot(4, 1, 2).join(",");     // b va après c : c recule
    const reculer = decalagesPourDepot(4, 3, 0).join(",");     // d va au début : a, b, c avancent
    const depuisListe = decalagesPourDepot(3, -1, 1).join(","); // nouvelle posture en 2e place
    const ailleurs = decalagesPourDepot(3, -1, null).join(",");  // pas au-dessus du flow
    return avancer === "0,,-1,0" && reculer === "1,1,1," && depuisListe === "0,1,1" && ailleurs === "0,0,0";
})());

verifier("Sides: R / L are read from the step note",
    coteEtape({ note: "Right side" }) === "R" && coteEtape({ note: "left leg forward" }) === "L" &&
    coteEtape({ note: "Bright light" }) === null && coteEtape({}) === null);
verifier("Sides: the side button goes none → R → L → none",
    coteSuivant(null) === "R" && coteSuivant("R") === "L" && coteSuivant("L") === null);

// --- Le bilan d'alignement par IA (version 17) : les règles pures ---
verifier("AI alignment: the median ignores one bad measurement",
    mediane([170, 172, 171, 20, 173]) === 171 && mediane([10, 20]) === 15 && mediane([]) === null);
const resumeTest = resumerEchantillons([
    { angles: { genouGauche: 170, coudeDroit: null }, regles: [{ mesure: "genou", angle: 170, statut: "ok" }] },
    { angles: { genouGauche: 160, coudeDroit: null }, regles: [{ mesure: "genou", angle: 160, statut: "a-corriger" }] },
    { angles: { genouGauche: 175, coudeDroit: 90 }, regles: [{ mesure: "genou", angle: 175, statut: "ok" }] },
    { angles: { genouGauche: 172 }, regles: [{ mesure: "genou", angle: 172, statut: "ok" }] },
]);
verifier("AI alignment: the summary keeps median, min and max, and drops angles seen too rarely",
    resumeTest.nombre === 4 && resumeTest.angles.genouGauche.mediane === 171 && resumeTest.angles.genouGauche.min === 160 &&
    resumeTest.angles.genouGauche.max === 175 && !("coudeDroit" in resumeTest.angles) &&
    resumeTest.regles[0].mesure === "genou" && resumeTest.regles[0].partOk === 75);
const posturesAlignementTest = posturesCorrigeables();
const resumeValide = { nombre: 10, angles: { genouGauche: { mediane: 120, min: 110, max: 130 }, inconnu: { mediane: 1, min: 1, max: 1 } },
    regles: [{ mesure: "genou", mediane: 120, partOk: 80 }, { mesure: "coude", mediane: 170, partOk: 100 }] };
const valide = validerResumeIA({ posture: "utkatasana", resume: resumeValide }, posturesAlignementTest);
verifier("AI alignment: the server check keeps only known angles and the pose's own rules",
    valide.ok && Object.keys(valide.resume.angles).join(",") === "genouGauche" && valide.resume.regles.map((r) => r.mesure).join(",") === "genou");
verifier("AI alignment: wrong numbers, too few measurements or an unknown pose are refused",
    !validerResumeIA({ posture: "utkatasana", resume: { ...resumeValide, angles: { genouGauche: { mediane: 400, min: 1, max: 2 } } } }, posturesAlignementTest).ok &&
    !validerResumeIA({ posture: "utkatasana", resume: { ...resumeValide, nombre: 2 } }, posturesAlignementTest).ok &&
    !validerResumeIA({ posture: "pose-inventee", resume: resumeValide }, posturesAlignementTest).ok);
verifier("AI alignment: the message to Claude has the target ranges and the measured numbers",
    messageAlignementIA(trouverPosture("utkatasana"), valide.resume).includes("target 90° to 140°; median 120°, inside the range 80% of the time") &&
    messageAlignementIA(trouverPosture("utkatasana"), valide.resume).includes("left knee (hip-knee-ankle): 120° (110° to 130°)"));
verifier("AI alignment: the schema only allows known body zones",
    schemaConseilAlignementIA().properties.points.items.properties.zone.enum.join(",") === ZONES_ALIGNEMENT_IA.join(","));
const conseilVerifie = validerConseilAlignementIA({ resume: "  Good   pose. ", encouragement: "Well done!",
    points: [{ zone: "knees", conseil: "a" }, { zone: "hips", conseil: "b" }, { zone: "arms", conseil: "c" }, { zone: "back", conseil: "d" }] });
verifier("AI alignment: the answer is cleaned and limited to 3 corrections",
    conseilVerifie.ok && conseilVerifie.conseil.resume === "Good pose." && conseilVerifie.conseil.points.length === 3 &&
    !validerConseilAlignementIA({ resume: "", points: [] }).ok);
verifier("AI alignment: both sides are measured from the camera points",
    (() => {
        const mesures = mesuresCompletes(pantinVersPoints(trouverPosture("samasthiti").avatar));
        return mesures.genouGauche >= 165 && mesures.genouDroit >= 165 && Object.keys(mesures).length === 8;
    })());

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

// Test 18 : les règles du mode hors-ligne (hors-ligne-regles.js).
const site = "https://yoga-ia-yvkl.netlify.app";
verifier("Offline rules: pages come from the network first",
    strategiePour(site + "/seance.html?flow=sun-a", site) === "reseau-d-abord" && strategiePour(site + "/", site) === "reseau-d-abord");
verifier("Offline rules: YogaVela's JS and CSS come from the saved copy first",
    strategiePour(site + "/style.css", site) === "cache-d-abord" && strategiePour(site + "/avatar.js", site) === "cache-d-abord");
verifier("Offline rules: MediaPipe and its model are saved the first time they are used",
    strategiePour("https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.21/wasm/x.wasm", site) === "au-premier-usage" &&
    strategiePour("https://storage.googleapis.com/mediapipe-models/pose.task", site) === "au-premier-usage");
verifier("Offline rules: Supabase (accounts, database) is never saved",
    strategiePour("https://hrtwlgufvdohsswjlmje.supabase.co/rest/v1/flows", site) === "reseau-seulement" &&
    strategiePour("https://hrtwlgufvdohsswjlmje.supabase.co/auth/v1/token", site) === "reseau-seulement");
verifier("Offline rules: old caches are deleted, the current one and MediaPipe's are kept",
    JSON.stringify(cachesAEffacer(["yogia-v1", "yogia-v2", "yogia-externe", "autre"], "v2")) === JSON.stringify(["yogia-v1"]));
const file1 = ajouterALaFile([], { type: "seance", id: "a", donnees: { id: "a" } });
verifier("Offline queue: adding the same item twice keeps one copy",
    ajouterALaFile(file1, { type: "seance", id: "a", donnees: { id: "a" } }).length === 1);
verifier("Offline queue: merging doesn't show an item that Supabase already has",
    fusionnerAvecLaFile([{ id: "a" }], file1, "seance").length === 1 && fusionnerAvecLaFile([], file1, "seance")[0].enAttente === true);
verifier("Offline: 'Failed to fetch' is a network error, 'Invalid login' is not",
    estErreurReseau({ message: "TypeError: Failed to fetch" }, true) && !estErreurReseau({ message: "Invalid login credentials" }, true));

// Test 17 : les comptes et la base en ligne, avec un FAUX Supabase.
// Les vrais tests contre Supabase se font à la main (voir TESTS-MANUELS.md) :
// ici, on vérifie notre code sans internet et sans créer de vrai compte.

// Un faux client qui imite la petite partie de supabase-js qu'on utilise :
// from(table).select() / insert() / delete() / eq() / order() / single().
function creerFauxClient(idUtilisateur) {
    const tables = { flows: [], seances: [], profiles: [], push_abonnements: [], rappels_envois: [], alignement_historique: [] };
    let compteur = 0;
    function requete(nomTable) {
        let operation = "select", valeurs = [], filtres = [], tri = null, une = false, renvoyer = false, optionsUpsert = {};
        const constructeur = {
            select() { if (operation === "select") operation = "select"; else renvoyer = true; return constructeur; },
            insert(v) { operation = "insert"; valeurs = [].concat(v); return constructeur; },
            upsert(v, options) { operation = "upsert"; valeurs = [].concat(v); optionsUpsert = options || {}; return constructeur; },
            delete() { operation = "delete"; return constructeur; },
            update(v) { operation = "update"; valeurs = v; return constructeur; },
            eq(colonne, valeur) { filtres.push([colonne, valeur]); return constructeur; },
            order(colonne, options) { tri = [colonne, options && options.ascending !== false]; return constructeur; },
            single() { une = true; return constructeur; },
            // « then » rend l'objet utilisable avec await, comme dans supabase-js.
            then(succes, echec) { return Promise.resolve(executer()).then(succes, echec); },
        };
        function executer() {
            // « Sans réseau » : supabase-js renvoie alors une erreur « Failed to fetch ».
            if (client.horsLigne) return { data: null, error: { message: "TypeError: Failed to fetch" } };
            const table = tables[nomTable];
            // Comme RLS : on ne voit que ses propres lignes.
            const visibles = () => table.filter((l) => l.user_id === idUtilisateur &&
                filtres.every(([c, v]) => l[c] === v));
            if (operation === "upsert" && optionsUpsert.onConflict) {
                // « onConflict » : la ligne qui a la même valeur (par exemple le même endpoint)
                // est mise à jour au lieu d'être ajoutée. Comme RLS : pas celle d'un autre compte.
                const colonne = optionsUpsert.onConflict;
                for (const v of valeurs) {
                    const existante = table.find((l) => l[colonne] === v[colonne]);
                    if (existante && existante.user_id !== idUtilisateur) {
                        return { data: null, error: { message: "new row violates row-level security policy" } };
                    }
                    if (existante) Object.assign(existante, v);
                    else table.push({ id: "id-" + (++compteur), user_id: idUtilisateur, ...v });
                }
                return { data: null, error: null };
            }
            if (operation === "upsert") {
                // Comme « ignoreDuplicates » : une ligne dont l'id existe déjà n'est pas ajoutée.
                const nouvelles = valeurs.filter((v) => !table.some((l) => l.id === v.id))
                    .map((v) => ({ user_id: idUtilisateur, created_at: new Date(Date.now() + (++compteur)).toISOString(), ...v }));
                table.push(...nouvelles);
                return { data: null, error: null };
            }
            if (operation === "insert") {
                const nouvelles = valeurs.map((v) => ({
                    id: "id-" + (++compteur), user_id: idUtilisateur,
                    created_at: new Date(Date.now() + compteur).toISOString(), ...v,
                }));
                table.push(...nouvelles);
                return { data: renvoyer ? (une ? nouvelles[0] : nouvelles) : null, error: null };
            }
            if (operation === "update") {
                for (const ligne of visibles()) Object.assign(ligne, valeurs);
                return { data: null, error: null };
            }
            if (operation === "delete") {
                const aSupprimer = new Set(visibles());
                tables[nomTable] = table.filter((l) => !aSupprimer.has(l));
                return { data: null, error: null };
            }
            let lignes = visibles();
            if (tri) lignes = [...lignes].sort((x, y) => (x[tri[0]] < y[tri[0]] ? -1 : 1) * (tri[1] ? 1 : -1));
            return { data: une ? lignes[0] : lignes, error: null };
        }
        return constructeur;
    }
    const client = {
        from: requete, tables, horsLigne: false,
        // La fausse Edge Function : « reponseFonction » dit ce qu'elle doit répondre.
        reponseFonction: { data: { ok: true }, error: null },
        appelsFonction: [],
        functions: { invoke: async (nom, options) => { client.appelsFonction.push(nom); client.optionsFonction = options; return client.reponseFonction; } },
        auth: {
            signOut: async () => ({ error: null }),
            // La fausse connexion Google : on note simplement ce qui a été demandé.
            signInWithOAuth: async (options) => { client.demandeOAuth = options; return { data: {}, error: null }; },
        },
    };
    return client;
}

// --- Les règles des rappels de pratique (version 15) ---
// Repère : en décembre, Paris est à UTC+1 ; le 4 décembre 2026 est un vendredi.
function profilActuelTest() { return { id: "utilisateur-1" }; }
function decider(maintenant, options) {
    return deciderRappel({ maintenant, fuseau: "Europe/Paris", preferences: {}, seances: [], envois: [], ...options });
}
function seanceA(date, flowId, titre) { return { date, flowId: flowId || "sun-b", titre: titre || "Sun Salutation B" }; }

verifier("Reminders: hours are converted both ways (07:30 ↔ 450 minutes)",
    enMinutes("07:30") === 450 && enTexteHeure(450) === "07:30" && enTexteHeure(1440 + 15) === "00:15");
const minuitParis = partiesLocales("2026-12-04T23:30:00Z", "Europe/Paris");
const soirNewYork = partiesLocales("2026-12-04T23:30:00Z", "America/New_York");
const matinTokyo = partiesLocales("2026-12-04T23:30:00Z", "Asia/Tokyo");
verifier("Reminders: the same instant is read in each person's time zone (Paris, New York, Tokyo)",
    minuitParis.jour === "2026-12-05" && minuitParis.minutes === 30 &&
    soirNewYork.jour === "2026-12-04" && soirNewYork.minutes === 18 * 60 + 30 &&
    matinTokyo.jour === "2026-12-05" && matinTokyo.minutes === 8 * 60 + 30);
verifier("Reminders: an unknown time zone falls back to UTC without crashing",
    partiesLocales("2026-12-04T10:00:00Z", "Mars/Olympus").minutes === 600);
verifier("Reminders: quiet hours can go past midnight (21:00 → 08:00)",
    estHeureCalme(enMinutes("22:00"), "21:00", "08:00") && estHeureCalme(enMinutes("07:59"), "21:00", "08:00") &&
    !estHeureCalme(enMinutes("08:00"), "21:00", "08:00") && !estHeureCalme(enMinutes("12:00"), "21:00", "08:00") &&
    estHeureCalme(enMinutes("13:30"), "13:00", "14:00") && !estHeureCalme(enMinutes("13:30"), "10:00", "10:00"));
verifier("Reminders: missing settings get the defaults (18:00 auto, every day, 21:00–08:00)",
    completerPreferences({ types: { serie: false } }).types.quotidien === true &&
    completerPreferences({}).calmeDebut === "21:00" && completerPreferences(null).jours.length === 7);

verifier("Reminders: a daily reminder at 18:00 by default",
    decider("2026-12-04T17:00:00Z").envoyer === true && decider("2026-12-04T17:00:00Z").type === "quotidien");
verifier("Reminders: sent within the 15 minutes after the time, not before or after",
    decider("2026-12-04T17:14:00Z").envoyer && decider("2026-12-04T16:59:00Z").raison === "pas-l-heure" &&
    decider("2026-12-04T17:15:00Z").raison === "pas-l-heure");
verifier("Reminders: the same UTC instant is 18:00 in Tokyo but 10:00 in Paris",
    deciderRappel({ maintenant: "2026-12-04T09:00:00Z", fuseau: "Asia/Tokyo" }).envoyer === true &&
    decider("2026-12-04T09:00:00Z").raison === "pas-l-heure");
verifier("Reminders: summer time is handled (18:00 in Paris on 29 March 2026 = 16:00 UTC)",
    decider("2026-03-29T16:00:00Z").envoyer === true && decider("2026-03-29T17:00:00Z").raison === "pas-l-heure");
verifier("Reminders: nothing if you've already practised today",
    decider("2026-12-04T17:00:00Z", { seances: [seanceA("2026-12-04T07:00:00Z")] }).raison === "deja-pratique");
verifier("Reminders: at most one a day",
    decider("2026-12-04T17:00:00Z", { envois: [{ date: "2026-12-04T08:00:00Z", type: "quotidien" }] }).raison === "deja-envoye-aujourdhui");
verifier("Reminders: nothing during quiet hours",
    decider("2026-12-04T21:30:00Z", { preferences: { heure: "22:30" } }).raison === "heures-calmes" &&
    decider("2026-12-04T05:00:00Z", { preferences: { heure: "06:00" } }).raison === "heures-calmes");
verifier("Reminders: a chosen time inside the quiet hours is never used",
    decider("2026-12-04T16:00:00Z", { preferences: { heure: "18:30", calmeDebut: "18:00" } }).raison === "heure-dans-le-calme");
verifier("Reminders: your own time is respected (07:30)",
    decider("2026-12-04T06:30:00Z", { preferences: { heure: "07:30", calmeFin: "07:00" } }).envoyer === true);
verifier("Reminders: turned off, or not on this day of the week",
    decider("2026-12-04T17:00:00Z", { preferences: { actif: false } }).raison === "desactive" &&
    decider("2026-12-04T17:00:00Z", { preferences: { jours: [1, 2, 3, 4] } }).raison === "jour-exclu" &&
    decider("2026-12-04T17:00:00Z", { preferences: { jours: [5] } }).envoyer === true);

const troisMidis = [seanceA("2026-11-28T11:00:00Z"), seanceA("2026-11-30T11:10:00Z"), seanceA("2026-12-02T11:30:00Z")];
verifier("Reminders: the usual time is learned (median of the last 14 days, to the quarter hour)",
    heureApprise(troisMidis, "Europe/Paris", "2026-12-04T10:00:00Z") === enMinutes("12:15"));
verifier("Reminders: at least 3 sessions are needed to learn, and older than 14 days don't count",
    heureApprise(troisMidis.slice(0, 2), "Europe/Paris", "2026-12-04T10:00:00Z") === null &&
    heureApprise(troisMidis, "Europe/Paris", "2026-12-20T10:00:00Z") === null);
verifier("Reminders: 'auto' sends at the learned time",
    decider("2026-12-04T11:15:00Z", { seances: troisMidis }).envoyer === true &&
    decider("2026-12-04T17:00:00Z", { seances: troisMidis }).raison === "pas-l-heure");

verifier("Reminders: with only one recent session, 'auto' means tomorrow at the same time",
    decider("2026-12-04T07:15:00Z", { seances: [seanceA("2026-12-03T07:20:00Z")] }).envoyer === true &&
    decider("2026-12-04T17:00:00Z", { seances: [seanceA("2026-12-03T07:20:00Z")] }).raison === "pas-l-heure");
verifier("Reminders: the session-end invite shows only when it can help, and not too often",
    doitProposerRappel({ diagnostic: "possible", abonne: false, refus: { nombre: 0 }, maintenant: "2026-12-04T10:00:00Z" }) &&
    !doitProposerRappel({ diagnostic: "possible", abonne: true, refus: { nombre: 0 }, maintenant: "2026-12-04T10:00:00Z" }) &&
    !doitProposerRappel({ diagnostic: "refuse", abonne: false, refus: { nombre: 0 }, maintenant: "2026-12-04T10:00:00Z" }) &&
    !doitProposerRappel({ diagnostic: "developpement", abonne: false, refus: { nombre: 0 }, maintenant: "2026-12-04T10:00:00Z" }) &&
    !doitProposerRappel({ diagnostic: "possible", abonne: false, refus: { nombre: 1, dernier: "2026-11-25T10:00:00Z" }, maintenant: "2026-12-04T10:00:00Z" }) &&
    doitProposerRappel({ diagnostic: "possible", abonne: false, refus: { nombre: 1, dernier: "2026-11-15T10:00:00Z" }, maintenant: "2026-12-04T10:00:00Z" }) &&
    !doitProposerRappel({ diagnostic: "possible", abonne: false, refus: { nombre: 2, dernier: "2026-10-01T10:00:00Z" }, maintenant: "2026-12-04T10:00:00Z" }));
const tardLeSoir = [seanceA("2026-11-28T21:30:00Z"), seanceA("2026-11-30T21:40:00Z"), seanceA("2026-12-02T21:45:00Z")];
verifier("Reminders: a learned time inside the quiet hours (22:45) falls back to 18:00",
    decider("2026-12-04T17:00:00Z", { seances: tardLeSoir }).envoyer === true);
const serieDeDeux = [seanceA("2026-12-02T17:00:00Z"), seanceA("2026-12-03T17:00:00Z")];
verifier("Reminders: the current streak counts days in a row up to yesterday",
    serieEnCours(serieDeDeux, "Europe/Paris", "2026-12-04T10:00:00Z") === 2 &&
    serieEnCours([seanceA("2026-12-01T17:00:00Z")], "Europe/Paris", "2026-12-04T10:00:00Z") === 0);
const decisionSerie = decider("2026-12-04T18:30:00Z", { seances: serieDeDeux });
verifier("Reminders: a streak of 2+ days gets an evening message (19:30, not before)",
    decisionSerie.envoyer && decisionSerie.type === "serie" && decisionSerie.heureVisee === "19:30" &&
    decider("2026-12-04T17:00:00Z", { seances: serieDeDeux }).raison === "pas-l-heure");
verifier("Reminders: the streak message waits for a later chosen time (20:00)",
    decider("2026-12-04T19:00:00Z", { seances: serieDeDeux, preferences: { heure: "20:00" } }).type === "serie");
verifier("Reminders: without the streak type, it's a normal daily reminder",
    decider("2026-12-04T17:00:00Z", { seances: serieDeDeux, preferences: { types: { serie: false } } }).type === "quotidien");

const loin = [seanceA("2026-11-25T17:00:00Z")];
const retourEnvoye = (date) => ({ date, type: "retour" });
verifier("Reminders: after 3 days off, a gentle return message",
    decider("2026-12-04T17:00:00Z", { seances: [seanceA("2026-12-01T17:00:00Z")] }).type === "retour" &&
    decider("2026-12-04T17:00:00Z", { seances: [seanceA("2026-12-02T17:00:00Z")] }).type === "quotidien");
verifier("Reminders: the 2nd return waits 5 days",
    decider("2026-12-04T17:00:00Z", { seances: loin, envois: [retourEnvoye("2026-12-01T17:00:00Z")] }).raison === "espacement" &&
    decider("2026-12-06T17:00:00Z", { seances: loin, envois: [retourEnvoye("2026-12-01T17:00:00Z")] }).type === "retour");
verifier("Reminders: the 3rd return waits 10 days",
    decider("2026-12-08T17:00:00Z", { seances: loin, envois: [retourEnvoye("2026-11-28T17:00:00Z"), retourEnvoye("2026-12-03T17:00:00Z")] }).raison === "espacement" &&
    decider("2026-12-13T17:00:00Z", { seances: loin, envois: [retourEnvoye("2026-11-28T17:00:00Z"), retourEnvoye("2026-12-03T17:00:00Z")] }).type === "retour");
verifier("Reminders: nothing more after 3 unanswered return messages",
    decider("2026-12-30T17:00:00Z", { seances: loin, envois: ["2026-11-28", "2026-12-03", "2026-12-13"].map((j) => retourEnvoye(j + "T17:00:00Z")) }).raison === "trop-sans-reponse");
verifier("Reminders: practising again resets the count (old reminders don't count any more)",
    decider("2026-12-04T17:00:00Z", { seances: [...loin, seanceA("2026-12-02T17:00:00Z")],
        envois: ["2026-11-28", "2026-11-30", "2026-12-01"].map((j) => retourEnvoye(j + "T17:00:00Z")) }).type === "quotidien");
verifier("Reminders: someone who never practised gets 3 daily reminders at most",
    decider("2026-12-04T17:00:00Z", { envois: ["2026-12-01", "2026-12-02", "2026-12-03"].map((j) => ({ date: j + "T17:00:00Z", type: "quotidien" })) }).raison === "trop-sans-reponse");
verifier("Reminders: a type you turned off is never sent",
    decider("2026-12-04T17:00:00Z", { seances: loin, preferences: { types: { retour: false } } }).raison === "type-desactive" &&
    decider("2026-12-04T17:00:00Z", { preferences: { types: { quotidien: false } } }).raison === "type-desactive");

// Une journée entière, vérifiée toutes les 15 minutes comme le fera Supabase : un seul envoi.
const envoisJournee = [];
for (let quart = 0; quart < 96; quart++) {
    const instant = new Date(Date.parse("2026-12-03T23:00:00Z") + quart * 15 * 60000).toISOString();
    const decision = decider(instant, { envois: envoisJournee });
    if (decision.envoyer) envoisJournee.push({ date: instant, type: decision.type });
}
verifier("Reminders: a whole day checked every 15 minutes sends exactly one reminder, at 18:00",
    envoisJournee.length === 1 && partiesLocales(envoisJournee[0].date, "Europe/Paris").minutes === 18 * 60);

const contenuSerie = contenuRappel("serie", serieDeDeux, "2026-12-04T18:30:00Z", "Europe/Paris");
const contenuNouveau = contenuRappel("quotidien", [], "2026-12-04T17:00:00Z", "Europe/Paris");
verifier("Reminders: the message suggests your last flow and opens it in Practice",
    contenuSerie.url === "seance.html?flow=sun-b" && contenuSerie.body.includes("Sun Salutation B") &&
    contenuSerie.body.includes("2") && contenuSerie.tag === "yogia-rappel");
verifier("Reminders: without sessions, the suggested flow is Sun Salutation A",
    contenuNouveau.url === "seance.html?flow=sun-a" && contenuNouveau.body.includes("Sun Salutation A"));
verifier("Reminders: every message is filled in (no {flow} or {serie} left)",
    Object.keys(MESSAGES_RAPPELS).every((type) => [0, 1, 2].every((jour) => {
        const texte = contenuRappel(type, serieDeDeux, new Date(Date.parse("2026-12-04T17:00:00Z") + jour * 86400000).toISOString(), "Europe/Paris").body;
        return !texte.includes("{") && texte.length > 10;
    })));

// --- Les rappels côté appli ---
const octetsCle = cleEnOctets(CLE_PUBLIQUE_NOTIFICATIONS);
verifier("Reminders: the public notification key is a valid P-256 key (65 bytes, starts with 4)",
    octetsCle.length === 65 && octetsCle[0] === 4);
verifier("Reminders: iPhone and iPad are recognised (even an iPad that says it's a Mac)",
    estAppareilIOS("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)", "iPhone", 5) &&
    estAppareilIOS("Mozilla/5.0 (Macintosh)", "MacIntel", 5) && !estAppareilIOS("Mozilla/5.0 (Macintosh)", "MacIntel", 0));
const appareilOk = { connecte: true, ios: false, installe: false, pushPossible: true, serviceWorkerActif: true, permission: "default" };
verifier("Reminders: what the card proposes depends on the device",
    diagnosticNotifications(appareilOk) === "possible" &&
    diagnosticNotifications({ ...appareilOk, connecte: false }) === "non-connecte" &&
    diagnosticNotifications({ ...appareilOk, ios: true, pushPossible: false }) === "ios-installer" &&
    diagnosticNotifications({ ...appareilOk, ios: true, installe: true }) === "possible" &&
    diagnosticNotifications({ ...appareilOk, pushPossible: false }) === "non-supporte" &&
    diagnosticNotifications({ ...appareilOk, serviceWorkerActif: false }) === "developpement" &&
    diagnosticNotifications({ ...appareilOk, permission: "denied" }) === "refuse");

// --- Le créateur de flow par IA (version 16) ---
const reponseIA = (etapes, extra) => ({ titre: "Gentle Back Care", description: "A soft flow.", etapes, conseils: ["Move slowly.", "Stop if anything hurts."], ...extra });
const etapeIA = (posture, respirations, cote) => ({ posture, respirations, cote: cote || "none" });
verifier("AI: the request is checked and cleaned before sending",
    validerDemandeIA({ demande: "  gentle   flow  ", niveau: "Advanced", minutes: "20" }).demande === "gentle flow" &&
    validerDemandeIA({ demande: "ok flow", niveau: "Expert", minutes: 999 }).niveau === "Beginner" &&
    validerDemandeIA({ demande: "ok flow", minutes: 999 }).minutes === 15 &&
    !validerDemandeIA({ demande: "a" }).ok && !validerDemandeIA({ demande: "x".repeat(301) }).ok);
const schemaIA = schemaFlowIA(POSTURES.map((p) => p.id));
verifier("AI: the answer format only allows YogaVela's " + POSTURES.length + " poses",
    schemaIA.properties.etapes.items.properties.posture.enum.length === POSTURES.length &&
    schemaIA.additionalProperties === false && schemaIA.properties.etapes.items.additionalProperties === false);
verifier("AI: the catalogue sent to the AI has one line per pose, with levels and cautions",
    catalogueIA(POSTURES).split("\n").length === POSTURES.length && catalogueIA(POSTURES).includes("cat-cow | Cat-Cow | Beginner"));
verifier("AI: the person's text is kept apart from our instructions",
    messageUtilisateurIA({ demande: "relax <b>now</b>", niveau: "Beginner", minutes: 10 }, "x").includes("<request>relax bnow/b</request>"));
verifier("AI: the pose catalogue goes in the system prompt (cached), the person's wish stays out of it",
    catalogueSystemeIA("samasthiti | Equal Standing").startsWith("Pose catalogue") &&
    !messageUtilisateurIA({ demande: "relax", niveau: "Beginner", minutes: 10 }).includes("Pose catalogue"));
verifier("Premium fair use: 50 AI flows and 100 AI checks in 30 days, then a kind message",
    LIMITES_IA.PREMIUM_PAR_MOIS === 50 && LIMITES_ALIGNEMENT_IA.PREMIUM_PAR_MOIS === 100 &&
    !plafondPremiumAtteint(49, 50) && plafondPremiumAtteint(50, 50) &&
    messagePlafondPremium(50, "AI flows").includes("50 AI flows in 30 days"));
const flowIA = validerFlowIA(reponseIA([etapeIA("cat-cow", 6), etapeIA("pose-inventee", 5), etapeIA("savasana", 12)]), POSTURES, "Beginner");
verifier("AI: unknown poses are removed, and the flow starts with Samasthiti and ends with Savasana",
    flowIA.ok && flowIA.flow.etapes.map((e) => e.posture).join(",") === "samasthiti,cat-cow,savasana" &&
    flowIA.flow.etapes[2].respirations === 12 && flowIA.corrections === 1);
verifier("AI: the steps have the same shape as the other flows (texts, breaths)",
    flowIA.flow.etapes[1].respiration === etapeTenue(trouverPosture("cat-cow"), 6).respiration &&
    dureeFlow(flowIA.flow, 2.5) === (1 + 6 + 12) * 2.5);
const poseAvancee = POSTURES.find((p) => p.niveau === "Advanced");
verifier("AI: a pose too hard for the chosen level is removed",
    validerFlowIA(reponseIA([etapeIA("cat-cow", 6), etapeIA(poseAvancee.id, 5)]), POSTURES, "Beginner").flow.etapes.every((e) => e.posture !== poseAvancee.id) &&
    validerFlowIA(reponseIA([etapeIA(poseAvancee.id, 5)]), POSTURES, "Advanced").flow.etapes.some((e) => e.posture === poseAvancee.id));
verifier("AI: breath counts are kept between 1 and 30",
    validerFlowIA(reponseIA([etapeIA("cat-cow", 500), etapeIA("cat-cow", 0)]), POSTURES, "Beginner").flow.etapes.slice(1, 3).map((e) => e.respirations).join(",") === "30,1");
const deuxCotesIA = POSTURES.find((p) => p.deuxCotes && p.niveau === "Beginner");
verifier("AI: two-sided poses get a 'Right side' / 'Left side' note",
    validerFlowIA(reponseIA([etapeIA(deuxCotesIA.id, 5, "right"), etapeIA(deuxCotesIA.id, 5, "left")]), POSTURES, "Beginner")
        .flow.etapes.slice(1, 3).map((e) => e.note).join(",") === "Right side,Left side");
verifier("AI: an empty or broken answer is refused with a clear message",
    !validerFlowIA(null, POSTURES, "Beginner").ok && !validerFlowIA(reponseIA([etapeIA("pose-inventee", 5)]), POSTURES, "Beginner").ok);
const longIA = validerFlowIA(reponseIA([etapeIA("cat-cow", 5)], { titre: "T".repeat(80), conseils: ["a", "b", "c", "d", "e", "f"] }), POSTURES, "Beginner");
verifier("AI: titles and tips are kept short (40 characters, 4 tips at most)",
    longIA.flow.titre.length === 40 && longIA.conseils.length === 4);
verifier("AI: the instructions to the AI include our safety rules and durations",
    consigneSystemeIA().includes("not a doctor") && consigneSystemeIA().includes("2.5 seconds") && consigneSystemeIA().includes("4 seconds per breath") && consigneSystemeIA().includes("ONLY the poses"));

// Test 19 : version 18, les tours, le temps restant, le résumé d'un flow et les séances complètes.
const sunA3 = repeterFlow(FLOWS_DE_BASE[0], 3);
verifier("Rounds: 3 rounds of Sun Salutation A keep the starting position only once",
    sunA3.etapes.length === 11 + 10 * 2 && sunA3.etapes.filter((e) => e.respiration === "Starting position").length === 1 &&
    sunA3.tours === 3 && sunA3.etapes[sunA3.etapes.length - 1].tour === 3);
verifier("Rounds: 1 round returns the same flow, and silly values are kept between 1 and 10",
    repeterFlow(FLOWS_DE_BASE[0], 1) === FLOWS_DE_BASE[0] && repeterFlow(FLOWS_DE_BASE[0], 99).tours === 10 &&
    repeterFlow(FLOWS_DE_BASE[0], "abc") === FLOWS_DE_BASE[0]);
verifier("Rounds: the original flow is not changed", FLOWS_DE_BASE[0].etapes.length === 11 && !FLOWS_DE_BASE[0].etapes[0].tour);
const etapesTest = [{ respirations: 2 }, { respirations: 4 }, {}];
verifier("Time left: the rest of the current step plus all the next ones",
    tempsRestantFlow(etapesTest, 0, 3) === 3 + 5 * DUREE_RESPIRATION && tempsRestantFlow(etapesTest, 2, 1) === 1);
verifier("Time left is shown like a stopwatch", formaterChrono(125) === "2:05" && formaterChrono(0.2) === "0:01" && formaterChrono(-4) === "0:00");
const resumeHanches = resumeFlow(FLOWS_DE_BASE.find((f) => f.id === "hip-opening"));
verifier("Flow card: the level is the hardest pose, and the main body part comes first",
    resumeHanches.niveau === "Intermediate" && resumeHanches.zones[0] === "hips" && resumeHanches.zones.length === 2);
verifier("Flow card: a Beginner session is labelled Beginner",
    resumeFlow(FLOWS_DE_BASE.find((f) => f.id === "morning-wake-up")).niveau === "Beginner");
const arbre = flowPourPosture(trouverPosture("vrksasana"));
verifier("Practice this pose: a two-sided pose gets a right side, then a left side, held longer",
    arbre.etapes.length === 2 && coteEtape(arbre.etapes[0]) === "R" && coteEtape(arbre.etapes[1]) === "L" &&
    arbre.etapes[0].respirations >= 8 && arbre.id === "pose-vrksasana");
verifier("Practice this pose: a transition pose is held at least 8 breaths",
    flowPourPosture(trouverPosture("urdhva-hastasana")).etapes[0].respirations === 8);
const completes = FLOWS_DE_BASE.filter((f) => f.complete);
// 27 décembre 2026 : la vraie durée (temps pour se placer compris), au rythme « Auto ».
const minutesReelles = (f) => f.etapes.reduce((t, e) => t + dureeEtapeFlow(f, e, RYTHME_AUTO), 0) / 60;
verifier("There are at least 3 complete sessions of 15 to 20 minutes, and none over 50 min",
    completes.filter((f) => minutesReelles(f) >= 14.5 && minutesReelles(f) <= 20.5).length >= 3 &&
    completes.every((f) => minutesReelles(f) >= 4.5 && minutesReelles(f) <= 50.5));
// 27 décembre 2026 (Kevin : « arrondis les séances vers le haut, sans rien retirer ») :
// chaque séance de YogaVela dure un nombre rond de minutes (multiple de 5), à 30 s près.
verifier("Every YogaVela session lasts a round number of minutes (15, 20, 25… within 30 s)",
    FLOWS_DE_BASE.filter((f) => f.complete || f.style === "yin").every((f) => {
        const m = minutesReelles(f);
        return Math.abs(m - Math.round(m / 5) * 5) <= 0.5;
    }));
const trouverFlowParId = (id) => FLOWS_DE_BASE.find((f) => f.id === id);
verifier("A session made of several flows (or rounds) ends with a slightly longer Savasana to last a round number of minutes",
    [[{ flow: trouverFlowParId("sun-hatha"), tours: 1 }, { flow: trouverFlowParId("evening-unwind"), tours: 1 }],
     [{ flow: trouverFlowParId("sleep-deep-rest"), tours: 1 }, { flow: trouverFlowParId("evening-unwind"), tours: 1 }]].every((blocs) => {
        const m = minutesDesBlocs(blocs);
        return Math.abs(m - Math.round(m / 5) * 5) <= 0.26 && combinerFlows(blocs).etapes.at(-1).posture === "savasana";
    }));
verifier("Today: a 15-minute profile can get a session of up to 20 minutes, and the guided relaxation is never repeated",
    tempsMaxSeance(15) === 20.5 && tempsMaxSeance(30) === 35.5 && Math.abs(tempsMaxSeance(60) - 70.8) < 0.01 &&
    noterFlowPourProfil(FLOWS_DE_BASE.find((f) => f.savasanaGuidee), validerReponsesQuiz({ passe: true }), "soir").tours === 1);
// Une description qui annonce des minutes dit vrai (« Fifteen gentle minutes » = 15 min, à 1 min près).
const NOMBRES_EN_LETTRES = { Five: 5, Ten: 10, Fifteen: 15, Twenty: 20, "Twenty-five": 25, Thirty: 30, Forty: 40 };
const dureesLogiques = completes.filter((f) => {
    const m = minutesReelles(f);
    const annonce = (f.description || "").match(/^(Five|Ten|Fifteen|Twenty-five|Twenty|Thirty|Forty)\b/);
    return !annonce || Math.abs(m - NOMBRES_EN_LETTRES[annonce[1]]) <= 1;
});
verifier("A session whose description gives its length really lasts that long" +
    (dureesLogiques.length === completes.length ? "" : " (off: " + completes.filter((f) => !dureesLogiques.includes(f)).map((f) => f.id + " " + minutesReelles(f).toFixed(1)).join(", ") + ")"),
    dureesLogiques.length === completes.length);
// Le côté gauche vient juste après le droit, ou après tout l'enchaînement du côté droit (version 21).
verifier("Complete sessions end with a long Savasana and every right side has its left side, in the same order",
    completes.every((f) => {
        const droite = f.etapes.filter((e) => coteEtape(e) === "R").map((e) => e.posture).join();
        const gauche = f.etapes.filter((e) => coteEtape(e) === "L").map((e) => e.posture).join();
        const premierGauche = (posture) => f.etapes.findIndex((e) => coteEtape(e) === "L" && e.posture === posture);
        const premierDroit = (posture) => f.etapes.findIndex((e) => coteEtape(e) === "R" && e.posture === posture);
        return f.etapes[f.etapes.length - 1].posture === "savasana" && f.etapes[f.etapes.length - 1].respirations >= 20 &&
            droite === gauche && f.etapes.filter((e) => coteEtape(e)).every((e) => premierDroit(e.posture) < premierGauche(e.posture));
    }));
verifier("The Beginner sessions only use Beginner poses",
    ["morning-wake-up", "evening-unwind", "gentle-back", "hips-lower-back", "shoulders-neck", "sleep-deep-rest", "gentle-flow"].every((id) =>
        FLOWS_DE_BASE.find((f) => f.id === id).etapes.every((e) => trouverPosture(e.posture).niveau === "Beginner")));

// Test 20 : la recherche de postures (recherche.js).
const noms = (liste) => liste.map((p) => p.id);
verifier("Search: by English or Sanskrit name, without accents or capitals",
    noms(rechercherPostures(POSTURES, "Tree")).includes("vrksasana") && noms(rechercherPostures(POSTURES, "ADHO")).includes("chien-tete-en-bas"));
verifier("Search: by body part, even in everyday words (hamstring, legs, back)",
    rechercherPostures(POSTURES, "hamstring").length > 5 && rechercherPostures(POSTURES, "legs").length > 5 &&
    noms(rechercherPostures(POSTURES, "back")).includes("bhujangasana"));
verifier("Search: empty words are ignored (a pose for my hips = hips)",
    rechercherPostures(POSTURES, "a pose for my hips").length === rechercherPostures(POSTURES, "hips").length);
verifier("Search: several words narrow the list, or widen it if no pose has them all",
    rechercherPostures(POSTURES, "hips standing").every((p) => p.position === "Standing") &&
    ["vrksasana", "sirsasana"].every((id) => rechercherPostures(POSTURES, "tree headstand").some((p) => p.id === id)) &&
    rechercherPostures(POSTURES, "tree headstand").length < 10);
verifier("Search: an empty search shows every pose", rechercherPostures(POSTURES, "  ").length === POSTURES.length);
verifier("Search: the edit distance counts the letters to change",
    distanceEdition("warior", "warrior") === 1 && distanceEdition("chair", "chair") === 0 && distanceEdition("kitten", "sitting") === 3);
verifier("Search: a typo gets a suggestion (warior → Warrior), nonsense gets none",
    suggestionRecherche("warior", POSTURES) === "Warrior" && suggestionRecherche("zzzzzzzz", POSTURES) === null &&
    suggestionRecherche("", POSTURES) === null);

// Test 21 : la page Progress et l'écran de fin (progres-regles.js). Les dates sont à l'heure de l'appareil.
const midi = (annee, mois, jour, heure = 12) => new Date(annee, mois - 1, jour, heure, 0, 0);
const seancesTest = [
    { date: midi(2026, 12, 1).toISOString(), secondes: 600, postures: ["samasthiti", "savasana"] },
    { date: midi(2026, 12, 2).toISOString(), secondes: 300, postures: ["samasthiti"] },
    { date: midi(2026, 12, 3, 7).toISOString(), secondes: 300, postures: ["vrksasana"] },
    { date: midi(2026, 12, 5).toISOString(), secondes: 120, postures: ["vrksasana"] },
    { date: midi(2026, 12, 6).toISOString(), secondes: 60, postures: [] },
];
verifier("Streak: counts the days in a row up to today, or yesterday if not practised yet today",
    serieActuelle(seancesTest, midi(2026, 12, 6, 20)) === 2 && serieActuelle(seancesTest, midi(2026, 12, 7, 9)) === 2 &&
    serieActuelle(seancesTest, midi(2026, 12, 8, 9)) === 0);
verifier("Best streak: the longest run of days, ever", meilleureSerie(seancesTest) === 3 && meilleureSerie([]) === 0);
verifier("Best streak works across the end of a month",
    meilleureSerie([{ date: midi(2026, 11, 30).toISOString() }, { date: midi(2026, 12, 1).toISOString() }]) === 2);
verifier("Minutes of the month: only this month's sessions",
    minutesDuMois(seancesTest, midi(2026, 12, 20)) === 23 && minutesDuMois(seancesTest, midi(2027, 1, 2)) === 0);
const calendrierTest = calendrierPratique(seancesTest, midi(2026, 12, 7), 12); // le 7 décembre 2026 est un lundi
const derniereSemaine = calendrierTest[calendrierTest.length - 1];
const avantDerniere = calendrierTest[calendrierTest.length - 2];
verifier("Calendar: 12 weeks of 7 days, starting on a Monday, today in the last week",
    calendrierTest.length === 12 && calendrierTest.every((s) => s.length === 7) &&
    new Date(calendrierTest[0][0].jour + "T12:00:00").getDay() === 1 && derniereSemaine[0].jour === "2026-12-07" &&
    derniereSemaine[1].futur && !derniereSemaine[0].futur);
verifier("Calendar: each day has its minutes and a colour level",
    avantDerniere[0].jour === "2026-11-30" && avantDerniere[1].minutes === 10 && avantDerniere[1].niveau === 2 &&
    avantDerniere[6].niveau === 1 && avantDerniere[4].niveau === 0);
const badgesTest = badgesGagnes(seancesTest).map((b) => b.id);
verifier("Badges: first practice, 5 sessions, 3 days in a row, a 10-minute session and the early bird",
    ["premiere", "cinq", "serie3", "complete", "matin"].every((id) => badgesTest.includes(id)) &&
    !badgesTest.includes("dix") && !badgesTest.includes("serie7"));
verifier("Badges: only the badges won by the last session are celebrated",
    nouveauxBadges(seancesTest.slice(0, 4), seancesTest).map((b) => b.id).join(",") === "cinq" &&
    nouveauxBadges([], []).length === 0);
verifier("Every badge says how to earn it and what it means",
    BADGES.every((b) => b.titre && b.description && b.aGagner && b.icone));
const humeursTest = [
    { date: midi(2026, 12, 6).toISOString(), humeur: "calme" },
    { date: midi(2026, 12, 5).toISOString(), humeur: "calme" },
    { date: midi(2026, 10, 1).toISOString(), humeur: "fatigue" },
];
const resumeHumeursTest = resumeHumeurs(humeursTest, midi(2026, 12, 7));
verifier("Feelings: only the last 30 days are counted",
    resumeHumeursTest.length === 1 && resumeHumeursTest[0].id === "calme" && resumeHumeursTest[0].nombre === 2);

// Test 22 : la Série 1 d'Ashtanga et le rythme de respiration (version 19).
const primaire = FLOWS_DE_BASE.find((f) => f.id === "ashtanga-primary");
verifier("The Ashtanga Primary Series exists, is 'traditional', and only uses known poses",
    Boolean(primaire) && primaire.traditionnel === true && !primaire.complete &&
    primaire.etapes.every((e) => trouverPosture(e.posture)));
verifier("Primary Series: starts in Samasthiti, ends with a long Savasana, every right side has its left side",
    primaire.etapes[0].posture === "samasthiti" && primaire.etapes[primaire.etapes.length - 1].posture === "savasana" &&
    primaire.etapes[primaire.etapes.length - 1].respirations >= 20 &&
    primaire.etapes.every((e, i) => coteEtape(e) !== "R" ||
        primaire.etapes.slice(i + 1, i + 5).some((suite) => suite.posture === e.posture && coteEtape(suite) === "L")));
verifier("Primary Series: 5 Sun Salutations A and 3 B (counted by their 5-breath Downward Dogs)",
    primaire.etapes.filter((e) => e.posture === "chien-tete-en-bas" && e.respirations === 5).length === 8);
verifier("Primary Series: practised with the long Ashtanga breath (8 s), it lasts about 75 to 100 minutes",
    primaire.rythmeConseille === 8 && dureeFlow(primaire) / 60 > 75 && dureeFlow(primaire) / 60 < 100 &&
    Math.abs(dureeFlow(primaire, 2.5) - respirationsFlow(primaire) * 2.5) < 0.01);
const guerrierGauche = posturePourCote(trouverPosture("guerrier-1"), "L");
const guerrierDroit = completerPoints(trouverPosture("guerrier-1").avatar);
verifier("Left side, side view: the figure faces the same way, the legs swap (front leg ↔ back leg)",
    guerrierGauche.avatar.genou[0] === guerrierDroit.genou2[0] && guerrierGauche.avatar.genou2[0] === guerrierDroit.genou[0] &&
    guerrierGauche.avatar.tete[0] === guerrierDroit.tete[0] && posturePourCote(trouverPosture("guerrier-1"), "R") === trouverPosture("guerrier-1"));
const triangle = trouverPosture("utthita-trikonasana");
verifier("Left side, front view: the figure is mirrored",
    posturePourCote(triangle, "L").avatarFace.tete[0] === 100 - triangle.avatarFace.tete[0]);
verifier("Breathing pace: only 2.5, 4, 5 or 8 seconds are allowed (anything else → 2.5)",
    rythmeValide("8") === 8 && rythmeValide("4") === 4 && rythmeValide(5) === 5 && rythmeValide("12") === 2.5 && rythmeValide(null) === 2.5);
{
    const maintenant = new Date("2026-12-11T12:00:00Z");
    const sauvegarde = { flow: "morning-wake-up", titre: "Morning Wake-Up", tours: 2, index: 5, total: 70, date: "2026-12-11T09:00:00Z" };
    verifier("Continue (mobile review): a started session can be resumed for 12 hours, at the right step",
        seanceAReprendre(sauvegarde, maintenant) === sauvegarde &&
        seanceAReprendre({ ...sauvegarde, date: "2026-12-10T20:00:00Z" }, maintenant) === null &&
        seanceAReprendre({ ...sauvegarde, index: 0 }, maintenant) === null &&
        seanceAReprendre({ ...sauvegarde, index: 70 }, maintenant) === null &&
        seanceAReprendre(null, maintenant) === null &&
        adresseReprise(sauvegarde) === "seance.html?flow=morning-wake-up&tours=2&etape=6");
    verifier("Continue: a single pose and a day of a program are found again",
        adresseReprise({ ...sauvegarde, flow: "pose-vrksasana", tours: 1 }) === "seance.html?posture=vrksasana&tours=1&etape=6" &&
        adresseReprise({ ...sauvegarde, programme: "back-5", jour: 0 }).endsWith("&etape=6&programme=back-5&jour=0"));
    verifier("Search: poses with the word in their name come first, high-risk ones last when you search for a need",
        !estARisque(rechercherPostures(POSTURES, "sleep")[0]) && estARisque(rechercherPostures(POSTURES, "sleep").at(-1)) &&
        /tree/i.test(rechercherPostures(POSTURES, "tree")[0].nom) && /warrior/i.test(rechercherPostures(POSTURES, "warrior")[0].nom));
}
verifier("Camera cost (mobile review): said before tapping, for guests, members and Premium",
    noteCoutCamera(false, null).includes("free account") &&
    noteCoutCamera(true, { solde: 17 }) === "📷 3 credits per camera session · you have 17." &&
    noteCoutCamera(true, null) === "📷 3 credits per camera session." &&
    noteCoutCamera(true, { solde: 0, premiumJusquAu: "2099-01-01" }).includes("Premium"));
verifier("Today's reason for the recommended session is translated into French",
    traduireFr("For relaxation and better sleep, a calm end to the day.") === "Pour te détendre et mieux dormir, finir la journée en douceur." &&
    traduireFr("For more energy.") === "Pour plus d'énergie.");
verifier("A guest can try the camera coach once per device, 60 seconds, without an account (never the Check-up)",
    essaiCameraInviteDisponible(null) && !essaiCameraInviteDisponible("2026-12-27") &&
    !essaiCameraInviteDisponible(null, "circuit") && SECONDES_ESSAI_CAMERA_INVITE === 60 &&
    noteCoutCamera(false, null, new Date(), "camera", true).includes("60 seconds, no account") &&
    noteCoutCamera(false, null, new Date(), "camera", false).includes("free account") &&
    noteCoutCamera(true, { solde: 17 }, new Date(), "camera", true) === "📷 3 credits per camera session · you have 17." &&
    traduireFr(MESSAGE_FIN_ESSAI_CAMERA) !== MESSAGE_FIN_ESSAI_CAMERA);
{
    const replies = localStorage.getItem("iaYoga.flowsReplies");
    const deplies = localStorage.getItem("iaYoga.flowsDeplies");
    localStorage.removeItem("iaYoga.flowsReplies");
    localStorage.removeItem("iaYoga.flowsDeplies");
    const parDefaut = flowEstReplie("essai", true) === true && flowEstReplie("essai", false) === false;
    changerRepli("essai", false);
    const ouvert = flowEstReplie("essai", true) === false;
    changerRepli("essai", true);
    const ferme = flowEstReplie("essai", false) === true;
    if (replies === null) localStorage.removeItem("iaYoga.flowsReplies"); else localStorage.setItem("iaYoga.flowsReplies", replies);
    if (deplies === null) localStorage.removeItem("iaYoga.flowsDeplies"); else localStorage.setItem("iaYoga.flowsDeplies", deplies);
    verifier("Flows (mobile review): collapsed by default on phones, and a flow opened by hand stays open",
        parDefaut && ouvert && ferme);
}
verifier("Breathing: your own pace from 2 to 10 s, rounded to half a second, with breaths a minute",
    rythmeValide("6") === 6 && rythmeValide("3.3") === 3.5 && rythmeValide("1") === 2.5 && rythmeValide("abc") === 2.5 &&
    rythmePersonnel(6) === true && rythmePersonnel(4) === false && rythmePersonnel(RYTHME_AUTO) === false &&
    texteRythme(6) === "6 s per breath · 10 breaths a minute" && reglageRythmeValide("7.5") === 7.5);
verifier("Breathing pace: a flow's breath count doesn't depend on the pace",
    respirationsFlow(sunA) === 15 && respirationsFlow({ etapes: [{ respirations: 3 }, {}] }) === 4);
verifier("Every base flow has goals (buts) for the Today page",
    FLOWS_DE_BASE.every((f) => Array.isArray(f.buts) && f.buts.length > 0));

verifier("Primary Series: every pose of the series is in the library and the full seated sequence is there",
    POSTURES.filter((p) => p.series.includes("Ashtanga Primary Series")).every((p) => primaire.etapes.some((e) => e.posture === p.id)) &&
    ["marichyasana-b", "marichyasana-d", "bhujapidasana", "kurmasana", "garbha-pindasana", "supta-konasana",
        "ubhaya-padangusthasana", "urdhva-mukha-paschimottanasana", "setu-bandhasana", "karnapidasana",
        "urdhva-padmasana", "pindasana", "uttana-padasana", "yoga-mudra", "utpluthih"]
        .every((id, i, liste) => i === 0 || primaire.etapes.findIndex((e) => e.posture === id) > primaire.etapes.findIndex((e) => e.posture === liste[i - 1])));
verifier("The library has grown to at least 140 poses, each with tips, benefits and precautions, with no duplicate name",
    POSTURES.length >= 140 && new Set(POSTURES.map((p) => p.nom.toLowerCase())).size === POSTURES.length && POSTURES.every((p) => p.conseils.length >= 1 && p.bienfaits.length >= 1 && p.precautions.length >= 1 &&
        NIVEAUX.includes(p.niveau) && p.zones.every((z) => ZONES.includes(z))));

// Test 23 : la page Today (accueil-regles.js). L'heure est passée en paramètre.
const matin = new Date(2026, 11, 8, 7, 30);
const soir = new Date(2026, 11, 8, 21, 0);
verifier("Today: the greeting follows the time of day",
    salutationSelonHeure(matin) === "Good morning" && salutationSelonHeure(new Date(2026, 11, 8, 14)) === "Good afternoon" &&
    salutationSelonHeure(soir) === "Good evening");
const anciennesReponses = validerReponsesQuiz({ niveau: "Expert", but: "detente", temps: 7 });
verifier("Today: unknown quiz answers are replaced by the defaults (old V19 answers still work)",
    anciennesReponses.niveau === "Beginner" && anciennesReponses.but === "detente" && anciennesReponses.buts.join() === "detente" &&
    anciennesReponses.temps === 15 && validerReponsesQuiz(null).niveau === "Beginner" &&
    validerReponsesQuiz({ niveau: "Intermediate" }).niveau === "Intermediate");
const conseilDebutant = seanceConseillee(FLOWS_DE_BASE, { niveau: "Beginner", but: "detente", temps: 10 }, soir);
verifier("Today: a beginner who wants to relax in the evening gets a calm Beginner flow",
    conseilDebutant && conseilDebutant.flow.buts.includes("detente") && resumeFlow(conseilDebutant.flow).niveau === "Beginner" &&
    !conseilDebutant.flow.traditionnel);
verifier("Today: a short flow is suggested in several rounds",
    [matin, soir].every((quand) => {
        const conseil = seanceConseillee([sunA], { niveau: "Advanced", temps: 5 }, quand);
        return conseil.tours >= 2 && conseil.tours <= 5;
    }));
verifier("Today: the Primary Series is only suggested to advanced practitioners",
    seanceConseillee([primaire, sunA], { niveau: "Intermediate", temps: 20 }, matin).flow.id === "sun-a");
verifier("Today: the same day gives the same suggestion",
    seanceConseillee(FLOWS_DE_BASE, null, matin).flow.id === seanceConseillee(FLOWS_DE_BASE, null, new Date(2026, 11, 8, 9)).flow.id);
const poseDuJour = postureDuJour(POSTURES, matin, "Beginner");
verifier("Today's pose: the same all day, within the person's level",
    poseDuJour && poseDuJour.id === postureDuJour(POSTURES, soir, "Beginner").id && poseDuJour.niveau === "Beginner");
verifier("Programs: every day uses an existing flow",
    PROGRAMMES.every((p) => p.jours.length >= 5 && p.jours.every((j) => FLOWS_DE_BASE.some((f) => f.id === j.flow))));
const programmeTest = PROGRAMMES[0];
let suiviTest = marquerJourProgramme(null, 0, new Date(2026, 11, 7, 8));
suiviTest = marquerJourProgramme(suiviTest, 0, new Date(2026, 11, 8, 8)); // le même jour : pas de doublon
suiviTest = marquerJourProgramme(suiviTest, 1, new Date(2026, 11, 8, 8));
const etatTest = etatProgramme(programmeTest, suiviTest, matin);
verifier("Programs: days are counted once, and the next day is the first one not done",
    suiviTest.faits.length === 2 && etatTest.faits === 2 && etatTest.prochain === 2 && etatTest.faitAujourdhui && !etatTest.termine);
verifier("Programs: not started → day 1; all done → finished",
    etatProgramme(programmeTest, null, matin).prochain === 0 &&
    etatProgramme(programmeTest, { faits: programmeTest.jours.map((_, jour) => ({ jour, date: "2026-12-01T08:00:00" })) }, matin).termine);
verifier("Programs: the Practice address carries the flow, the rounds and the day",
    adresseJourProgramme(PROGRAMMES[2], 0) === "seance.html?flow=sun-a&tours=3&programme=morning-7&jour=0");

// Test 24 : les sons doux (sons.js) et la voix la plus naturelle (voix.js).
verifier("Sounds: bell and background off by default, soft music in Savasana on; unknown settings are ignored",
    JSON.stringify(validerReglageSons(null)) === JSON.stringify({ cloche: false, ambiance: "aucune", savasana: "musique" }) &&
    validerReglageSons({ savasana: "guidee" }).savasana === "guidee" && validerReglageSons({ savasana: "rock" }).savasana === "musique" &&
    validerReglageSons({ cloche: true, ambiance: "disco" }).ambiance === "aucune" &&
    validerReglageSons({ cloche: true, ambiance: "vagues" }).cloche === true);
verifier("Sounds: the bell rings only for holds of 3 breaths or more",
    doitSonnerCloche({ respirations: 5 }) && !doitSonnerCloche({ respirations: 1 }) && !doitSonnerCloche({}) && !doitSonnerCloche(null));
const guidee = phrasesSavasanaGuidee(100); // 40 respirations de 2,5 s
verifier("Guided Savasana: starts after the announcement, phrases at least 12 s apart, the wake-up 15 s before the end",
    guidee.length >= 4 && guidee[0].temps === 8 && guidee[guidee.length - 1].temps === 85 &&
    guidee[guidee.length - 1].texte.includes("roll onto your side") &&
    guidee.every((p, i) => i === 0 || p.temps - guidee[i - 1].temps >= 11));
verifier("Guided Savasana: nothing for a very short rest, all 7 phrases for a long one",
    phrasesSavasanaGuidee(25).length === 0 && phrasesSavasanaGuidee(300).length === PHRASES_SAVASANA.length + 1);
const voixTest = [
    { name: "Albert", lang: "en-US", localService: true },
    { name: "Thomas", lang: "fr-FR", localService: true },
    { name: "Samantha", lang: "en-US", localService: true },
    { name: "Ava (Premium)", lang: "en-US", localService: true },
    { name: "Google US English", lang: "en-US", localService: false },
];
verifier("Voice: the most natural English voice is chosen (Premium, Enhanced, Natural…)",
    meilleureVoix(voixTest).name === "Ava (Premium)" && meilleureVoix(voixTest.slice(0, 3)).name === "Samantha");
verifier("Voice: novelty and non-English voices are never chosen",
    meilleureVoix(voixTest.slice(0, 2)) === null && voixAnglaisesTriees(voixTest).every((v) => v.name !== "Albert" && v.lang.startsWith("en")));

// Test 25 : les familles de variantes (version 20).
const idsFamilles = FAMILLES_POSTURES.flatMap((famille) => famille.postures);
verifier("Variations: every family has at least 2 known poses, and a pose is in one family at most",
    FAMILLES_POSTURES.every((famille) => famille.postures.length >= 2 && famille.postures.every((id) => trouverPosture(id))) &&
    new Set(idsFamilles).size === idsFamilles.length);
const variantesNouvelles = ["kickstand-tree", "plank-on-knees", "down-dog-bent-knees", "ardha-navasana", "supported-camel",
    "side-plank-on-knee", "headstand-prep", "ardha-sarvangasana", "mermaid", "parsva-bakasana", "one-legged-dolphin"];
verifier("Variations: the new variants are in the library and each belongs to a family",
    POSTURES.length >= 180 && variantesNouvelles.every((id) => trouverPosture(id) && idsFamilles.includes(id)));
const variantesArbre = variantesDePosture("vrksasana");
verifier("Variations: Tree has Kickstand Tree as easier and Half Bound Lotus Forward Bend as more challenging",
    variantesArbre.famille === "Tree" && variantesArbre.plusFaciles.map((p) => p.id).join() === "kickstand-tree" &&
    variantesArbre.plusDifficiles.map((p) => p.id).join() === "ardha-baddha-padmottanasana");
const variantesPlanche = variantesDePosture("phalakasana");
verifier("Variations: a lower level is always easier, a higher level always more challenging",
    variantesPlanche.plusFaciles.some((p) => p.id === "plank-on-knees") && variantesPlanche.plusDifficiles.some((p) => p.id === "chaturanga") &&
    FAMILLES_POSTURES.every((famille) => famille.postures.every((id) => {
        const v = variantesDePosture(id);
        const niveau = NIVEAUX.indexOf(trouverPosture(id).niveau);
        return v.plusFaciles.every((p) => NIVEAUX.indexOf(p.niveau) <= niveau) &&
            v.plusDifficiles.every((p) => NIVEAUX.indexOf(p.niveau) >= niveau) &&
            v.plusFaciles.length + v.plusDifficiles.length === famille.postures.length - 1;
    })));
verifier("Variations: a pose without a family (or an unknown id) has no variations",
    variantesDePosture("savasana") === null && variantesDePosture("not-a-pose") === null);

function trouverFlowTest(id) {
    return FLOWS_DE_BASE.find((f) => f.id === id);
}

// Test 26 : version 21 — le pantin, les styles Vinyasa / Hatha et le profil de pratique.
const pointsDroits = completerPoints(trouverPosture("samasthiti").avatar);
verifier("Figure: without a 'taille', the waist is halfway between hips and shoulders; backbends have their own",
    Math.abs(pointsDroits.taille[1] - (pointsDroits.epaule[1] + pointsDroits.hanche[1]) / 2) < 0.01 &&
    ["urdhva-dhanurasana", "ustrasana", "bhujangasana", "marjaryasana"].every((id) => Array.isArray(trouverPosture(id).avatar.taille)));
const bustes = contoursBusteDeFace(completerPoints(trouverPosture("virabhadrasana-2").avatarFace));
verifier("Figure: from the front, the woman has a narrower waist and the man wider shoulders",
    bustes.neutre.length === 4 && bustes.femme.length === 6 && bustes.homme.length === 4 &&
    Math.abs(bustes.homme[1][0] - bustes.homme[0][0]) > Math.abs(bustes.neutre[1][0] - bustes.neutre[0][0]));
verifier("Figure: a woman or a man (no neutral figure since version 23); anything else is the woman",
    pantinValide("femme") === "femme" && pantinValide("homme") === "homme" && pantinValide("neutre") === "femme" &&
    pantinValide("robot") === "femme" && pantinValide(null) === "femme" && PANTINS.length === 2);
const svgFemme = dessinerAvatar(trouverPosture("utkatasana").avatar, "femme", "queue");
const svgHomme = dessinerAvatar(trouverPosture("utkatasana").avatar, "homme");
verifier("Figure: each shape is drawn twice (outline, then fill), with skin, clothes, hair and a face",
    svgFemme.querySelector(".corps-femme") !== null &&
    svgFemme.querySelectorAll(".avec-contour path").length === svgFemme.querySelectorAll(".plein path").length &&
    ["peau", "haut", "bas", "cheveux", "oeil", "sourcil", "bouche"].every((classe) => svgFemme.querySelector("." + classe)));
verifier("Figure: the man wears a T-shirt with sleeves, the woman a tank top and a ponytail",
    svgHomme.querySelector(".corps-homme .manche") !== null && svgFemme.querySelector(".manche") === null &&
    svgFemme.querySelector(".elastique") !== null && svgHomme.querySelector(".elastique") === null);

verifier("Styles: every base flow says if it is Vinyasa or Hatha",
    FLOWS_DE_BASE.every((f) => STYLES_FLOW[f.style]) && styleFlow(sunA) === "vinyasa" && styleFlow(trouverFlowTest("evening-unwind")) === "hatha");
verifier("Styles: the style of a new flow is guessed from its holds",
    styleFlow({ etapes: [1, 1, 1, 2, 5].map((respirations) => ({ posture: "samasthiti", respirations })) }) === "vinyasa" &&
    styleFlow({ etapes: [5, 8, 5, 1, 10].map((respirations) => ({ posture: "samasthiti", respirations })) }) === "hatha" &&
    styleFlow({ etapes: [] }) === "hatha");
const etapesStyle = (liste) => liste.map(([posture, respirations]) => ({ posture, respirations }));
verifier("Styles: a Vinyasa flow can hold poses for several breaths (the Chaturanga → Upward Dog → Downward Dog link counts)",
    styleFlow({ etapes: etapesStyle([["samasthiti", 1], ["chaturanga", 1], ["chien-tete-en-haut", 1], ["chien-tete-en-bas", 5],
        ["guerrier-1", 5], ["virabhadrasana-2", 5], ["utthita-trikonasana", 5], ["vrksasana", 5], ["savasana", 10]]) }) === "vinyasa" &&
    FLOWS_DE_BASE.filter((f) => f.style === "hatha").every((f) => styleFlow({ etapes: f.etapes }) === "hatha"));
const vinyasaSansTenue = etapesStyle(["samasthiti", "urdhva-hastasana", "uttanasana", "ardha-uttanasana", "chaturanga",
    "chien-tete-en-haut", "chien-tete-en-bas", "utkatasana", "guerrier-1"].map((id) => [id, 1]));
const vinyasaAvecTenues = vinyasaSansTenue.map((etape) => ["chien-tete-en-bas", "guerrier-1"].includes(etape.posture) ? { ...etape, respirations: 5 } : etape);
verifier("Flow advice: a Vinyasa flow with no held pose gets a tip to hold a few poses for 3 to 5 breaths",
    conseilsPourFlow(vinyasaSansTenue).some((c) => c.texte.startsWith("Vinyasa doesn't mean always moving")) &&
    !conseilsPourFlow(vinyasaAvecTenues).some((c) => c.texte.startsWith("Vinyasa doesn't mean always moving")));
verifier("Styles: 'Auto' breath follows the style (Vinyasa 2.5 s, Hatha 4 s), a chosen pace wins, Ashtanga keeps 8 s",
    rythmeDuFlow(sunA, RYTHME_AUTO) === 2.5 && rythmeDuFlow(trouverFlowTest("evening-unwind"), RYTHME_AUTO) === 4 &&
    rythmeDuFlow(trouverFlowTest("evening-unwind"), 5) === 5 && rythmeDuFlow(primaire, 2.5) === 8 &&
    reglageRythmeValide(null) === RYTHME_AUTO && reglageRythmeValide("auto") === RYTHME_AUTO && reglageRythmeValide("4") === 4);
verifier("Styles: the guided relaxation stays 5 minutes long",
    Math.round(dureeFlow(trouverFlowTest("guided-relaxation")) / 60) === 5);

const profilTest = validerReponsesQuiz({ experience: "plus-2-ans", frequence: 6, temps: 20, buts: ["force", "inconnu", "dos"],
    moment: "soir", style: "vinyasa", zones: ["genoux", "orteils"], pantin: "femme" });
verifier("Profile: answers are checked; the level comes from the experience",
    profilTest.niveau === "Advanced" && profilTest.buts.join() === "force,dos" && profilTest.zones.join() === "genoux" &&
    profilTest.pantin === "femme" && profilTest.style === "vinyasa" &&
    niveauSelonProfil("debut", 6) === "Beginner" && niveauSelonProfil("6-mois-2-ans", 2) === "Intermediate" && niveauSelonProfil("plus-2-ans", 4) === "Intermediate");
verifier("Profile: knees to go easy on → poses whose precautions talk about the knees are flagged",
    zonesAMenagerPour(trouverPosture("supta-virasana"), ["genoux"]).join() === "genoux" &&
    zonesAMenagerPour(trouverPosture("samasthiti"), ["genoux", "poignets"]).length === 0 &&
    zonesAMenagerPour(trouverPosture("phalakasana"), ["poignets"]).join() === "poignets");
const poseDouce = postureDuJour(POSTURES, matin, "Advanced", ["genoux", "poignets", "cou"]);
verifier("Profile: today's pose avoids the areas to go easy on",
    poseDouce && zonesAMenagerPour(poseDouce, ["genoux", "poignets", "cou"]).length === 0);
verifier("Profile: a Hatha lover gets a Hatha session when the rest is equal",
    styleFlow(seanceConseillee(FLOWS_DE_BASE, { experience: "debut", temps: 20, style: "hatha", buts: [] }, matin).flow) === "hatha");
const planDebutant = planDeDepart(FLOWS_DE_BASE, { experience: "debut", frequence: 4, temps: 10, buts: ["detente"], style: "hatha" });
verifier("First 2 weeks: 3 sessions a week for '3-4 times', only beginner flows, existing flows, gentle start",
    planDebutant.id === ID_PLAN_DEPART && planDebutant.jours.length === 6 &&
    planDebutant.jours.every((j) => FLOWS_DE_BASE.some((f) => f.id === j.flow) && niveauDuFlow(trouverFlowTest(j.flow)) === 0) &&
    new Set(planDebutant.jours.map((j) => j.flow)).size >= 2);
verifier("First 2 weeks: 2 or 5 sessions a week, and the plan is found like a program",
    planDeDepart(FLOWS_DE_BASE, { frequence: 2 }).jours.length === 4 && planDeDepart(FLOWS_DE_BASE, { frequence: 6 }).jours.length === 10 &&
    trouverProgramme(ID_PLAN_DEPART, planDebutant) === planDebutant && trouverProgramme("back-5", planDebutant).id === "back-5" &&
    trouverProgramme(ID_PLAN_DEPART) === null);

// Test 27 : la main qui tient le pied, et les postures sur le dos (remarques de Kevin).
const distanceTest = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const tenues = POSTURES.filter((p) => p.avatar.tient);
verifier("Figure: every hand that holds a foot (or ankle, knee) is exactly on it, with an elbow of the right length",
    tenues.length >= 25 && tenues.every((p) => {
        const points = completerPoints(p.avatar);
        return Object.entries(p.avatar.tient).every(([main, cible]) => {
            const epaule = points[main === "main" ? "epaule" : "epaule2"];
            const coude = points[main === "main" ? "coude" : "coude2"];
            const ok = distanceTest(points[main], points[cible]) < 0.01;
            const bras = distanceTest(epaule, coude);
            return ok && bras > LONGUEUR_BRAS - 0.2 && bras < LONGUEUR_BRAS * 1.25 && !("tient" in points);
        });
    }));
verifier("Figure: holding a foot never needs an arm stretched more than 20%",
    tenues.every((p) => Object.entries(p.avatar.tient).every(([main, cible]) => {
        const points = completerPoints(p.avatar);
        return distanceTest(points[main === "main" ? "epaule" : "epaule2"], points[cible]) <= (LONGUEUR_BRAS + LONGUEUR_AVANT_BRAS) * 1.2;
    })));
verifier("Figure: on the left side, the hand still holds the right foot",
    (() => {
        const gauche = avatarPourCote(trouverPosture("natarajasana").avatar, "L");
        return distanceTest(gauche.main, gauche.cheville) < 0.01 || distanceTest(gauche.main2, gauche.cheville2) < 0.01;
    })());
const surLeDos = ["savasana", "supta-padangusthasana", "supta-matsyendrasana", "ananda-balasana", "supta-kapotasana",
    "setu-bandha-sarvangasana", "bridge-lifts", "viparita-karani", "supta-baddha-konasana", "apanasana"];
verifier("Figure: lying on the back, the head and shoulders rest on the floor",
    surLeDos.every((id) => trouverPosture(id).avatar.tete[1] >= 88 && trouverPosture(id).avatar.epaule[1] >= 88));
const charrue = trouverPosture("halasana").avatar;
verifier("Figure: in Plough, the legs go over the head (head and feet on the same side of the shoulders)",
    Math.sign(charrue.tete[0] - charrue.epaule[0]) === Math.sign(charrue.pied[0] - charrue.epaule[0]) && charrue.pied[1] >= 90);

// Test 28 : durées de 15 min à plus d'une heure, séances composées, programmes vérifiés.
verifier("Profile: time choices are 15 min, 30 min, 1 hour and more; old answers move to the nearest one",
    QUESTIONS_QUIZ.find((q) => q.id === "temps").reponses.map((r) => r.valeur).join() === "15,30,60,90" &&
    validerReponsesQuiz({ temps: 10 }).temps === 15 && validerReponsesQuiz({ temps: 20 }).temps === 30 && validerReponsesQuiz({ temps: 60 }).temps === 60);
const blocsTest = [{ flow: trouverFlowTest("morning-wake-up"), tours: 1 }, { flow: trouverFlowTest("evening-unwind"), tours: 1 }];
const seanceComposee = combinerFlows(blocsTest);
verifier("Long sessions: flows in a row keep one starting position and one Savasana, at the end",
    seanceComposee.etapes.length === blocsTest[0].flow.etapes.length - 1 + blocsTest[1].flow.etapes.length &&
    seanceComposee.etapes.filter((e) => e.posture === "savasana").length === 1 &&
    seanceComposee.etapes[seanceComposee.etapes.length - 1].posture === "savasana" &&
    seanceComposee.titre === "Morning Wake-Up + Evening Unwind");
verifier("Long sessions: the address of a session made of several flows can be read back",
    JSON.stringify(blocsDeSeanceComposee(seanceComposee.id)) === JSON.stringify([{ flow: "morning-wake-up", tours: 1 }, { flow: "evening-unwind", tours: 1 }]) &&
    blocsDeSeanceComposee("sun-a") === null && blocsDeSeanceComposee("seance:") === null);
const minutesPlan = (plan) => plan.jours.map((jour) => minutesDeBase(seanceDuJour(jour, FLOWS_DE_BASE)));
const planUneHeure = planDeDepart(FLOWS_DE_BASE, { experience: "6-mois-2-ans", frequence: 4, temps: 60 });
verifier("First 2 weeks: with 1 hour, each session lasts about an hour (several flows in a row)",
    minutesPlan(planUneHeure).every((m) => m >= 45 && m <= 75) && planUneHeure.jours.some((jour) => jour.blocs.length > 1));
verifier("First 2 weeks: the minutes announced on the card are the real ones",
    [15, 30, 60, 90].every((temps) => {
        const plan = planDeDepart(FLOWS_DE_BASE, { experience: "debut", frequence: 2, temps });
        const reelles = minutesPlan(plan).map(Math.round);
        const nombres = plan.description.match(/(\d+)(?:–(\d+))? min/);
        const bas = Number(nombres[1]);
        const haut = Number(nombres[2] || nombres[1]);
        return reelles.every((m) => (nombres[2] ? m >= bas && m <= haut : Math.abs(m - bas) <= 3));
    }));
verifier("Programs: every day opens an existing session, and Practice counts it as that day",
    [...PROGRAMMES, planUneHeure].every((programme) => programme.jours.every((jour, i) => {
        const seance = seanceDuJour(jour, FLOWS_DE_BASE);
        const adresse = new URLSearchParams(adresseJourProgramme(programme, i).split("?")[1]);
        return seance && seance.id === idSeanceDuJour(jour) && adresse.get("flow") === idSeanceDuJour(jour) && adresse.get("jour") === String(i);
    })));
verifier("Today: the chosen program is shown with its next day",
    programmeEnCours({ actif: "back-5", suivis: { "back-5": { debut: "2026-12-01", faits: [{ jour: 0, date: "2026-12-01" }] } } }, matin).jour === 1 &&
    programmeEnCours({ actif: "back-5", suivis: {} }, matin).total === 5 &&
    programmeEnCours({ actif: null }, matin) === null && programmeEnCours({ actif: "inconnu" }, matin) === null);

// Test 29 : le questionnaire n'enferme pas — la séance du jour suit aussi l'historique.
const profilVariete = { experience: "debut", temps: 15, buts: ["detente"], style: "hatha" };
const sansHistorique = seanceConseillee(FLOWS_DE_BASE, profilVariete, soir);
const hier = new Date(soir.getTime() - 24 * 3600 * 1000).toISOString();
const avecHistorique = seanceConseillee(FLOWS_DE_BASE, profilVariete, soir, [{ date: hier, flowId: sansHistorique.flow.id }]);
verifier("Today: the flow practised yesterday isn't suggested again today (variety beyond the profile)",
    avecHistorique.flow.id !== sansHistorique.flow.id &&
    seanceConseillee(FLOWS_DE_BASE, profilVariete, soir, [{ date: "2026-01-01", flowId: sansHistorique.flow.id }]).flow.id === sansHistorique.flow.id);
verifier("Today: a flow done inside a longer session also counts as practised",
    foisRecentes("evening-unwind", [{ date: hier, flowId: "seance:morning-wake-upx1+evening-unwindx1" }], soir) === 1 &&
    foisRecentes("sun-a", [{ date: hier, flowId: "seance:morning-wake-upx1+evening-unwindx1" }], soir) === 0);
verifier("Welcome: skipping the questionnaire gives the default profile",
    validerReponsesQuiz({ passe: true }).niveau === "Beginner" && validerReponsesQuiz({ passe: true }).temps === 15);

// Test 30 : l'écran apaisant de Savasana (savasana-ecran.js).
verifier("Savasana screen: the landscape changes every 45 s, in a loop, and each one is drawn",
    sceneSavasana(0, 0).id === "lac" && sceneSavasana(0, 44).id === "lac" && sceneSavasana(0, 45).id === "mer" &&
    sceneSavasana(2, 45).id === "lac" && sceneSavasana(1, -5).id === "mer" &&
    SCENES_SAVASANA.every((scene) => dessinerScene(scene.id).querySelectorAll("rect, circle, path").length >= 3));
verifier("Savasana screen: the first landscape changes from one day to the next, and the words change every 20 s",
    departSceneSavasana(new Date(2026, 11, 10, 12)) !== departSceneSavasana(new Date(2026, 11, 11, 12)) &&
    phraseEcranSavasana(0) !== phraseEcranSavasana(20) && phraseEcranSavasana(0) === phraseEcranSavasana(19.9));

// Test 31 : la correction des postures (version 21).
// Fabrique de faux points MediaPipe à partir de nos propres dessins du pantin :
// une posture bien faite (notre dessin) doit passer toutes ses règles.
function pointsDepuisAvatar(avatar) {
    const pts = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0 }));
    const poser = (index, nom, secours) => {
        const p = avatar[nom] || (secours && avatar[secours]);
        if (p) pts[index] = { x: p[0] / 100, y: p[1] / 100, visibility: 1 };
    };
    poser(0, "tete");
    poser(11, "epaule"); poser(12, "epaule2", "epaule");
    poser(13, "coude"); poser(14, "coude2", "coude");
    poser(15, "main"); poser(16, "main2", "main");
    poser(23, "hanche"); poser(24, "hanche2", "hanche");
    poser(25, "genou"); poser(26, "genou2", "genou");
    poser(27, "cheville"); poser(28, "cheville2", "cheville");
    poser(29, "cheville"); poser(30, "cheville2", "cheville");
    poser(31, "pied"); poser(32, "pied2", "pied");
    return pts;
}
function dessinDeReference(posture) {
    const avatar = posture.vueCamera === "face" && posture.avatarFace ? posture.avatarFace : posture.avatar;
    return pointsDepuisAvatar(completerPoints(avatar));
}

const corrigeables = posturesCorrigeables();
const echecsDessins = corrigeables.filter((posture) => {
    const dessins = [posture.avatar, posture.avatarFace].filter(Boolean).map((a) => pointsDepuisAvatar(completerPoints(a)));
    return !dessins.some((pts) => verifierPosture(pts, posture).every((r) => r.statut === "ok"));
}).map((posture) => posture.id);
verifier("Alignment: at least 40 poses can be checked, and our own drawing of each one passes all its rules" +
    (echecsDessins.length ? " (fails: " + echecsDessins.join(", ") + ")" : ""),
    corrigeables.length >= 40 && echecsDessins.length === 0);
verifier("Alignment: every rule uses a known measure, has a sensible range and a message",
    corrigeables.every((p) => p.alignement.every((r) => typeof MESURES[r.mesure] === "function" &&
        r.min >= 0 && r.max <= 180 && r.min < r.max && (r.siTropPetit || r.siTropGrand))) &&
    corrigeables.every((p) => p.alignement.every((r) => r.mesure in NOMS_MESURES_IA)));
// 27 décembre 2026 : la correction visuelle. Le membre idéal tombe dans la zone de la règle.
{
    const chaise = trouverPosture("utkatasana");
    const debout = pointsDepuisAvatar(completerPoints(trouverPosture("samasthiti").avatar));
    const resultats = verifierPosture(debout, chaise);
    const guides = guidesVisuels(resultats, debout);
    const genou = resultats.find((r) => r.regle.mesure === "genou");
    const guideGenou = guideVisuel(genou, debout);
    const angleIdeal = guideGenou && calculerAngle(debout[27].visibility ? debout[27] : debout[28], guideGenou.sommet, guideGenou.ideal);
    const brasBasG2 = pointsDepuisAvatar(completerPoints(trouverPosture("virabhadrasana-2").avatar)).map((p, i) => (i === 15 || i === 16 ? { ...p, y: p.y + 0.12 } : p));
    const guidesG2 = guidesVisuels(verifierPosture(brasBasG2, trouverPosture("virabhadrasana-2")), brasBasG2);
    const bienFait = pointsDepuisAvatar(completerPoints(chaise.avatar));
    verifier("Visual correction: a straight-legged Chair gets at most 2 guides, the ideal thigh bends the knee into its range, a well-made pose gets none",
        guides.length >= 1 && guides.length <= 2 && guideGenou !== null && guideGenou.type === "membre" &&
        angleIdeal >= genou.regle.min && angleIdeal <= genou.regle.max &&
        guidesG2.some((g) => g.guide.mesure === "brasHorizontaux" && g.guide.ideal.y < g.guide.actuel.y) &&
        guidesVisuels(verifierPosture(bienFait, chaise), bienFait).length === 0);
    const cache = debout.map((p, i) => (i === 25 || i === 26 ? { ...p, visibility: 0.2 } : p));
    verifier("Visual correction: no guide for a joint the camera can't see",
        guideVisuel({ regle: genou.regle, angle: 175, sommet: 25 }, cache) === null);
}

const guerrier2 = trouverPosture("virabhadrasana-2");
const dessinG2 = pointsDepuisAvatar(completerPoints(guerrier2.avatar));
const brasBas = dessinG2.map((p, i) => (i === 15 || i === 16 ? { ...p, y: p.y + 0.12 } : p));
const resultatsBras = verifierPosture(brasBas, guerrier2);
const brasR = resultatsBras.find((r) => r.regle.mesure === "brasHorizontaux");
verifier("Alignment: Warrior 2 with the arms dropping is corrected, a small miss is only 'almost', and the score drops",
    brasR.statut === "a-corriger" && noteAlignement(resultatsBras) < noteAlignement(verifierPosture(dessinG2, guerrier2)) &&
    noteAlignement(verifierPosture(dessinG2, guerrier2)) === 100 &&
    verifierPosture(dessinG2.map((p, i) => (i === 15 || i === 16 ? { ...p, y: p.y + 0.08 } : p)), guerrier2)
        .find((r) => r.regle.mesure === "brasHorizontaux").statut === "presque");
const brasDevines = dessinG2.map((p, i) => (i === 15 || i === 16 ? { ...p, y: p.y + 0.12, visibility: 0.55 } : p));
verifier("V42: a point the camera only guesses (visibility under 0.65) is never corrected, and the rule is not scored",
    verifierPosture(brasDevines, guerrier2).find((r) => r.regle.mesure === "brasHorizontaux").statut === "invisible" &&
    noteAlignement(verifierPosture(brasDevines, guerrier2)) === 100 &&
    verifierPosture(dessinG2.map((p, i) => (i === 16 ? { ...p, y: p.y + 0.12, visibility: 0.55 } : p)), guerrier2)
        .find((r) => r.regle.mesure === "brasHorizontaux").statut === "ok");
// Version 43 : la description avant les respirations, et les consignes pendant la tenue.
{
    const guerrier = trouverPosture("virabhadrasana-2");
    const tenue8 = { posture: guerrier.id, respiration: "Hold for 8 breaths", respirations: 8 };
    const installation = installationEtape({ etapes: [tenue8] }, tenue8);
    const annonce = texteApresInstallation(tenue8, guerrier);
    verifier("V43: the voice gives the placement cues first, then time to get into the pose, then the name and the breaths",
        etapeDecrite(null, tenue8, guerrier) && texteAnnonce(tenue8, guerrier, true) === guerrier.description &&
        annonce === guerrier.nom + ". Hold for 8 breaths." &&
        installation >= Math.round(secondesDeParole(guerrier.description)) + 3 && installation <= INSTALLATION_MAX);
    verifier("V43: on the left side or a later round, the cues again only for a long hold; never in a moving pose, Savasana or an Ashtanga series",
        etapeDecrite(null, { ...tenue8, note: "Left side" }, guerrier) && etapeDecrite(null, { ...tenue8, tour: 2 }, guerrier) &&
        !etapeDecrite(null, { ...tenue8, respirations: 5, note: "Left side" }, guerrier) &&
        !etapeDecrite(null, { ...tenue8, respirations: 5, tour: 2 }, guerrier) && etapeDecrite(null, { ...tenue8, respirations: 5 }, guerrier) &&
        !etapeDecrite(null, etapeTenue(trouverPosture("cat-cow"), 8), trouverPosture("cat-cow")) &&
        !etapeDecrite(null, { posture: "savasana", respirations: 30 }, trouverPosture("savasana")) &&
        !etapeDecrite({ rythmeConseille: 8 }, tenue8, guerrier) && installationEtape({ rythmeConseille: 8 }, tenue8) === 0);
    const consignes = consignesPendantTenue(tenue8, guerrier, 40, installation);
    verifier("V43: during a long hold, the pose's tips are spread after the announcement, never in the last 3 seconds",
        consignes.length >= 2 && consignes.every((c, i) => guerrier.conseils.includes(c.texte) && c.siLibre &&
            c.temps >= installation + secondesDeParole(annonce) && c.temps + secondesDeParole(c.texte) <= 37 && (i === 0 || c.temps > consignes[i - 1].temps)));
    verifier("V43: no tips for a short hold, a moving pose or Savasana; all of them in a long Yin hold, calmly spaced",
        consignesPendantTenue({ ...tenue8, respirations: 3 }, guerrier, 12).length === 0 &&
        consignesPendantTenue(etapeTenue(trouverPosture("cat-cow"), 8), trouverPosture("cat-cow"), 32).length === 0 &&
        consignesPendantTenue({ posture: "savasana", respirations: 30 }, trouverPosture("savasana"), 120).length === 0 &&
        consignesPendantTenue({ posture: guerrier.id, respirations: 36 }, guerrier, 180).length === guerrier.conseils.length);
}
// Version 43 : les mains à l'intérieur des pieds (remarque de Kevin) : le bras proche derrière la jambe proche.
{
    const lezard = trouverPosture("utthan-pristhasana");
    const ordre = (svg) => [...svg.querySelectorAll(".cote-proche .bras, .cote-proche .cuisse")].map((f) => (f.classList.contains("bras") ? "bras" : "jambe"));
    const svgLezard = dessinerAvatar(lezard.avatar);
    const svgGuerrier = dessinerAvatar(trouverPosture("virabhadrasana-2").avatar);
    verifier("V43: in Lizard, Crow or Malasana the near arm is drawn behind the near leg (hands inside the feet); elsewhere in front",
        ordre(svgLezard)[0] === "bras" && ordre(svgGuerrier)[0] === "jambe" &&
        ["malasana", "bakasana", "prasarita-padottanasana"].every((id) => trouverPosture(id).avatar.brasDedans === true) &&
        !("brasDedans" in completerPoints(lezard.avatar)) && !avatarPourCote(lezard.avatar, "L").brasDedans &&
        melangerPostures(trouverPosture("balasana").avatar, lezard.avatar, 0.8).brasDedans === true);
}
// Version 43 : plus de postures vérifiées (règles partielles).
const posturesV43 = Object.keys(ALIGNEMENT_V43).map(trouverPosture);
verifier("V43: about 140 poses can be checked by the camera, never a High risk, Expert or moving pose",
    corrigeables.length >= 140 && posturesV43.every((p) => p && p.alignement && !jamaisProposee(p) && !p.dynamique));
verifier("V43: each new pose passes its rules with the drawing the camera sees (front view poses: the front drawing)",
    posturesV43.every((p) => {
        const dessin = vueCameraPour(p) === "face" ? p.avatarFace : p.avatar;
        return dessin && verifierPosture(pointsDepuisAvatar(completerPoints(dessin)), p).every((r) => r.statut === "ok");
    }));
const tibiaDevine = pointsDepuisAvatar(completerPoints(trouverPosture("baddha-virabhadrasana").avatar))
    .map((p, i) => ([25, 26, 27, 28].includes(i) ? { ...p, visibility: 0.4 } : p));
verifier("V43: Humble Warrior with the legs badly seen: the legs are not corrected, only the rules the camera can check",
    verifierPosture(tibiaDevine, trouverPosture("baddha-virabhadrasana")).every((r) => r.statut === "invisible"));
verifier("Alignment: the score goes from 100 (in range) to 0 (30° or more away), and is null without measures",
    noteAlignement([{ angle: 170, regle: { min: 160, max: 180 } }]) === 100 &&
    noteAlignement([{ angle: 130, regle: { min: 160, max: 180 } }]) === 0 &&
    noteAlignement([{ angle: 145, regle: { min: 160, max: 180 } }]) === 50 &&
    noteAlignement([{ statut: "invisible", regle: { min: 0, max: 10 } }]) === null);
// Le placement : de face ou de profil, et tout le corps dans l'image.
const deFace = pointsDepuisAvatar(completerPoints(trouverPosture("samasthiti").avatarFace));
const deProfil = pointsDepuisAvatar(completerPoints(trouverPosture("samasthiti").avatar));
verifier("Alignment: the app knows if you face the camera or stand sideways",
    orientationCorps(deFace) === "face" && orientationCorps(deProfil) === "profil");
verifier("Alignment: a side-view pose asks you to turn sideways, a front-view pose to face the camera",
    analyserAlignement(deFace, trouverPosture("guerrier-1")).placement === "Turn sideways to the camera for this pose." &&
    analyserAlignement(deProfil, trouverPosture("vrksasana")).placement === "Face the camera for this pose." &&
    analyserAlignement(deProfil, trouverPosture("samasthiti")).placement === null &&
    analyserAlignement(deProfil, trouverPosture("samasthiti")).note === 100);
const sansPieds = deProfil.map((p, i) => (i >= 27 ? { ...p, visibility: 0.1 } : p));
const tropLoin = deProfil.map((p) => ({ ...p, x: 0.5 + (p.x - 0.5) * 0.25, y: 0.5 + (p.y - 0.5) * 0.25 }));
const auBord = deProfil.map((p) => ({ ...p, x: p.x + 0.5 }));
verifier("Alignment: framing tips when the feet are hidden, when you're too far, or out of the picture",
    verifierCadrage(sansPieds) === "Step back a little: I need to see your feet." &&
    verifierCadrage(tropLoin) === "Come a little closer to the camera." &&
    verifierCadrage(auBord) === "Move a little to your right: you're cut off on the left." &&
    verifierCadrage(deProfil) === null);
// Version 32 : le cadre de la caméra en couleur
verifier("Camera frame: green when the whole body is visible, orange with a short tip, red when nobody is there",
    cadrageCourt(deProfil).etat === "visible" && cadrageCourt(deProfil).texte === "Whole body in view" &&
    cadrageCourt(sansPieds).etat === "partiel" && cadrageCourt(sansPieds).texte === "Step back" &&
    cadrageCourt(tropLoin).texte === "Come closer" && cadrageCourt(auBord).texte === "Move right" &&
    cadrageCourt(null).etat === "absent" && cadrageCourt([]).etat === "absent");
verifier("Camera frame: every framing tip has a short text for the badge",
    [sansPieds, tropLoin, auBord, deProfil.map((p) => ({ ...p, visibility: 0 }))].every((points) =>
        Object.keys(TEXTES_CADRAGE_COURTS).includes(verifierCadrage(points)) && cadrageCourt(points).texte.length <= 20));
{
    const aGauche = deProfil.map((p) => ({ ...p, x: p.x - 0.5 }));
    const enHaut = deProfil.map((p) => ({ ...p, y: p.y - 0.4 }));
    verifier("Camera frame: the tip says which way to move (the video is shown as a mirror)",
        cadrageCourt(aGauche).texte === "Move left" && cadrageCourt(auBord).texte === "Move right" &&
        cadrageCourt(enHaut).texte === "Step back" &&
        cadrageCourt(deProfil.map((p, i) => (i >= 29 ? { ...p, y: 1.05, visibility: 0.1 } : p))).texte === "Step back");
    verifier("Camera frame: red with “More light needed” when the room is too dark, even with someone in view",
        cadrageCourt(deProfil, 1, 1, true).etat === "absent" && cadrageCourt(deProfil, 1, 1, true).texte === "More light needed" &&
        cadrageCourt(null, 1, 1, true).texte === "More light needed");
    const sombre = new Uint8ClampedArray(32 * 24 * 4).fill(20);
    const clair = new Uint8ClampedArray(32 * 24 * 4).fill(160);
    verifier("Camera frame: the light is measured on a tiny copy of the image",
        Math.round(luminositeMoyenne(clair)) === 160 && manqueDeLumiere(luminositeMoyenne(sombre)) &&
        !manqueDeLumiere(luminositeMoyenne(clair)) && luminositeMoyenne(null) === 255);
    const manquants = pointsManquants(sansPieds);
    verifier("Camera frame: the hidden or cut-off points are found, and kept inside the picture to blink",
        manquants.map((m) => m.nom).sort().join() === "chevilleDroite,chevilleGauche,piedDroit,piedGauche" &&
        pointsManquants(deProfil).length === 0 && pointsManquants(null).length === 0 &&
        pointsManquants(auBord).every((m) => m.x <= 0.97 && m.x >= 0.03 && m.y <= 0.97 && m.y >= 0.03) &&
        pointsManquants(auBord).length > 0);
    verifier("Camera frame: “You're in frame” only when it turns green, at most once every 8 seconds",
        doitAnnoncerCadrage("partiel", "visible", 10) && doitAnnoncerCadrage(null, "visible", 0) &&
        !doitAnnoncerCadrage("visible", "visible", 10) && !doitAnnoncerCadrage("visible", "partiel", 10) &&
        !doitAnnoncerCadrage("partiel", "visible", 15, 10) && doitAnnoncerCadrage("absent", "visible", 18, 10));
    verifier("Camera frame: the “in frame” sound exists and does nothing without audio",
        typeof jouerSignalCadrage === "function" && typeof preparerAudio === "function");
}
{
    const suivre = creerSuiviCadrage(0.4);
    const etapes = [suivre("absent", 0), suivre("visible", 0.1), suivre("visible", 0.3), suivre("visible", 0.5),
        suivre("partiel", 0.6), suivre("visible", 0.7), suivre("visible", 1.2)];
    verifier("Camera frame: the colour only changes when the new state lasts (no flicker)",
        etapes.join(",") === "absent,absent,absent,visible,visible,visible,visible");
}
const lisser = creerLisseur(0.5);
lisser([{ x: 0, y: 0, visibility: 1 }], 0);
const lisse = lisser([{ x: 1, y: 1, visibility: 1 }], 0.03);
const apresCoupure = lisser([{ x: 0.2, y: 0.2, visibility: 1 }], 2);
verifier("Alignment: points are smoothed between frames, and reset after a pause",
    lisse[0].x === 0.5 && lisse[0].y === 0.5 && apresCoupure[0].x === 0.2);
verifier("Coach: a camera placement tip is said first, before angle corrections",
    correctionPrincipale([{ regle: { mesure: "placement" }, statut: "a-corriger", message: "Face the camera for this pose." },
        { regle: { mesure: "genou", min: 160, max: 180 }, angle: 100, statut: "a-corriger", message: "Straighten" }]).message === "Face the camera for this pose.");

// Test 32 : les crédits (version 22), les règles sans serveur.
const demain = new Date(Date.now() + 86400000).toISOString();
verifier("Credits: 3 for a camera session, 3 for AI feedback, 2 for an AI flow, 20 to start",
    COUTS_CREDITS.camera === 3 && COUTS_CREDITS["bilan-ia"] === 3 && COUTS_CREDITS["flow-ia"] === 2 && CREDITS_BIENVENUE === 20);
verifier("Credits: Premium can do everything; otherwise you need enough credits",
    peutPayer({ solde: 0, premiumJusquAu: demain }, "camera") && peutPayer({ solde: 3 }, "camera") &&
    !peutPayer({ solde: 2 }, "camera") && peutPayer({ solde: 2 }, "flow-ia") &&
    !peutPayer({ solde: 0, premiumJusquAu: "2020-01-01T00:00:00Z" }, "camera") && !peutPayer(null, "camera"));
verifier("Credits: 20 welcome credits = 6 camera sessions; the counter text",
    utilisationsRestantes({ solde: 20 }, "camera") === 6 && utilisationsRestantes({ solde: 0, premiumJusquAu: demain }, "camera") === Infinity &&
    texteCredits({ solde: 1 }) === "✦ 1 credit" && texteCredits({ solde: 17 }) === "✦ 17 credits" &&
    texteCredits({ solde: 0, premiumJusquAu: demain }) === "✦ Premium");
verifier("Credits: the packs are less interesting than Premium (yearly is the highlighted offer)",
    OFFRES_YOGAVELA.premium.filter((o) => o.meilleure).map((o) => o.id).join() === "premium-annuel" &&
    OFFRES_YOGAVELA.packs.every((pack) => pack.credits > 0 && pack.prix));

// Test 33 : les paiements Stripe (version 22), les règles sans réseau.
verifier("Stripe: the app only sends an offer id; unknown offers and pages are refused",
    validerDemandePaiement({ action: "payer", offre: "credits-10", page: "camera.html" }).page === "camera.html" &&
    !validerDemandePaiement({ action: "payer", offre: "credits-1000" }).ok &&
    validerDemandePaiement({ action: "payer", offre: "credits-10", page: "https://evil.example" }).page === "accueil.html" &&
    validerDemandePaiement({ action: "gerer" }).ok && !validerDemandePaiement({ action: "rembourser" }).ok);
verifier("Stripe: every offer shown in 'Unlock YogaVela' can be paid",
    [...OFFRES_YOGAVELA.premium, ...OFFRES_YOGAVELA.packs].every((offre) => OFFRES_STRIPE[offre.id]) &&
    OFFRES_YOGAVELA.packs.every((pack) => OFFRES_STRIPE[pack.id].credits === pack.credits));
const prixTest = JSON.stringify({ "premium-annuel": "price_a", "premium-mensuel": "price_m", "credits-10": "price_10", "credits-30": "price_30" });
verifier("Stripe: the STRIPE_PRIX secret needs a price for every offer",
    lirePrixStripe(prixTest).ok && !lirePrixStripe('{"credits-10":"price_10"}').ok && !lirePrixStripe("not json").ok);
const parametresAbonnement = new Map(parametresSessionPaiement({ offre: "premium-annuel", prix: "price_a", idPersonne: "u1",
    idClient: "cus_1", origine: "http://localhost:3000", page: "camera.html" }));
const parametresPack = new Map(parametresSessionPaiement({ offre: "credits-10", prix: "price_10", idPersonne: "u1",
    idClient: "cus_1", origine: "http://localhost:3000", page: "accueil.html", taxeAuto: true }));
verifier("Stripe: Premium opens a subscription page, a pack a one-time payment, both remembering who pays",
    parametresAbonnement.get("mode") === "subscription" && parametresAbonnement.get("subscription_data[metadata][user_id]") === "u1" &&
    parametresAbonnement.get("success_url") === "http://localhost:3000/camera.html?paiement=ok" &&
    parametresPack.get("mode") === "payment" && parametresPack.get("metadata[offre]") === "credits-10" &&
    !parametresPack.has("subscription_data[metadata][user_id]") && parametresPack.get("automatic_tax[enabled]") === "true" &&
    origineRetourPaiement("https://evil.example", ["https://a", "http://b"]) === "https://a");
verifier("Stripe: the form encoding",
    encoderFormulaireStripe([["line_items[0][price]", "price_1"], ["a", "b c"]]) === "line_items%5B0%5D%5Bprice%5D=price_1&a=b%20c");
verifier("Stripe: Premium lasts until the end of the paid period, and stops when cancelled",
    finAbonnementStripe({ status: "active", items: { data: [{ current_period_end: 1800000000 }] } }) === new Date(1800000000000).toISOString() &&
    finAbonnementStripe({ status: "active", current_period_end: 1700000000 }) === new Date(1700000000000).toISOString() &&
    finAbonnementStripe({ status: "canceled", current_period_end: 1800000000 }) === null && finAbonnementStripe(null) === null);
verifier("Stripe: a paid pack adds its credits; unpaid or unknown → nothing",
    creditsDeSessionStripe({ mode: "payment", payment_status: "paid", metadata: { user_id: "u1", offre: "credits-30" } }).credits === 30 &&
    creditsDeSessionStripe({ mode: "payment", payment_status: "unpaid", metadata: { user_id: "u1", offre: "credits-30" } }) === null &&
    creditsDeSessionStripe({ mode: "subscription", payment_status: "paid", metadata: { user_id: "u1", offre: "premium-annuel" } }) === null &&
    creditsDeSessionStripe({ mode: "payment", payment_status: "paid", metadata: { user_id: "u1", offre: "premium-annuel" } }) === null);
const parametresGeres = new Map(parametresSessionPaiement({ offre: "premium-mensuel", prix: "price_m", idPersonne: "u1",
    idClient: "cus_1", origine: "http://localhost:3000", page: "accueil.html", gestionStripe: true, taxeAuto: true }));
verifier("Stripe: with Managed Payments, Stripe handles the taxes (no automatic_tax, which it refuses)",
    parametresGeres.get("managed_payments[enabled]") === "true" && !parametresGeres.has("automatic_tax[enabled]") &&
    !parametresGeres.has("customer_update[address]") && !parametresPack.has("managed_payments[enabled]"));
verifier("Stripe: a refund takes back the credits of the pack, in proportion",
    creditsARetirer({ amount: 1199, amount_refunded: 1199, refunded: true }, 30) === 30 &&
    creditsARetirer({ amount: 1000, amount_refunded: 500, refunded: false }, 30) === 15 &&
    creditsARetirer({ amount: 1000, amount_refunded: 0, refunded: false }, 30) === 0 && creditsARetirer(null, 30) === 0);
const aboStripe = { source: "stripe", produit: "premium-mensuel", actif_jusqu_au: "2026-12-31T00:00:00Z" };
const leJour = (texte) => new Date(texte).getTime() / 1000;
verifier("Stripe: refunding the current period stops Premium; an older month, a partial refund or an Apple purchase doesn't",
    remboursementArretePremium({ refunded: true, created: leJour("2026-11-30T12:00:00Z") }, aboStripe) &&
    !remboursementArretePremium({ refunded: true, created: leJour("2026-10-30T12:00:00Z") }, aboStripe) &&
    !remboursementArretePremium({ refunded: false, created: leJour("2026-12-01T00:00:00Z") }, aboStripe) &&
    !remboursementArretePremium({ refunded: true, created: leJour("2026-12-01T00:00:00Z") }, { ...aboStripe, source: "apple" }) &&
    remboursementArretePremium({ refunded: true, created: leJour("2026-01-02T00:00:00Z") }, { ...aboStripe, produit: "premium-annuel" }));

verifier("Credits: the line shown before paying on the website says how to cancel and the 14-day refund rule",
    TEXTE_REMBOURSEMENT.includes("cancel anytime") && TEXTE_REMBOURSEMENT.includes("14-day refunds"));

// Test 34 : les listes déroulantes à nos couleurs (version 22).
const optionsTest = [{ texte: "🗣️ Voice: automatic" }, { texte: "Samantha · en-US" }, { texte: "Daniel · en-GB", desactivee: true }, { texte: "Karen · en-AU" }];
verifier("Lists: arrows skip disabled options and stop at the ends",
    prochaineOptionListe(optionsTest, 1, 1) === 3 && prochaineOptionListe(optionsTest, 3, 1) === 3 &&
    prochaineOptionListe(optionsTest, 0, -1) === 0 && premiereOptionListe(optionsTest, true) === 3);
verifier("Lists: typing letters jumps to an option (emojis ignored)",
    optionParLettres(optionsTest, "ka", 0) === 3 && optionParLettres(optionsTest, "voice", 2) === 0 &&
    optionParLettres(optionsTest, "da", 0) === -1 && optionParLettres(optionsTest, "zz", 0) === -1);
verifier("Voices: macOS 'funny' voices are hidden, in French too",
    voixPourRire({ name: "Bulles", lang: "en-US", voiceURI: "com.apple.speech.synthesis.voice.Bubbles" }) &&
    voixPourRire({ name: "Mauvaises nouvelles", lang: "en-US", voiceURI: "x" }) &&
    voixPourRire({ name: "Quelqu'un", lang: "en-US", voiceURI: "com.apple.speech.synthesis.voice.BadNews" }) &&
    !voixPourRire({ name: "Samantha", lang: "en-US", voiceURI: "com.apple.voice.compact.en-US.Samantha" }) &&
    !voixPourRire({ name: "Google UK English Female", lang: "en-GB", voiceURI: "Google UK English Female" }));
if (popoverDisponible()) {
    const zoneListe = document.createElement("div");
    document.body.append(zoneListe);
    const selectTest = document.createElement("select");
    selectTest.setAttribute("aria-label", "Voice");
    for (const [valeur, texte] of [["a", "Automatic"], ["s", "Samantha"], ["k", "Karen"]]) selectTest.append(new Option(texte, valeur));
    zoneListe.append(selectTest);
    const listeTest = ameliorerListe(selectTest);
    let changements = 0;
    selectTest.addEventListener("change", () => changements++);
    const texteAvant = listeTest.bouton.textContent;
    selectTest.value = "s";
    const texteApresCode = listeTest.bouton.textContent;
    listeTest.ouvrir();
    const ouverte = listeTest.panneau.matches(":popover-open") && listeTest.panneau.querySelectorAll('[role="option"]').length === 3 &&
        listeTest.bouton.getAttribute("aria-expanded") === "true";
    listeTest.panneau.querySelectorAll('[role="option"]')[2].click();
    verifier("Lists: our list shows the choice, opens, and choosing updates the real <select> (with 'change')",
        texteAvant === "Automatic" && texteApresCode === "Samantha" && ouverte && selectTest.value === "k" && changements === 1 &&
        !listeTest.panneau.matches(":popover-open") && listeTest.bouton.textContent === "Karen" &&
        selectTest.classList.contains("liste-native") && ameliorerListe(selectTest) === null);
    zoneListe.remove();
}

// Test 37 : les tenues (version 23).
const salutTest = FLOWS_DE_BASE.find((f) => f.id === "sun-a");
const salut8 = ajusterTenues(salutTest, 8);
const indexChien = salutTest.etapes.findIndex((e) => e.posture === "chien-tete-en-bas" && (e.respirations || 1) >= 3);
verifier("Holds: 'as planned' keeps the flow, a number changes only the held poses (not the 1-breath moves)",
    ajusterTenues(salutTest, "plan") === salutTest && reglageTenueValide("7") === TENUE_PREVUE && reglageTenueValide("8") === 8 &&
    salut8.etapes[indexChien].respirations === 8 && salut8.etapes[indexChien].respiration.includes("8 breaths") &&
    salut8.etapes.every((e, i) => (salutTest.etapes[i].respirations || 1) >= 3 || e === salutTest.etapes[i]) &&
    salutTest.etapes[indexChien].respirations === 5);
const soir10 = ajusterTenues(FLOWS_DE_BASE.find((f) => f.id === "evening-unwind"), 3);
verifier("Holds: Savasana and the poses in movement keep their length",
    soir10.etapes.filter((e) => e.posture === "savasana").every((e) => e.respirations > 3) &&
    soir10.etapes.filter((e) => trouverPosture(e.posture).dynamique).every((e) => e.respirations !== 3 || e.respiration.startsWith("Repeat")));
const inversions = ["sirsasana", "salamba-sarvangasana", "halasana", "viparita-karani"];
verifier("Holds: in every session, Savasana is the longest rest, and inversions are held at least 10 breaths (except the traditional series)",
    FLOWS_DE_BASE.filter((f) => f.etapes.some((e) => e.posture === "savasana") && !f.traditionnel).every((f) => {
        const savasana = Math.max(...f.etapes.filter((e) => e.posture === "savasana").map((e) => e.respirations || 1));
        return f.etapes.every((e) => e.posture === "savasana" || (e.respirations || 1) <= savasana || trouverPosture(e.posture).dynamique);
    }) &&
    // (sauf la Série 1 d'Ashtanga, qui garde ses comptes traditionnels : Halasana 8 respirations)
    FLOWS_DE_BASE.filter((f) => !f.traditionnel).every((f) => f.etapes.every((e) => !inversions.includes(e.posture) || (e.respirations || 1) >= 10)));
verifier("Holds: deep stretches (usually held 8 breaths or more) are never held less than 5 breaths",
    FLOWS_DE_BASE.every((f) => f.etapes.every((e) => {
        const p = trouverPosture(e.posture);
        return (e.respirations || 1) < 2 || p.tenue < 8 || (e.respirations || 1) >= 5;
    })));

const hanches = FLOWS_DE_BASE.find((f) => f.id === "hip-opening");
const hanchesLongues = allongerPosturesCles(hanches, true);
const indexPigeon = hanches.etapes.findIndex((e) => e.posture === "eka-pada-rajakapotasana");
const indexSavasana = hanches.etapes.findIndex((e) => e.posture === "savasana");
verifier("Key poses: when ticked, deep stretches, hip openers and inversions last 1.5 times longer (not rest poses or Savasana)",
    allongerPosturesCles(hanches, false) === hanches &&
    hanchesLongues.etapes[indexPigeon].respirations === Math.round(hanches.etapes[indexPigeon].respirations * 1.5) &&
    hanchesLongues.etapes[indexPigeon].respiration.endsWith("· key pose") &&
    hanchesLongues.etapes[indexSavasana] === hanches.etapes[indexSavasana] &&
    estPostureCle(trouverPosture("sirsasana")) && estPostureCle(trouverPosture("paschimottanasana")) &&
    !estPostureCle(trouverPosture("balasana")) && !estPostureCle(trouverPosture("virabhadrasana-2")));

// Test 36 : le choix du flow dans Practice (version 23).
const groupesTest = groupesDeFlows(FLOWS_DE_BASE);
verifier("Flow picker: the base flows are in groups, each flow once",
    groupesTest.length === 3 && groupesTest.reduce((total, g) => total + g.flows.length, 0) === FLOWS_DE_BASE.length &&
    groupesTest.map((g) => g.id).join() === "conseilles,yin,tradition");
const groupesAvecPerso = groupesDeFlows([...FLOWS_DE_BASE, { id: "a-moi", titre: "Mine", personnel: true, etapes: [] }]);
verifier("Flows page: the flows you created come first, in their own category",
    groupesAvecPerso[0].id === "perso" && groupesAvecPerso[0].flows.map((f) => f.id).join() === "a-moi" &&
    groupesAvecPerso.slice(1).every((g) => g.id && g.flows.every((f) => !f.personnel)) &&
    !groupesTest.some((g) => g.id === "perso"));
verifier("Flows page: your flows, then the recommended ones, then Yin (V42), then the traditional ones (salutations first)",
    groupesAvecPerso.map((g) => g.id).join() === "perso,conseilles,yin,tradition" &&
    groupesAvecPerso[3].flows.map((f) => f.id).join() === "sun-a,sun-b,sun-hatha,ashtanga-standing,ashtanga-finishing,ashtanga-primary" &&
    FLOWS_TRADITIONNELS.every((id) => FLOWS_DE_BASE.some((f) => f.id === id)));
{
    const aConseiller = flowsConseillables(FLOWS_DE_BASE);
    const ids = (liste) => liste.map((f) => f.id).sort().join();
    const debutantDetente = classerFlowsConseilles(aConseiller, { experience: "debut", temps: 15, buts: ["detente"], style: "hatha" });
    const sansProfil = classerFlowsConseilles(aConseiller, null);
    const rangs = debutantDetente.flows.map(niveauDuFlow);
    verifier("Recommended flows: sorted for the profile, above-level flows last, none lost",
        debutantDetente.personnalise && ids(debutantDetente.flows) === ids(aConseiller) &&
        debutantDetente.pourToi.length === 3 && debutantDetente.pourToi.join() === debutantDetente.flows.slice(0, 3).map((f) => f.id).join() &&
        rangs.lastIndexOf(0) < rangs.findIndex((r) => r > 0) && debutantDetente.flows[0].style === "hatha");
    verifier("Recommended flows: without a profile (or skipped), the usual order and no “For you”",
        sansProfil.flows === aConseiller && !sansProfil.personnalise && sansProfil.pourToi.length === 0 &&
        !classerFlowsConseilles(aConseiller, { passe: true }).personnalise);

    const hatha = FLOWS_DE_BASE.find((f) => f.id === "sun-hatha");
    verifier("Hatha Sun Salutation: slow (guessed as Hatha), for beginners, both sides, no Chaturanga",
        styleFlow({ etapes: hatha.etapes }) === "hatha" && niveauDuFlow(hatha) === 0 && hatha.etapes.length === 23 &&
        hatha.etapes.filter((e) => e.posture === "anjaneyasana").map(coteEtape).join() === "L,R,R,L" &&
        !hatha.etapes.some((e) => e.posture === "chaturanga"));
    const salutA = FLOWS_DE_BASE.find((f) => f.id === "sun-a").etapes;
    const une = ajouterSalutation([], salutA);
    const deux = ajouterSalutation(une, salutA);
    const avecRepos = ajouterSalutation([{ posture: "balasana" }, { posture: "savasana" }], salutA);
    verifier("Create a flow: one tap adds a whole salutation; two in a row don't repeat the starting position",
        une.length === 11 && deux.length === 21 && deux[10].posture === "samasthiti" && deux[11].posture === "urdhva-hastasana" &&
        une[0] !== salutA[0] && salutA.length === 11);
    verifier("Create a flow: a salutation goes before the final Savasana",
        avecRepos.length === 13 && avecRepos[0].posture === "balasana" && avecRepos[12].posture === "savasana" &&
        SALUTATIONS_A_AJOUTER.every((s) => trouverPosture(s.dessin) && FLOWS_DE_BASE.some((f) => f.id === s.flow)));
}
const apercuSalut = apercuPosturesFlow(FLOWS_DE_BASE.find((f) => f.id === "sun-a"), 4);
verifier("Flow picker: the preview shows the first poses (no pose twice in a row) and how many more",
    apercuSalut.ids.length === 4 && apercuSalut.ids[0] === "samasthiti" && apercuSalut.reste > 0 &&
    apercuSalut.ids.every((id, i) => i === 0 || id !== apercuSalut.ids[i - 1]));

// Test 35 : le personnage (version 23) — formes, sens du corps et postures corrigées.
const segmentTest = cheminSegment([10, 50], [30, 50], 4, 2);
verifier("Figure: a limb is a rounded shape, wider where the radius is bigger",
    segmentTest.startsWith("M10 54") && segmentTest.includes("L30 52") && segmentTest.includes("L10 46") && (segmentTest.match(/ A/g) || []).length === 2);
const pointsDebout = completerPoints(trouverPosture("samasthiti").avatar);
verifier("Figure: standing, the chest and the face look to the right",
    sensDuCorps(trouverPosture("samasthiti").avatar) === 1 &&
    JSON.stringify(avantDuCorps(pointsDebout, 1).map(Math.round)) === "[1,0]" && avantDeLaTete(pointsDebout, 1)[0] > 0.9);
const chandelle = trouverPosture("salamba-sarvangasana").avatar;
const charrueSens = trouverPosture("halasana").avatar;
verifier("Figure: in Shoulder Stand and Plough, the face looks up (towards the legs), not into the floor",
    sensDuCorps(chandelle) === -1 && avantDeLaTete(completerPoints(chandelle), -1)[1] < -0.9 &&
    sensDuCorps(charrueSens) === 1 && avantDeLaTete(completerPoints(charrueSens), 1)[1] < -0.9);
verifier("Figure: by default, long hair for the woman and short hair for the man",
    COUPES.femme[0] === "longs" && COUPES.homme[0] === "court" &&
    coupeValide("femme", undefined) === "longs" && coupeValide("homme", null) === "court" &&
    dessinerAvatar(trouverPosture("samasthiti").avatar, "femme", "longs").querySelector(".coupe-longs") !== null);
if (typeof localStorage !== "undefined") {
    const coiffuresAvant = localStorage.getItem(CLE_COIFFURE);
    changerCoupe("homme", "boucle");
    const choisies = lireCoiffures();
    changerCoupe("femme", "n'importe quoi");
    verifier("Figure: each figure keeps its own hairstyle, an unknown one gives the default",
        choisies.homme === "boucle" && choisies.femme === "longs" && lireCoupe("homme") === "boucle" && lireCoupe("femme") === "longs" &&
        dessinerAvatar(trouverPosture("samasthiti").avatar, "homme").dataset.coupe === "boucle");
    if (coiffuresAvant === null) localStorage.removeItem(CLE_COIFFURE); else localStorage.setItem(CLE_COIFFURE, coiffuresAvant);
}
verifier("Figure: 5 hairstyles for the woman, 4 for the man; an unknown one gives the default",
    COUPES.femme.length === 5 && COUPES.homme.length === 4 &&
    coupeValide("femme", "tresse") === "tresse" && coupeValide("homme", "tresse") === COUPES.homme[0] &&
    COUPES.femme.every((coupe) => dessinerAvatar(trouverPosture("samasthiti").avatar, "femme", coupe).querySelector(".coupe-" + coupe)) &&
    COUPES.homme.every((coupe) => dessinerAvatar(trouverPosture("samasthiti").avatarFace, "homme", coupe).querySelector(".coupe-" + coupe)));
const longueurOs = (points, a, b) => Math.hypot(points[a][0] - points[b][0], points[a][1] - points[b][1]);
const debout = trouverPosture("urdhva-hastasana").avatar;
const plie = trouverPosture("uttanasana").avatar;
const milieuTransition = melangerPostures(debout, plie, 0.5);
const departTransition = completerPoints(debout);
verifier("Transitions: the bones turn instead of shrinking (the thigh and the upper arm keep their length halfway)",
    Math.abs(longueurOs(milieuTransition, "hanche", "genou") - longueurOs(departTransition, "hanche", "genou")) < 1 &&
    Math.abs(longueurOs(milieuTransition, "epaule", "coude") - longueurOs(departTransition, "epaule", "coude")) < 1.5);
verifier("Transitions: the start and the end are exactly the two poses, and the body never goes under the floor",
    JSON.stringify(melangerPostures(debout, plie, 0).main) === JSON.stringify(departTransition.main) &&
    JSON.stringify(melangerPostures(debout, plie, 1).main) === JSON.stringify(completerPoints(plie).main) &&
    [0.2, 0.4, 0.6, 0.8].every((t) => pointLePlusBas(melangerPostures(trouverPosture("chien-tete-en-bas").avatar, trouverPosture("balasana").avatar, t)) <= 95));
verifier("Transitions: a small move takes 0.7 s, a big one up to 1.4 s",
    dureeTransition(debout, debout) === 700 && dureeTransition(debout, plie) > 900 && dureeTransition(debout, trouverPosture("balasana").avatar) <= 1400);
verifier("Figure: during the animation (copied points), a side view stays a side view",
    estDeFace(melangerPostures(trouverPosture("samasthiti").avatar, trouverPosture("urdhva-hastasana").avatar, 0.5)) === false &&
    estDeFace(completerPoints(trouverPosture("virabhadrasana-2").avatarFace)) === true);
verifier("Figure: the side (miroir) is kept when the figure moves to another pose or to the left side",
    melangerPostures(trouverPosture("samasthiti").avatar, chandelle, 0.8).miroir === true &&
    melangerPostures(chandelle, trouverPosture("samasthiti").avatar, 0.8).miroir === undefined &&
    avatarPourCote(chandelle, "L").miroir === true);
const corbeau = completerPoints(trouverPosture("bakasana").avatar);
function distanceAuSegment(p, a, b) {
    const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / ((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2)));
    return Math.hypot(p[0] - a[0] - t * (b[0] - a[0]), p[1] - a[1] - t * (b[1] - a[1]));
}
verifier("Figure: in Crow, hands on the floor, knees on the upper arms, feet lifted, hips higher than the head",
    corbeau.main[1] >= 92 && distanceAuSegment(corbeau.genou, corbeau.epaule, corbeau.coude) < 4 &&
    corbeau.pied[1] < 85 && corbeau.hanche[1] < corbeau.tete[1]);
const debouts = ["padangusthasana", "ardha-baddha-padmottanasana", "uttanasana", "samasthiti"];
verifier("Figure: standing poses keep at least one foot on the floor",
    debouts.every((id) => {
        const p = completerPoints(trouverPosture(id).avatar);
        return Math.max(p.cheville[1], p.cheville2[1], p.pied[1], p.pied2[1]) >= 91;
    }));
if (typeof document !== "undefined") {
    const avant = lirePantin();
    const cadreTest = document.createElement("div");
    cadreTest.append(dessinerAvatar(trouverPosture("samasthiti").avatar, "femme"));
    document.body.append(cadreTest);
    changerPantin("homme");
    const redessine = cadreTest.querySelector("svg.avatar");
    verifier("Figure: changing the figure redraws the ones already on the page",
        redessine.dataset.genre === "homme" && redessine.querySelector(".corps-homme") !== null);
    changerPantin(avant);
    cadreTest.remove();
}

// ----- Version 28 : la revue de la bibliothèque et les nouvelles postures -----
{
    const nouvelles = ["cactus-mountain", "baddha-parsvakonasana", "star-to-goddess", "parivrtta-anjaneyasana", "open-hip-dog",
        "simhasana", "kapotasana", "parsva-sukhasana", "mrigasana", "dead-bug", "supta-gomukhasana", "vrischikasana"];
    verifier("Library: the new poses are there, and each one can be practised on its own",
        POSTURES.length >= 229 && nouvelles.every((id) => trouverPosture(id) && flowPourPosture(trouverPosture(id)).etapes[0].posture === id));
    // Le point le plus bas d'un corps qui porte son poids doit être près du sol (y = 95).
    const auSol = ["virabhadrasana-2", "utthita-parsvakonasana", "parivrtta-parsvakonasana", "parsvottanasana", "padahastasana", "prasarita-padottanasana"];
    verifier("Figure: in standing poses, both feet are on the floor (none is floating)",
        auSol.every((id) => {
            const p = completerPoints(trouverPosture(id).avatar);
            return Math.max(p.cheville[1], p.pied[1]) >= 91 && Math.max(p.cheville2[1], p.pied2[1]) >= 91;
        }));
    verifier("Figure: in Half Moon and Triangle, the lower hand reaches the floor or the foot",
        ["ardha-chandrasana", "parivrtta-ardha-chandrasana", "ardha-chandra-chapasana", "utthita-trikonasana", "parivrtta-trikonasana"]
            .every((id) => trouverPosture(id).avatar.main[1] >= 90));
    verifier("Figure: nothing goes under the floor in any drawing",
        POSTURES.every((p) => [p.avatar, p.avatarB, p.avatarFace].every((a) => !a || pointLePlusBas(completerPoints(a)) <= 94)));
}

// ----- Version 29 : les postures à risque -----
{
    const aRisque = POSTURES.filter(estARisque);
    verifier("High risk: every listed pose exists, is advanced and has known reasons",
        Object.keys(POSTURES_A_RISQUE).every((id) => trouverPosture(id) && trouverPosture(id).niveau === "Advanced" &&
            POSTURES_A_RISQUE[id].length > 0 && POSTURES_A_RISQUE[id].every((raison) => RAISONS_RISQUE[raison])));
    verifier("High risk: headstand and foot behind the head are marked, Mountain and Crow are not",
        ["sirsasana", "eka-pada-sirsasana", "ganda-bherundasana"].every((id) => estARisque(trouverPosture(id))) &&
        !estARisque(trouverPosture("samasthiti")) && !estARisque(trouverPosture("bakasana")) && raisonsRisque(undefined).length === 0);
    verifier("High risk: never the pose of the day (a whole year, advanced level)",
        Array.from({ length: 366 }, (_, i) => postureDuJour(POSTURES, new Date(2027, 0, 1 + i, 9), "Advanced")).every((p) => !estARisque(p)));
    verifier("High risk: never chosen by the automatic generator",
        Array.from({ length: 40 }, () => genererEtapes("Inversion", 12, "Advanced")).flat().every((e) => !estARisque(trouverPosture(e.posture))));
    verifier("High risk: practised alone, the pose is not held longer than usual",
        aRisque.every((p) => flowPourPosture(p).etapes.every((e) => e.respirations === p.tenue)));
    verifier("High risk: the flow advice warns about it, by name",
        conseilsPourFlow([etapeTenue(trouverPosture("vrischikasana"), 5)], "Advanced").some((c) => c.texte.includes("High-risk pose in your flow: Scorpion Pose")));
    verifier("High risk: the details window explains why (and says nothing for other poses)",
        creerNoteRisque(trouverPosture("sirsasana")).querySelectorAll("li").length === 2 && creerNoteRisque(trouverPosture("balasana")) === null);
}

// ----- Version 31 : les postures expertes -----
{
    const expertes = POSTURES.filter(estExperte);
    verifier("Expert: every listed pose exists, is advanced and has a known category",
        Object.keys(POSTURES_EXPERTES).every((id) => trouverPosture(id) && trouverPosture(id).niveau === "Advanced" &&
            CATEGORIES_EXPERTES[POSTURES_EXPERTES[id]]));
    verifier("Expert: the six categories asked for all have poses",
        Object.keys(CATEGORIES_EXPERTES).every((cle) => Object.values(POSTURES_EXPERTES).includes(cle)) && expertes.length >= 30);
    verifier("Expert: Splits, Lotus, Handstand and Foot Behind the Head are expert; Crow and Wheel are not",
        ["hanumanasana", "padmasana", "adho-mukha-vrksasana", "eka-pada-sirsasana", "kapotasana", "astavakrasana"].every((id) => estExperte(trouverPosture(id))) &&
        !estExperte(trouverPosture("bakasana")) && !estExperte(trouverPosture("urdhva-dhanurasana")) && !estExperte(undefined) &&
        categorieExperte(trouverPosture("hanumanasana")) === "Full split" && categorieExperte(trouverPosture("balasana")) === null);
    verifier("Expert: each one has an easier variation next to it, never expert nor high risk",
        expertes.every((p) => variantesPlusFacilesSures(p).length > 0 &&
            variantesPlusFacilesSures(p).every((v) => !jamaisProposee(v) && NIVEAUX.indexOf(v.niveau) <= NIVEAUX.indexOf(p.niveau))));
    verifier("Expert: the closest easier variation comes first (Splits → Half Splits)",
        variantesPlusFacilesSures(trouverPosture("hanumanasana"))[0].id === "ardha-hanumanasana" &&
        variantesPlusFacilesSures(trouverPosture("padmasana"))[0].id === "ardha-padmasana");
    verifier("Expert: the two new poses have their texts, a family and a drawing",
        ["dwi-pada-sirsasana", "mukta-hasta-sirsasana"].every((id) => {
            const p = trouverPosture(id);
            return p && p.conseils.length >= 3 && p.precautions.length >= 2 && p.avatar && variantesDePosture(id) && estARisque(p);
        }));
    verifier("Expert: never the pose of the day (a whole year, advanced level)",
        Array.from({ length: 366 }, (_, i) => postureDuJour(POSTURES, new Date(2027, 0, 1 + i, 9), "Advanced")).every((p) => !estExperte(p)));
    verifier("Expert: never chosen by the automatic generator",
        ["Any", "Hip Opening", "Backbend", "Balance", "Inversion"].every((focus) =>
            Array.from({ length: 30 }, () => genererEtapes(focus, 12, "Advanced")).flat().every((e) => !estExperte(trouverPosture(e.posture)))));
    verifier("Expert: the flows with an expert pose are the Ashtanga ones (Lotus)",
        FLOWS_DE_BASE.filter(flowAvecExperte).map((f) => f.id).sort().join() === "ashtanga-finishing,ashtanga-primary");
    const profilsAvances = ["matin", "soir"].flatMap((moment) => [10, 30, 60, 90].map((temps) =>
        ({ experience: "plus-2-ans", frequence: 7, temps, moment, style: "vinyasa", buts: ["force", "souplesse"] })));
    verifier("Expert: the suggested session never contains an expert pose, even for advanced people",
        profilsAvances.every((profil) => [6, 12, 19].every((heure) =>
            seanceConseillee(FLOWS_DE_BASE, profil, new Date(2027, 2, 3, heure)).blocs.every((bloc) => !flowAvecExperte(bloc.flow)))));
    verifier("Expert: the 2-week plan and the programmes never contain an expert pose",
        profilsAvances.every((profil) => planDeDepart(FLOWS_DE_BASE, profil).jours.every((jour) =>
            jour.blocs.every((bloc) => !flowAvecExperte(FLOWS_DE_BASE.find((f) => f.id === bloc.flow))))) &&
        PROGRAMMES.every((programme) => programme.jours.every((jour) =>
            blocsDuJour(jour).every((bloc) => !flowAvecExperte(FLOWS_DE_BASE.find((f) => f.id === bloc.flow))))));
    verifier("Expert: practised alone, the pose is not held longer than usual",
        expertes.every((p) => flowPourPosture(p).etapes.every((e) => e.respirations === p.tenue)));
    verifier("Expert: the search puts expert poses after the others for a need",
        estExperte(rechercherPostures(POSTURES, "hips").at(-1)) || jamaisProposee(rechercherPostures(POSTURES, "hips").at(-1)));
    verifier("Expert: the flow advice gives the warning and an easier variation",
        conseilsPourFlow([etapeTenue(trouverPosture("hanumanasana"), 5)], "Advanced").some((c) =>
            c.texte.includes("Expert pose: Splits.") && c.texte.includes(AVERTISSEMENT_EXPERT) && c.texte.includes("Easier: Half Splits")));
    const note = creerNoteExperte(trouverPosture("hanumanasana"), () => {});
    verifier("Expert: the details window shows the exact warning and buttons for easier variations",
        AVERTISSEMENT_EXPERT === "Practice with a qualified teacher. Warm up first and never force." &&
        note.textContent.includes(AVERTISSEMENT_EXPERT) && note.querySelector(".bouton-facile").textContent === "Half Splits" &&
        creerNoteExperte(trouverPosture("balasana"), () => {}) === null);
    verifier("Expert: the badge, and both badges for an expert pose that is also high risk",
        creerBadgeExpert().textContent === "⚠️ Expert" && badgesPrudence(trouverPosture("adho-mukha-vrksasana")).length === 2 &&
        badgesPrudence(trouverPosture("hanumanasana")).length === 1 && badgesPrudence(trouverPosture("balasana")).length === 0 &&
        textePrudence(trouverPosture("hanumanasana")) === " · ⚠️ Expert");
}

// ----- Version 33 : la correction personnalisée (historique-alignement.js) -----
{
    const guerrier = trouverPosture("virabhadrasana-2");
    // Une vérification : genou avant trop tendu (130°, zone 80-120), le reste dans la zone.
    const echantillon = (genou, note = 70) => ({
        regles: [{ mesure: "genouLePlusPlie", angle: genou }, { mesure: "genouLePlusTendu", angle: 170 },
            { mesure: "brasHorizontaux", angle: 5 }, { mesure: "tibiaAvant", angle: 8 }, { mesure: "buste", angle: 4 }],
        note,
    });
    const trace = (jour, genou, note) => resumerVerification(guerrier, Array.from({ length: 8 }, () => echantillon(genou, note)),
        new Date(2027, 0, jour, 9), "id-" + jour);
    const t1 = trace(1, 130, 60);
    verifier("My alignment: a check becomes a few numbers (typical angle, time in range, direction, score)",
        t1.posture === "virabhadrasana-2" && t1.note === 60 && t1.echantillons === 8 &&
        t1.regles.find((r) => r.mesure === "genouLePlusPlie").mediane === 130 &&
        t1.regles.find((r) => r.mesure === "genouLePlusPlie").partOk === 0 &&
        t1.regles.find((r) => r.mesure === "genouLePlusPlie").sens === "haut" &&
        t1.regles.find((r) => r.mesure === "buste").sens === null && t1.regles.find((r) => r.mesure === "buste").partOk === 100);
    verifier("My alignment: too few measurements (under 3 seconds) leave no trace",
        resumerVerification(guerrier, [echantillon(130)], Date.now()) === null &&
        resumerVerification(trouverPosture("balasana"), Array.from({ length: 8 }, () => echantillon(130)), Date.now()) === null);
    const historique = ajouterAuHistorique([], [trace(1, 130, 60), trace(2, 128, 64), trace(3, 100, 80), trace(4, 132, 62), trace(5, 131, 66)]);
    const tendances = tendancesPosture(historique, guerrier);
    verifier("My alignment: the usual point is found (3 of the last 5 checks or more)",
        tendances.seances === 5 && tendances.defaut && tendances.defaut.mesure === "genouLePlusPlie" &&
        tendances.defaut.sens === "haut" && tendances.defaut.fois === 4 && tendances.defaut.sur === 5 &&
        tendances.defaut.message === "Bend your front knee more");
    verifier("My alignment: scores, best score and progress",
        tendances.notes.join() === "60,64,80,62,66" && tendances.derniereNote === 66 && tendances.meilleureNote === 80 &&
        tendances.progression === Math.round((80 + 62 + 66) / 3 - (60 + 64) / 2));
    verifier("My alignment: no usual point with too few checks, or when it's fixed",
        tendancesPosture(ajouterAuHistorique([], [trace(1, 130), trace(2, 130)]), guerrier).defaut === null &&
        tendancesPosture(ajouterAuHistorique([], [trace(1, 100), trace(2, 130), trace(3, 100), trace(4, 100)]), guerrier).defaut === null);
    const beaucoup = ajouterAuHistorique([], Array.from({ length: 30 }, (_, i) => trace(i + 1, 100, 80)));
    verifier("My alignment: at most 20 checks per pose are kept (the latest), without duplicates",
        beaucoup.length === 20 && beaucoup[0].id === "id-11" &&
        ajouterAuHistorique(historique, [trace(5, 131, 66)]).length === 5);
    verifier("My alignment: anything that isn't clean numbers is thrown away",
        ajouterAuHistorique([], [{ id: "x", posture: "unknown", date: "2027-01-01", note: 50, regles: [] },
            { ...trace(6, 100, 80), note: 500 }, { ...trace(7, 100, 80), regles: [{ mesure: "genouLePlusPlie", mediane: "<script>", partOk: 300, sens: "loin" }] }])
            .map((e) => JSON.stringify(e.regles)).join() === JSON.stringify([{ mesure: "genouLePlusPlie", mediane: null, partOk: 0, sens: null }]));
    verifier("My alignment: all the poses, the latest first",
        toutesLesTendances([...historique, { ...trace(9, 170, 90), id: "c", posture: "utkatasana",
            regles: [{ mesure: "genou", mediane: 120, partOk: 90, sens: null }] }].map(validerEntreeAlignement)).map((t) => t.posture).join() === "utkatasana,virabhadrasana-2");

    // Ce qui part vers l'IA : seulement des nombres et des mots connus.
    const pourIA = tendancesPourIA(tendances, "Beginner");
    verifier("My alignment → AI: the trends sent are numbers and known words only",
        JSON.stringify(pourIA) === JSON.stringify({ niveau: "Beginner", seances: 5, notes: [60, 64, 80, 62, 66],
            defaut: { mesure: "genouLePlusPlie", sens: "above", fois: 4, sur: 5 } }) &&
        JSON.stringify(validerTendancesIA(pourIA, guerrier)) === JSON.stringify({ niveau: "Beginner", seances: 5, notes: [60, 64, 80, 62, 66],
            defaut: { mesure: "genouLePlusPlie", sens: "above", fois: 4, sur: 5 } }));
    verifier("My alignment → AI: anything strange in the trends is dropped (the check still works)",
        validerTendancesIA({ niveau: "Guru", seances: -4, notes: [50, "x", 900], defaut: { mesure: "nez", sens: "above", fois: 2, sur: 3 } }, guerrier)
            .notes.join() === "50" &&
        validerTendancesIA({ niveau: "Guru", seances: "a", notes: "x", defaut: { mesure: "nez" } }, guerrier) === null &&
        validerTendancesIA(null, guerrier) === null &&
        validerResumeIA({ posture: "virabhadrasana-2", resume: { nombre: 8, angles: { genouGauche: { mediane: 100, min: 90, max: 110 } }, regles: [] },
            tendances: pourIA }, [guerrier]).tendances.defaut.fois === 4);
    const messageIA = messageAlignementIA(guerrier, { nombre: 8, angles: {}, regles: [] }, validerTendancesIA(pourIA, guerrier));
    verifier("My alignment → AI: the message tells Claude the level, the scores and the usual point",
        messageIA.includes("Practice level: Beginner") && messageIA.includes("60, 64, 80, 62, 66") &&
        messageIA.includes("front knee (the more bent one) was above its target range (80° to 120°) in 4 of their last 5 checks") &&
        !messageAlignementIA(guerrier, { nombre: 8, angles: {}, regles: [] }).includes("About this person") &&
        consigneAlignementIA().includes("usual issue"));

    // La correction en direct : la marge du niveau et le défaut habituel.
    const debutant = reglagesSelonNiveau("Beginner"), avance = reglagesSelonNiveau("Advanced");
    verifier("Live tips: more room and fewer spoken tips for beginners, exact ranges for advanced people",
        debutant.marge > avance.marge && avance.marge === 0 && debutant.intervalle > avance.intervalle &&
        reglagesSelonNiveau(null).marge === 0 && reglagesSelonNiveau(null).intervalle === 6);
    const deboutPoints = pointsDepuisAvatar(completerPoints(trouverPosture("samasthiti").avatar));
    const montagne = { ...trouverPosture("samasthiti"), alignement: [{ mesure: "genou", min: 179, max: 180,
        siTropPetit: "Straighten your legs a little more", siTropGrand: "Straighten your legs a little more" }] };
    const angleGenou = verifierPosture(deboutPoints, montagne)[0].angle;
    const regleSerree = { ...montagne, alignement: [{ ...montagne.alignement[0], min: angleGenou + 10, max: 180 }] };
    verifier("Live tips: the level's margin turns a small error into 'almost' or 'ok' (the score stays the same)",
        verifierPosture(deboutPoints, regleSerree)[0].statut === "a-corriger" &&
        verifierPosture(deboutPoints, regleSerree, 1, 1, { marge: 6 })[0].statut === "presque" &&
        verifierPosture(deboutPoints, regleSerree, 1, 1, { marge: 10 })[0].statut === "ok" &&
        noteAlignement(verifierPosture(deboutPoints, regleSerree, 1, 1, { marge: 10 })) === noteAlignement(verifierPosture(deboutPoints, regleSerree)));
    const avecDefaut = verifierPosture(deboutPoints, regleSerree, 1, 1, { defaut: { mesure: "genou" } });
    verifier("Live tips: the usual point is flagged", avecDefaut[0].habituel === true &&
        verifierPosture(deboutPoints, regleSerree)[0].habituel === false);
    const deuxErreurs = [
        { regle: { mesure: "buste", min: 0, max: 8 }, angle: 40, statut: "a-corriger", message: "Stand tall", habituel: false },
        { regle: { mesure: "genou", min: 165, max: 180 }, angle: 158, statut: "a-corriger", message: "Straighten your legs", habituel: true },
    ];
    verifier("Coach: the usual point is said first, with “Remember:”",
        correctionPrincipale(deuxErreurs).message === "Remember: straighten your legs" &&
        correctionPrincipale(deuxErreurs.map((r) => ({ ...r, habituel: false }))).message === "Stand tall");
    const coachLent = creerCoach(0);
    coachLent.intervalle = 8;
    coachLent.derniereParole = 0;
    verifier("Coach: the time between two tips follows the level (and survives a new pose)",
        !peutDire(coachLent, "x", 7) && peutDire(coachLent, "x", 8.5) &&
        (reinitialiserCoach(coachLent, 10), coachLent.intervalle === 8));

    // L'enregistreur : une trace par posture tenue.
    const gardees = [];
    const enregistreur = creerEnregistreurAlignement((entree) => gardees.push(entree));
    const resultatsGuerrier = (genou) => guerrier.alignement.map((regle) => ({ regle, angle: regle.mesure === "genouLePlusPlie" ? genou : regle.min, statut: "ok" }));
    for (let i = 0; i < 10; i++) enregistreur.recevoir(guerrier, resultatsGuerrier(130), { note: 70, placement: null }, i * 0.5);
    enregistreur.recevoir(guerrier, resultatsGuerrier(130), { note: null, placement: "Step back" }, 5.5);
    enregistreur.recevoir(guerrier, null, null, 6);
    enregistreur.recevoir(trouverPosture("utkatasana"), [], { note: null, placement: null }, 6.5);
    const apresChangement = gardees.length;
    for (let i = 0; i < 3; i++) enregistreur.recevoir(trouverPosture("balasana"), [], null, 7 + i);
    enregistreur.terminer(10);
    verifier("My alignment: a check is dated today (not 1970)", Date.now() - Date.parse(gardees[0].date) < 60000);
    verifier("My alignment: one trace per pose held, only when well placed, nothing for short holds",
        apresChangement === 1 && gardees.length === 1 && gardees[0].echantillons === 10 && gardees[0].note === 70 &&
        gardees[0].regles.find((r) => r.mesure === "genouLePlusPlie").mediane === 130);
}

// ----- Version 37 : la raison de la séance conseillée -----
verifier("Today: every goal has words that fit after 'For'",
    QUESTIONS_QUIZ[3].reponses.every((r) => r.raison && r.raison[0] === r.raison[0].toLowerCase() && !r.raison.startsWith("relax ")));

// ----- Version 36 : la durée des flows créés -----
{
    const gardes = [CLE_RYTHME, CLE_TENUE, CLE_POSTURES_CLES].map((cle) => [cle, localStorage.getItem(cle)]);
    gardes.forEach(([cle]) => localStorage.removeItem(cle));
    try {
        const perso = (ids) => ({ personnel: true, etapes: ids.map((id) => etapeTenue(trouverPosture(id), trouverPosture(id).tenue)) });
        const tenues = ["utkatasana", "guerrier-1", "virabhadrasana-2", "vrksasana", "malasana", "savasana"];
        const courtes = ["urdhva-hastasana", "ardha-uttanasana", "chaturanga", "chien-tete-en-haut", "marjaryasana", "bitilasana"];
        const mixte = perso([...tenues, ...courtes]);
        const attendu = mixte.etapes.reduce((t, e) => t + e.respirations * (e.respirations >= 3 ? 4 : 2.5), 0) + installationsDe(mixte);
        verifier("Durations: in your own Vinyasa flow, held poses keep a calm 4 s breath with time to get into them, movements stay quick",
            mixte.etapes.every((e) => e.respirations >= 3 ? installationEtape(mixte, e) >= 5 : installationEtape(mixte, e) === 0) &&
            styleFlow(mixte) === "vinyasa" && dureeFlow(mixte) === attendu);
        verifier("Durations: short poses that turn your flow into a Vinyasa don't make it shorter",
            dureeFlow(mixte) > dureeFlow(perso(tenues)));
        const fourni = { ...mixte, style: "vinyasa" };
        verifier("Durations: YogaVela's own flows keep their pace", dureeFlow(fourni) === respirationsFlow(fourni) * 2.5 + installationsDe(fourni));
        const restant = tempsRestantFlow(mixte.etapes, 0, dureeEtapeFlow(mixte, mixte.etapes[0]), (e) => dureeEtapeFlow(mixte, e));
        verifier("Durations: the card and Practice's countdown agree", restant === dureePratique(mixte));
        localStorage.setItem(CLE_TENUE, "10");
        verifier("Durations: the card counts the 'Holds' chosen in Practice",
            dureePratique(mixte) > dureeFlow(mixte) && dureePratique(mixte) === dureeFlow(ajusterTenues(mixte, 10)));
        localStorage.setItem(CLE_RYTHME, "5");
        verifier("Durations: a pace you chose applies to every breath", dureeFlow(mixte) === respirationsFlow(mixte) * 5 + installationsDe(mixte));
        // Version 37 : les deux côtés, et l'installation.
        const arbre = trouverPosture("vrksasana");
        verifier("Creator: a one-sided pose is added for both sides, another pose once",
            etapesAAjouter(arbre).map(coteEtape).join() === "R,L" && etapesAAjouter(trouverPosture("utkatasana")).length === 1 &&
            !conseilsPourFlow([...etapesAAjouter(arbre), etapeTenue(trouverPosture("savasana"), 10)]).some((c) => /both sides/.test(c.texte)));
        verifier("Creator: an older flow with one side gets a tip that completes it",
            conseilsPourFlow([etapeTenue(arbre, 5)]).some((c) => c.suggestion && c.suggestion.autreCote && c.suggestion.position === 1));
        verifier("Getting into a pose: never for quick movements or an Ashtanga series, 5 to 12 s after the cues of a held pose",
            installationEtape(mixte, { respirations: 5 }) === 5 && installationEtape(mixte, { respirations: 1 }) === 0 &&
            FLOWS_DE_BASE.every((f) => f.etapes.every((e) => {
                const temps = installationEtape(f, e);
                if ((f.rythmeConseille && f.style !== "yin") || (e.respirations || 1) < 3) return temps === 0;
                return etapeDecrite(f, e) ? temps >= 5 && temps <= INSTALLATION_MAX : temps === 0;
            })));
    } finally {
        gardes.forEach(([cle, valeur]) => (valeur === null ? localStorage.removeItem(cle) : localStorage.setItem(cle, valeur)));
    }
}

// ----- Version 35 : « Alignment Check-up » (circuit-regles.js) -----
{
    const hasards = (graine) => () => (graine = (graine * 16807) % 2147483647) / 2147483647;
    let toutBon = true, vues = new Set();
    for (const niveau of [null, "Beginner", "Intermediate", "Advanced"]) {
        for (const nombre of REGLAGES_CIRCUIT.NOMBRES) {
            for (let graine = 1; graine <= 60; graine++) {
                const { vue, postures } = composerCircuit({ niveau, nombre, hasard: hasards(graine * 7919) });
                vues.add(vue);
                // Depuis la version 43, des postures avancées ont aussi des règles.
                const permis = ["Beginner", "Intermediate", "Advanced"].slice(0, Math.max(1, ["Beginner", "Intermediate", "Advanced"].indexOf(niveau) + 1));
                toutBon = toutBon && postures.length === nombre && new Set(postures.map(familleCircuit)).size === nombre &&
                    postures.every((p) => !estExperte(p) && !estARisque(p) && p.alignement && vueCameraPour(p) === vue && permis.includes(p.niveau));
            }
        }
    }
    verifier("Check-up: 3 or 4 different poses with rules, at your level, one camera side, never Expert or High risk", toutBon);
    verifier("Check-up: both camera sides are used over time", vues.has("profil") && vues.has("face"));
    const intermediaires = composerCircuit({ niveau: "Intermediate", hasard: hasards(5) }).postures.filter((p) => p.niveau === "Intermediate").length;
    verifier("Check-up: an intermediate person gets intermediate poses", intermediaires >= 2);
    let habituelleToujoursLa = true;
    for (let graine = 1; graine <= 40; graine++) {
        const c = composerCircuit({ niveau: "Beginner", tendances: [{ posture: "utkatasana", defaut: { mesure: "genou" } }, { posture: "ustrasana", defaut: { mesure: "hanche" } }], hasard: hasards(graine * 101) });
        habituelleToujoursLa = habituelleToujoursLa && c.habituelles.join() === "utkatasana" && c.postures.some((p) => p.id === "utkatasana");
    }
    verifier("Check-up: your usual points are included, but not above your level", habituelleToujoursLa);
    verifier("Check-up: the areas to look after are respected",
        posturesPourCircuit("Intermediate", ["knees"]).every((p) => zonesAMenagerPour(p, ["knees"]).length === 0));

    // Le déroulé : préparation, 30 secondes, changement de côté à la moitié, puis la suivante.
    const trio = ["guerrier-1", "phalakasana", "dandasana"].map(trouverPosture);
    const etat = creerEtatCircuit();
    const bien = { vu: true, bienPlace: true }, absent = { vu: false, bienPlace: false };
    const avancerDe = (secondes, vision) => { const tous = []; for (let i = 0; i < secondes * 4; i++) tous.push(...avancerCircuit(etat, trio, 0.25, vision)); return tous; };
    const aide = avancerDe(40, absent);
    verifier("Check-up: the timer never starts while you aren't in view, and help is said once", aide.join() === "aide" && etat.phase === "preparation");
    verifier("Check-up: it starts once you've been well placed for a second", avancerDe(1, bien).join() === "tenue" && etat.cote === "R" && mesureEnCoursCircuit(etat));
    avancerDe(10, bien);
    avancerDe(20, absent);
    verifier("Check-up: the timer waits if you leave the picture", etat.temps === 10);
    const changement = avancerDe(5, bien);
    verifier("Check-up: switch sides halfway, and nothing is measured while you switch",
        changement.join() === "cote" && etat.cote === "L" && !mesureEnCoursCircuit(etat) && avancerDe(5, bien).length === 0 && mesureEnCoursCircuit(etat));
    verifier("Check-up: 30 seconds, then the next pose", avancerDe(10, bien).join() === "fin-posture,preparation" && etat.index === 1 && etat.cote === null);
    verifier("Check-up: at least 8 seconds to get ready", avancerDe(7.75, bien).length === 0 && avancerDe(0.25, bien).join() === "tenue");
    avancerDe(30, bien);
    avancerDe(8, bien);
    verifier("Check-up: the last pose ends the circuit", avancerDe(30, bien).join() === "fin-posture,fini" && etat.phase === "fini");

    // Le récapitulatif.
    const echantillons = (posture, angle, note) => Array.from({ length: 10 }, () => ({ note, regles: posture.alignement.map((r, i) => ({ mesure: r.mesure, angle: i === 0 && angle !== null ? angle : r.min })) }));
    const [g1, planche, baton] = trio;
    const bilan = bilanCircuit(trio, { [g1.id]: echantillons(g1, null, 90), [planche.id]: echantillons(planche, Math.max(0, planche.alignement[0].min - 30), 60) }, { [g1.id]: 80 });
    verifier("Check-up recap: a score per pose, the average, last time, and one point to work on",
        bilan.lignes[0].note === 90 && bilan.lignes[0].avant === 80 && bilan.lignes[0].point === null && bilan.moyenne === 75 &&
        bilan.priorite.posture.id === planche.id && bilan.priorite.point.message !== "" && bilan.meilleure.posture.id === g1.id);
    verifier("Check-up recap: a skipped pose isn't scored", bilan.lignes[2].mesuree === false && bilan.lignes[2].note === null && baton.id === "dandasana");
    verifier("Check-up recap: nothing measured → no score, no crash", bilanCircuit(trio, {}).moyenne === null && bilanCircuit(trio, {}).priorite === null);

    // Le bilan IA (facultatif) : seulement des nombres, 1 à 4 postures différentes.
    const etapeIA = (id) => ({ posture: id, resume: { nombre: 20, angles: { genouGauche: { mediane: 100, min: 90, max: 110 } }, regles: [] } });
    const demande = validerCircuitIA({ circuit: [{ ...etapeIA("utkatasana"), video: "x" }, etapeIA("phalakasana")] }, POSTURES);
    verifier("Check-up AI: several poses accepted, unknown fields ignored",
        demande.ok && demande.etapes.length === 2 && !JSON.stringify(demande.etapes[0].resume).includes("video") && !("video" in demande.etapes[0]));
    verifier("Check-up AI: empty, too many, repeated or unknown poses are refused",
        !validerCircuitIA({ circuit: [] }, POSTURES).ok && !validerCircuitIA({ circuit: Array(5).fill(etapeIA("utkatasana")) }, POSTURES).ok &&
        !validerCircuitIA({ circuit: [etapeIA("utkatasana"), etapeIA("utkatasana")] }, POSTURES).ok && !validerCircuitIA({ circuit: [etapeIA("inconnue")] }, POSTURES).ok);
    const messageIA = messageCircuitIA(demande.etapes);
    verifier("Check-up AI: the message names each pose and asks for one summary",
        messageIA.includes("Pose: " + trouverPosture("utkatasana").nom) && messageIA.includes("Pose 2 of 2") && messageIA.includes("ONE summary"));
    const a = (heure) => "2026-12-19T" + heure + ":00Z", midi = new Date(a("12:00"));
    const compris = (dernierPaiement, dernierBilan, premium = false) => bilanCircuitCompris({ premium, dernierPaiement, dernierBilan }, midi);
    verifier("Check-up AI: included once per paid check-up, always in Premium",
        compris(a("11:00"), null) && compris(a("11:00"), a("10:00")) && !compris(a("11:00"), a("11:05")) && compris(null, null, true));
    verifier("Check-up AI: not included without a recent paid check-up",
        !compris(null, null) && !compris("2026-12-17T11:00:00Z", null) && !compris("not a date", null));
    verifier("Check-up: 5 credits, unlimited in Premium",
        COUTS_CREDITS.circuit === 5 && !peutPayer({ solde: 4 }, "circuit") && peutPayer({ solde: 5 }, "circuit") &&
        noteCoutCamera(true, { solde: 12 }, new Date(), "circuit") === "📷 5 credits per check-up, AI summary included · you have 12.");
}

// ----- Version 27 : le logo et les décorations (decor.js) -----
verifier("Decor: the sky follows the hour",
    [5, 10, 11, 16, 17, 20, 21, 4].map(momentDuJour).join(" ") === "matin matin jour jour soir soir nuit nuit");
{
    const logo = creerLogo();
    verifier("Decor: the logo is a drawing, hidden from screen readers",
        logo.className === "logo" && logo.getAttribute("aria-hidden") === "true" && logo.querySelectorAll("path").length === 6);

    const essai = document.createElement("div");
    essai.innerHTML = '<header class="entete-page"><h1>Essai</h1></header>';
    document.body.append(essai);
    decorerEntetes(22);
    decorerEntetes(22);
    verifier("Decor: each page header gets its lotus only once, and the night sky",
        essai.querySelectorAll(".decor-entete").length === 1 && document.documentElement.dataset.moment === "nuit");
    delete document.documentElement.dataset.moment;

    verifier("Decor: each chakra has its own number of petals",
        [1, 2, 3, 4, 5, 6, 7].map((n) => creerChakra(n).querySelectorAll("path[transform]").length).join() === "4,6,10,12,16,2,24");
    verifier("Decor: each page has its chakra, Today has the crown",
        chakraDeLaPage("/camera.html") === 6 && chakraDeLaPage("/flow.html") === 2 && chakraDeLaPage("/") === 7);

    const ce = (jour) => infoYogaDuJour(new Date(2026, 11, jour, 12)).texte;
    const unMatin = new Date(2026, 11, 17, 0, 5), unSoir = new Date(2026, 11, 17, 23, 55);
    verifier("Yoga facts: the same all day, another one the next day",
        infoYogaDuJour(unMatin) === infoYogaDuJour(unSoir) && ce(17) !== ce(18) && infoYogaDuJour(unSoir, 1).texte === ce(18));
    verifier("Yoga facts: every fact is different, short, and has a theme",
        new Set(INFOS_YOGA.map((i) => i.texte)).size === INFOS_YOGA.length &&
        INFOS_YOGA.every((i) => i.theme && i.texte.length <= 150 && (!i.chakra || CHAKRAS[i.chakra - 1])));
    verifier("Yoga facts: no repeat for at least 50 days",
        new Set(Array.from({ length: 50 }, (_, i) => infoYogaDuJour(unMatin, i).texte)).size === 50);
    afficherInfoYoga(essai, unMatin);
    const premiere = essai.querySelector(".texte-info-yoga").textContent;
    essai.querySelector("button").click();
    verifier("Yoga facts: “Another one” shows another fact",
        premiere === ce(17) && essai.querySelector(".texte-info-yoga").textContent === ce(18));

    essai.innerHTML = '<button class="bouton-principal">Play</button><button class="bouton-principal" disabled>Play</button>';
    const [actif, eteint] = essai.children;
    for (const bouton of [actif, eteint]) faireUneOnde({ target: bouton, clientX: 0, clientY: 0 });
    const calme = matchMedia("(prefers-reduced-motion: reduce)").matches;
    verifier("Decor: pressing a button makes a ripple, without changing its text; never on a disabled one",
        actif.querySelectorAll(".onde").length === (calme ? 0 : 1) && actif.textContent === "Play" && !eteint.querySelector(".onde"));
    essai.remove();
}

// --- Version 38 : erreurs, page publique, dessins à la demande ---
const noteErreurTest = preparerNoteErreur({
    message: 'Oops "my secret flow" for kevin@example.com at https://site.app/seance.html?flow=abc id 123456789',
    fichier: "https://site.app/seance.js?v=2", ligne: 12, chemin: "/seance.html", version: "2026-12-21-abc",
    agent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Version/18.0 Mobile/15E148 Safari/604.1",
});
verifier("Error notes keep nothing personal: no email, no quoted text, no address details, no long numbers",
    !/kevin|example|secret|flow=|12345/.test(noteErreurTest.message));
verifier("Error notes say where it broke",
    noteErreurTest.source === "seance.js:12" && noteErreurTest.page === "seance.html" && noteErreurTest.appareil === "iOS Safari");
verifier("Network problems, refused cameras and browser extensions aren't reported",
    preparerNoteErreur({ message: "Failed to fetch" }) === null && preparerNoteErreur({ message: "Script error." }) === null &&
    preparerNoteErreur({ message: "NotAllowedError: no" }) === null && preparerNoteErreur({ message: "x", fichier: "chrome-extension://a/b.js" }) === null);
verifier("An unexpected error never shows its technical text",
    !/undefined/.test(traduireErreur(new TypeError("Cannot read properties of undefined"))) &&
    traduireErreur(erreurClaire("Be back soon.")) === "Be back soon.");
verifier("The public page sends people who know YogaVela to Today, and only them",
    connaitDejaYogaVela(["iaYoga.quiz"]) && connaitDejaYogaVela(["sb-abc-auth-token"]) && !connaitDejaYogaVela([]) &&
    !connaitDejaYogaVela(["iaYoga.sons"]));
verifier("The site address shows Poses inside the app, the public page to a new visitor, Today to someone known", (() => {
    const base = { chemin: "/", recherche: "", ancre: "", referent: "", origine: "https://yogavela.app", cles: [] };
    return destinationAdresseSite(base) === "presentation.html"
        && destinationAdresseSite({ ...base, cles: ["iaYoga.quiz"] }) === "accueil.html"
        && destinationAdresseSite({ ...base, recherche: "?pour=alignement" }) === null
        && destinationAdresseSite({ ...base, ancre: "#access_token=x" }) === null
        && destinationAdresseSite({ ...base, referent: "https://yogavela.app/camera.html" }) === null
        && destinationAdresseSite({ ...base, referent: "https://www.google.com/" }) === "presentation.html"
        && destinationAdresseSite({ ...base, chemin: "/index.html" }) === null;
})());
verifier("The phone guide shows a drawing and its tips",
    creerGuideCamera().querySelectorAll("li").length === CONSEILS_CAMERA.length && creerDessinGuide().querySelector("svg .corps") !== null);
verifier("A pose drawn later starts empty and knows what to draw",
    dessinerPlusTard(trouverPosture("balasana")).avatarADessiner === trouverPosture("balasana").avatar);

async function testsVersion38() {
    const lire = async (nom) => (await fetch(nom)).text();
    const [aide, publique, bienvenue, sql] = await Promise.all(["help.html", "presentation.html", "bienvenue.js", "supabase/migrations/013_erreurs.sql"].map(lire));
    verifier("Welcome, public page and help announce the real number of free credits",
        bienvenue.includes("CREDITS_OFFERTS = " + CREDITS_BIENVENUE + ";") && publique.includes(CREDITS_BIENVENUE + " credits") && aide.includes(CREDITS_BIENVENUE + " credits"));
    verifier("The help page gives the real prices in credits",
        aide.includes("costs " + COUTS_CREDITS.camera + " credits, an Alignment Check-up " + COUTS_CREDITS.circuit) &&
        aide.includes("AI feedback " + COUTS_CREDITS["bilan-ia"] + " and an AI flow " + COUTS_CREDITS["flow-ia"]));
    verifier("The error table can't be read or written directly by the app",
        /enable row level security/.test(sql) && /revoke all on public\.erreurs_appli from public, anon, authenticated/.test(sql) && !/create policy/.test(sql));
    const pages = ["accueil", "index", "flow", "seance", "camera", "circuit", "dashboard", "bienvenue", "presentation", "help", "privacy", "terms", "mentions-legales", "404"];
    const textes = await Promise.all(pages.map((nom) => lire(nom + ".html")));
    verifier("Every page watches for errors, before its other scripts",
        textes.every((texte) => { const corps = texte.slice(texte.indexOf("<body")); return corps.indexOf("<script") === corps.indexOf('<script src="erreurs.js">'); }));
}

// Version 42 : les pages de texte ont leur version française complète (<template id="texte-fr">).
async function testsVersion42() {
    const lire = async (nom) => (await fetch(nom)).text();
    const pages = ["help", "privacy", "terms", "mentions-legales"];
    const textes = await Promise.all(pages.map((nom) => lire(nom + ".html")));
    const lecteur = new DOMParser();
    const resultats = textes.map((texte) => {
        const page = lecteur.parseFromString(texte, "text/html");
        const modele = page.getElementById("texte-fr");
        if (!modele) return false;
        const fr = modele.content;
        const ids = (racine) => [...racine.querySelectorAll("[id]")].map((e) => e.id).sort().join(",");
        const enIds = ids(page.querySelector("main"));
        return fr.querySelector("h1") && ids(fr) === enIds &&
            (page.querySelector("main").textContent.match(/\[À COMPLÉTER/g) || []).length === (fr.textContent.match(/\[À COMPLÉTER/g) || []).length;
    });
    verifier("V42 French: help, privacy, terms and legal notice have a full French version (same ids, same [À COMPLÉTER])",
        resultats.every(Boolean));
    verifier("V42 French help: the same prices in credits as the English page",
        textes[0].includes("coûte " + COUTS_CREDITS.camera + " crédits, un bilan d'alignement " + COUTS_CREDITS.circuit) &&
        textes[0].includes("un bilan IA " + COUTS_CREDITS["bilan-ia"] + " et un flow IA " + COUTS_CREDITS["flow-ia"]) &&
        textes[0].includes(CREDITS_BIENVENUE + " crédits"));
    verifier("V42 French: the sentences with a number or a name are translated (check-up, trial, usual point, high risk)",
        traduireFr("Pose 2 of 4") === "Posture 2 sur 4" &&
        traduireFr("Average alignment: 78%") === "Alignement moyen : 78 %" &&
        traduireFr("You're Premium until 30 December: the camera coach and the AI are unlimited.") === "Tu es Premium jusqu'au 30 décembre : le coach caméra et l'IA sont illimités." &&
        traduireFr("🎯 Your usual point in Warrior II: straighten your legs a little more (3 of your last 5 checks).") ===
            "🎯 Ton point habituel dans Guerrier II : tends un peu plus les jambes (3 de tes 5 dernières vérifications)." &&
        traduireFr("⚠️ High risk: Losing your balance here can mean a hard fall. Skip it unless a teacher has taught it to you.") ===
            "⚠️ Risque élevé : Perdre l'équilibre ici peut entraîner une chute brutale. Passe-la si un professeur ne te l'a pas apprise." &&
        traduireFr("Usually held for 5 breaths on each side.") === "Tenue en général 5 respirations de chaque côté." &&
        traduireFr("Warrior II · Left side") === "Guerrier II · Côté gauche");
    verifier("V42 Privacy: Apple Health / Health Connect is explained in both languages",
        textes[1].includes("If you turn on Apple Health or Health Connect") && textes[1].includes("Si tu allumes Apple Santé ou Health Connect"));
}

async function testsAsynchrones() {
    await testsVersion38();
    await testsVersion42();
    const faux = creerFauxClient("utilisateur-1");
    definirClientPourTests(faux, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });

    const etapes = [etapeTenue(trouverPosture("cat-cow"), 5)];
    const nouveau = await ajouterFlow("Morning test", etapes);
    verifier("Online: a new flow is saved in the 'flows' table", faux.tables.flows.length === 1 &&
        faux.tables.flows[0].titre === "Morning test" && nouveau.personnel === true);
    const mesFlows = await lireMesFlows();
    verifier("Online: your flows come back with their steps", mesFlows.length === 1 && mesFlows[0].etapes[0].posture === "cat-cow");
    verifier("Online: the list of all flows has the base flows and yours",
        (await tousLesFlows()).length === FLOWS_DE_BASE.length + 1);

    // Une ligne d'un autre utilisateur : on ne doit pas la voir (comme avec RLS).
    faux.tables.flows.push({ id: "autre", user_id: "utilisateur-2", titre: "Not mine", etapes: [], created_at: "2026-01-01" });
    verifier("Online: you never see someone else's flows", (await lireMesFlows()).every((f) => f.titre !== "Not mine"));

    // Version 30 : modifier un flow enregistré.
    await modifierFlow(nouveau.id, "Evening test", [...etapes, etapeTenue(trouverPosture("savasana"), 10)]);
    const modifie = (await lireMesFlows())[0];
    verifier("Online: editing a flow changes its name and poses, without making a second one",
        faux.tables.flows.length === 2 && modifie.id === nouveau.id && modifie.titre === "Evening test" && modifie.etapes.length === 2);
    faux.horsLigne = true;
    const refus = await modifierFlow(nouveau.id, "Lost?", etapes).then(() => null, (erreur) => erreur.message);
    faux.horsLigne = false;
    verifier("Offline: editing a saved flow says so, and keeps the old one",
        /offline/i.test(refus || "") && (await lireMesFlows())[0].titre === "Evening test");
    faux.tables.flows.push({ id: "futur", user_id: "utilisateur-1", titre: "From a newer version", created_at: "2027-01-01",
        etapes: [{ posture: "pose-of-the-future", respirations: 5 }, ...etapes] });
    verifier("A flow with an unknown pose keeps its other poses (the page doesn't break), and nothing is lost online",
        (await tousLesFlows()).find((f) => f.id === "futur").etapes.length === 1 &&
        (await lireMesFlows()).find((f) => f.id === "futur").etapes.length === 2);
    await supprimerFlow("futur");

    await supprimerFlow(nouveau.id);
    verifier("Online: deleting a flow removes it", (await lireMesFlows()).length === 0);

    await enregistrerSeance({ flowId: "sun-a", titre: "Sun Salutation A", secondes: 37.5, postures: ["samasthiti"] });
    const seances = await lireSeances();
    verifier("Online: a finished session is saved and read back for the Dashboard",
        seances.length === 1 && seances[0].flowId === "sun-a" && seances[0].secondes === 38 && Boolean(seances[0].date));

    const export_ = await exporterMesDonnees();
    verifier("Export: also what is only on this device (practice profile, programs, feelings, goal)",
        ["practiceProfile", "programs", "feelings", "monthlyGoal"].every((cle) => cle in export_.onThisDevice));
    {
        const idEssai = "compte-a-effacer";
        const cles = ["quiz", "programmes", "humeurs", "objectifMois", "seanceEnCours"].map((nom) => "iaYoga." + nom + "." + idEssai);
        cles.forEach((cle) => ecrireStockage(cle, { essai: true }));
        effacerDonneesLocalesDuCompte({ id: idEssai });
        verifier("Delete my account: the practice profile (health areas) and feelings leave this device too",
            cles.every((cle) => lireStockage(cle, null) === null));
    }
    verifier("Export my data: the file has your account, flows and sessions",
        export_.account.email === "test@example.com" && Array.isArray(export_.flows) && export_.sessions.length === 1);

    verifier("A row of the 'flows' table becomes a flow of the app, and back",
        flowVersLigne(ligneVersFlow({ id: "x", titre: "T", etapes: etapes })).titre === "T");
    verifier("Supabase errors are turned into simple sentences",
        traduireErreur({ message: "Invalid login credentials" }) === "Wrong email or password." &&
        traduireErreur({ message: "Email not confirmed" }).startsWith("Confirm your email"));
    verifier("Signing up checks the form before calling Supabase",
        !(await creerCompte("", "a@b.co", "12345678")).ok && !(await creerCompte("Kevin", "not-an-email", "12345678")).ok &&
        !(await creerCompte("Kevin", "a@b.co", "short")).ok);

    // --- Hors-ligne (version 12) ---
    faux.horsLigne = true;
    const resultatHorsLigne = await enregistrerSeance({ flowId: "sun-b", titre: "Sun Salutation B", secondes: 60, postures: [] });
    const flowHorsLigne = await ajouterFlow("Offline flow", etapes);
    verifier("Offline: a finished session and a new flow wait in the queue",
        resultatHorsLigne.enAttente === true && flowHorsLigne.enAttente === true &&
        lireFileAttente({ id: "utilisateur-1" }).length === 2);
    const seancesHorsLigne = await lireSeances();
    verifier("Offline: the Dashboard shows the saved copy plus what is waiting",
        seancesHorsLigne.length === 2 && seancesHorsLigne.some((s) => s.titre === "Sun Salutation B" && s.enAttente));
    verifier("Offline: your flows show the saved copy plus the new one",
        (await lireMesFlows()).some((f) => f.titre === "Offline flow" && f.enAttente));
    verifier("Offline: syncing without network keeps everything in the queue",
        (await synchroniserFileAttente()).restants === 2);

    faux.horsLigne = false;
    const synchro = await synchroniserFileAttente();
    verifier("Back online: the queue is sent to Supabase and emptied",
        synchro.envoyes === 2 && synchro.restants === 0 && faux.tables.seances.length === 2 &&
        faux.tables.flows.filter((f) => f.user_id === "utilisateur-1").length === 1);
    // Le même envoi refait (par exemple après une coupure au mauvais moment) : pas de doublon.
    mettreEnAttente({ id: "utilisateur-1" }, { type: "seance", id: resultatHorsLigne.id || faux.tables.seances[1].id,
        donnees: { ...ligneVersSeance(faux.tables.seances[1]) } });
    await synchroniserFileAttente();
    verifier("Back online: sending the same session twice doesn't create a duplicate", faux.tables.seances.length === 2);

    // On efface ce que les tests ont écrit dans ce navigateur.
    for (const cle of ["iaYoga.fileAttente.utilisateur-1", "iaYoga.copie.flows.utilisateur-1", "iaYoga.copie.seances.utilisateur-1"]) {
        localStorage.removeItem(cle);
    }

    // --- Delete my account (version 13) ---
    // On garde de côté le compte réellement connecté dans ce navigateur, pour le remettre après.
    const compteAvant = localStorage.getItem("iaYoga.compte");
    localStorage.setItem("iaYoga.copie.flows.utilisateur-1", "[]");
    localStorage.setItem("iaYoga.fileAttente.utilisateur-1", "[]");
    faux.reponseFonction = { data: null, error: { message: "Edge Function returned a non-2xx status code",
        context: { status: 404, json: async () => ({}) } } };
    const sansFonction = await supprimerMonCompte();
    verifier("Delete my account: a clear message if the server function isn't set up yet",
        !sansFonction.ok && sansFonction.erreur.includes("isn't set up yet"));
    faux.reponseFonction = { data: null, error: { message: "non-2xx", context: { status: 401, json: async () => ({ erreur: "Your session has expired: log in again." }) } } };
    verifier("Delete my account: the server's own message is shown",
        (await supprimerMonCompte()).erreur === "Your session has expired: log in again.");
    faux.reponseFonction = { data: { ok: true }, error: null };
    const supprime = await supprimerMonCompte();
    verifier("Delete my account: calls the 'supprimer-compte' function and cleans this device",
        supprime.ok && faux.appelsFonction.at(-1) === "supprimer-compte" &&
        localStorage.getItem("iaYoga.copie.flows.utilisateur-1") === null &&
        localStorage.getItem("iaYoga.fileAttente.utilisateur-1") === null);
    // 30 décembre 2026 : le secret de la télé, gardé avec le compte (user_metadata.tele).
    let metaTele = {};
    faux.auth.getUser = async () => ({ data: { user: { id: "utilisateur-1", user_metadata: metaTele } }, error: null });
    faux.auth.updateUser = async ({ data }) => { metaTele = { ...metaTele, ...data }; return { data: {}, error: null }; };
    const sansCreer = await secretTeleDuCompte(false);
    const cree = await secretTeleDuCompte(true);
    const relu = await secretTeleDuCompte(false);
    verifier("TV link: the account secret is only read by the phone, created once by the TV, then shared",
        sansCreer === null && secretTeleValide(cree) && relu === cree && metaTele.tele === cree);
    definirClientPourTests(faux, null);
    verifier("TV link: no account secret for a guest", (await secretTeleDuCompte(true)) === null);
    verifier("Delete my account: refused when nobody is logged in", (await supprimerMonCompte()).erreur === "Log in first.");
    if (compteAvant !== null) localStorage.setItem("iaYoga.compte", compteAvant);

    // --- Continue with Google (version 14) ---
    const vraiFetch = window.fetch;
    // Google pas encore activé dans Supabase : un message clair, et pas de départ vers Google.
    window.fetch = async () => ({ json: async () => ({ external: { google: false, email: true } }) });
    faux.demandeOAuth = null;
    const googleInactif = await connecterAvecGoogle();
    verifier("Google: a clear message while Google sign-in isn't set up in Supabase",
        !googleInactif.ok && googleInactif.erreur.includes("isn't set up yet") && faux.demandeOAuth === null);
    // Google activé : on part vers Google, avec le retour prévu sur YogaVela.
    window.fetch = async () => ({ json: async () => ({ external: { google: true, email: true } }) });
    const googleActif = await connecterAvecGoogle();
    verifier("Google: asks Supabase for a Google sign-in that comes back to YogaVela",
        googleActif.ok && faux.demandeOAuth.provider === "google" && faux.demandeOAuth.options.redirectTo.endsWith("index.html"));
    // Version 40 : Sign in with Apple, par le même chemin.
    faux.demandeOAuth = null;
    const appleInactif = await connecterAvecApple();
    verifier("Apple: a clear message while Sign in with Apple isn't set up in Supabase",
        !appleInactif.ok && appleInactif.erreur === "Apple sign-in isn't set up yet. Use your email for now." && faux.demandeOAuth === null);
    window.fetch = async () => ({ json: async () => ({ external: { apple: true, google: true } }) });
    const appleActif = await connecterAvecApple();
    verifier("Apple: asks Supabase for Sign in with Apple, coming back to YogaVela",
        appleActif.ok && faux.demandeOAuth.provider === "apple" && faux.demandeOAuth.options.redirectTo.endsWith("index.html") &&
        await serviceEstActive("apple") === true);
    verifier("Only Google and Apple can be used to sign in", (await connecterAvecService("facebook")).ok === false);
    window.fetch = vraiFetch;
    verifier("Google: the name comes from the Google account (full_name or name)",
        profilDepuisUtilisateur({ id: "g", email: "a@b.co", user_metadata: { full_name: "Kim Lee" } }).nom === "Kim Lee" &&
        profilDepuisUtilisateur({ id: "g", email: "a@b.co", user_metadata: { name: "Sam" } }).nom === "Sam" &&
        profilDepuisUtilisateur({ id: "e", email: "zen@b.co", user_metadata: {} }).nom === "zen");

    // --- Les rappels de pratique (version 15) : l'abonnement dans Supabase ---
    definirClientPourTests(faux, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    verifier("Reminders: turning them on is refused when nobody is logged in",
        await (async () => { definirClientPourTests(faux, null); const r = await enregistrerAbonnement({ endpoint: "x", keys: {} }, {}, "UTC");
            definirClientPourTests(faux, { id: "utilisateur-1", email: "test@example.com", nom: "Test" }); return !r.ok && r.erreur === "Log in first."; })());
    const abonnementTest = { endpoint: "https://push.example.com/appareil-1", keys: { p256dh: "cle-p256dh", auth: "secret-auth" } };
    const reglagesTest = completerPreferences({ heure: "07:30", jours: [1, 2, 3] });
    const enregistre = await enregistrerAbonnement(abonnementTest, reglagesTest, "Europe/Paris");
    verifier("Reminders: turning them on saves this device (address, keys, time zone, settings)",
        enregistre.ok && faux.tables.push_abonnements.length === 1 &&
        faux.tables.push_abonnements[0].fuseau === "Europe/Paris" &&
        faux.tables.push_abonnements[0].p256dh === "cle-p256dh" &&
        faux.tables.push_abonnements[0].preferences.heure === "07:30");
    await enregistrerAbonnement(abonnementTest, { ...reglagesTest, heure: "auto" }, "Europe/Paris");
    verifier("Reminders: saving again updates the same device instead of adding a copy",
        faux.tables.push_abonnements.length === 1 && faux.tables.push_abonnements[0].preferences.heure === "auto");
    verifier("Reminders: the settings are also kept in this browser",
        lireReglagesRappels(profilActuelTest()).heure === "auto");
    faux.tables.push_abonnements.push({ id: "autre", user_id: "quelqu-un-d-autre", endpoint: "https://push.example.com/autre" });
    const refuse = await enregistrerAbonnement({ ...abonnementTest, endpoint: "https://push.example.com/autre" }, reglagesTest, "UTC");
    verifier("Reminders: another account's device can't be taken over (RLS)", !refuse.ok && refuse.erreur.includes("couldn't be saved"));
    const retire = await retirerAbonnement(abonnementTest.endpoint);
    verifier("Reminders: turning them off removes only this device",
        retire.ok && faux.tables.push_abonnements.length === 1 && faux.tables.push_abonnements[0].id === "autre");
    await enregistrerAbonnement(abonnementTest, reglagesTest, "Europe/Paris");
    faux.tables.rappels_envois.push({ id: 1, user_id: "utilisateur-1", type: "quotidien", envoye_le: "2026-12-03T17:00:00Z" });
    const exportRappels = (await exporterMesDonnees()).reminders;
    verifier("Export my data: includes the reminder settings and the reminders sent (not the device keys)",
        exportRappels.devices.length === 1 && exportRappels.devices[0].timeZone === "Europe/Paris" &&
        exportRappels.sent[0].type === "quotidien" && !JSON.stringify(exportRappels).includes("secret-auth"));
    faux.tables.push_abonnements = [];

    faux.appelsFonction = [];
    faux.reponseFonction = { data: { ok: true, envoyes: 1 }, error: null };
    const testEnvoye = await demanderNotificationTest();
    verifier("Reminders: 'Send a test notification' calls the 'envoyer-rappels' function in test mode",
        testEnvoye.ok && faux.appelsFonction[0] === "envoyer-rappels" && faux.optionsFonction.body.mode === "test");
    faux.reponseFonction = { data: null, error: { message: "Edge Function returned a non-2xx status code",
        context: { status: 400, json: async () => ({ erreur: "Turn on reminders on this device first." }) } } };
    const testRefuse = await demanderNotificationTest();
    verifier("Reminders: the function's own message is shown when the test can't be sent",
        !testRefuse.ok && testRefuse.erreur === "Turn on reminders on this device first.");
    faux.reponseFonction = { data: null, error: { message: "Not found", context: { status: 404, json: async () => ({}) } } };
    const testAbsent = await demanderNotificationTest();
    verifier("Reminders: a clear message if the function isn't deployed yet",
        !testAbsent.ok && testAbsent.erreur.includes("'envoyer-rappels' function is missing"));
    faux.reponseFonction = { data: { ok: true }, error: null };

    // --- Le créateur de flow par IA (version 16) ---
    definirClientPourTests(faux, null);
    verifier("AI: reserved for logged-in people", (await demanderFlowIA({ demande: "gentle flow" })).erreur === "Log in to create flows with AI.");
    definirClientPourTests(faux, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    faux.appelsFonction = [];
    faux.reponseFonction = { data: { ok: true, restants: 4, conseils: ["Breathe slowly."],
        flow: { titre: "Calm Evening", description: "", etapes: [{ posture: "samasthiti", respiration: "Starting position" },
            { posture: "cat-cow", respiration: "Repeat 6 times", respirations: 6 }, { posture: "pose-inventee", respirations: 4 }] } }, error: null };
    const resultatIA = await demanderFlowIA({ demande: "calm evening flow", niveau: "Beginner", minutes: 10 });
    verifier("AI: asks the 'creer-flow-ia' function with the cleaned request, and checks the answer again",
        resultatIA.ok && faux.appelsFonction[0] === "creer-flow-ia" && faux.optionsFonction.body.demande === "calm evening flow" &&
        faux.optionsFonction.body.minutes === 10 && resultatIA.flow.etapes.map((e) => e.posture).join(",") === "samasthiti,cat-cow,savasana" &&
        resultatIA.restants === 4 && resultatIA.conseils[0] === "Breathe slowly.");
    faux.appelsFonction = [];
    const tropCourt = await demanderFlowIA({ demande: "a" });
    verifier("AI: a request that is too short isn't sent", !tropCourt.ok && faux.appelsFonction.length === 0);
    faux.reponseFonction = { data: null, error: { message: "Edge Function returned a non-2xx status code",
        context: { status: 429, json: async () => ({ erreur: "You've used your 5 AI flows for today. Come back tomorrow!" }) } } };
    verifier("AI: the daily limit message from the server is shown",
        (await demanderFlowIA({ demande: "calm evening flow" })).erreur.includes("5 AI flows for today"));
    faux.reponseFonction = { data: null, error: { message: "Not found", context: { status: 404, json: async () => ({}) } } };
    verifier("AI: a clear message if the function isn't deployed yet",
        (await demanderFlowIA({ demande: "calm evening flow" })).erreur.includes("'creer-flow-ia' function is missing"));
    faux.reponseFonction = { data: { ok: true }, error: null };

    // --- Le bilan d'alignement par IA (version 17) ---
    // Tous les textes d'un objet (pour vérifier qu'on n'envoie que des nombres
    // et des noms de mesures, jamais autre chose).
    const textesDans = (valeur) => typeof valeur === "string" ? [valeur] :
        valeur && typeof valeur === "object" ? Object.values(valeur).flatMap(textesDans) : [];
    const chaise = trouverPosture("utkatasana");
    const resumeChaise = resumerEchantillons(Array.from({ length: 8 }, () => ({
        angles: { genouGauche: 120, genouDroit: 122, epauleGauche: 150 },
        regles: [{ mesure: "genou", angle: 121, statut: "ok" }, { mesure: "epaule", angle: 150, statut: "ok" }],
    })));
    definirClientPourTests(faux, null);
    verifier("AI alignment: reserved for logged-in people",
        (await demanderConseilAlignementIA(chaise, resumeChaise)).erreur === "Log in to get AI feedback.");
    definirClientPourTests(faux, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    faux.appelsFonction = [];
    faux.reponseFonction = { data: { ok: true, restants: 9, conseil: { resume: "Nice chair.", encouragement: "Keep going!",
        points: [{ zone: "knees", conseil: "Sit back a little more." }, { zone: "nose", conseil: "Unknown zone." }] } }, error: null };
    const bilan = await demanderConseilAlignementIA(chaise, resumeChaise);
    const envoi = faux.optionsFonction.body;
    verifier("AI alignment: only the pose id and numbers are sent to 'conseil-alignement-ia'",
        bilan.ok && faux.appelsFonction[0] === "conseil-alignement-ia" && envoi.posture === "utkatasana" &&
        Object.keys(envoi).join(",") === "posture,resume,tendances" && envoi.resume.angles.genouGauche.mediane === 120 &&
        textesDans(envoi.resume).every((texte) => texte === "genou" || texte === "epaule"));
    verifier("AI alignment: the answer is checked again (unknown zones removed)",
        bilan.conseil.points.length === 1 && bilan.conseil.points[0].zone === "knees" && bilan.restants === 9);
    faux.appelsFonction = [];
    const tropPeu = await demanderConseilAlignementIA(chaise, resumerEchantillons([{ angles: { genouGauche: 120 }, regles: [] }]));
    verifier("AI alignment: too few measurements → nothing is sent", !tropPeu.ok && faux.appelsFonction.length === 0);
    faux.reponseFonction = { data: null, error: { message: "Not found", context: { status: 404, json: async () => ({}) } } };
    verifier("AI alignment: a clear message if the function isn't deployed yet",
        (await demanderConseilAlignementIA(chaise, resumeChaise)).erreur.includes("'conseil-alignement-ia' function is missing"));
    faux.reponseFonction = { data: { ok: true }, error: null };

    // Version 33 : la synchronisation de l'historique d'alignement (facultative).
    {
        const compteAvant = profilActuel();
        memoriserCompte({ id: "utilisateur-1", email: "test@example.com", nom: "Test" });
        const cleHistorique = cleUtilisateur(CLE_HISTORIQUE_ALIGNEMENT), cleSync = cleUtilisateur(CLE_SYNC_ALIGNEMENT);
        const guerrier = trouverPosture("virabhadrasana-2");
        const uneTrace = (jour, id) => resumerVerification(guerrier, Array.from({ length: 8 }, () => ({
            regles: [{ mesure: "genouLePlusPlie", angle: 130 }], note: 60 })), new Date(2027, 0, jour, 9), id);
        ecrireHistoriqueAlignement([uneTrace(1, "11111111-1111-4111-8111-111111111111")]);
        faux.tables.alignement_historique = [];
        enregistrerVerification(uneTrace(2, "22222222-2222-4222-8222-222222222222"));
        verifier("My alignment sync: off by default, nothing leaves the device",
            !syncAlignementActive() && faux.tables.alignement_historique.length === 0 && lireHistoriqueAlignement().length === 2);
        // Une trace venue d'un autre appareil, déjà dans le compte.
        faux.tables.alignement_historique.push({ id: "33333333-3333-4333-8333-333333333333", user_id: "utilisateur-1",
            posture: "virabhadrasana-2", cree_le: new Date(2027, 0, 3, 9).toISOString(), note: 75, echantillons: 8,
            regles: [{ mesure: "genouLePlusPlie", mediane: 110, partOk: 100, sens: null }] });
        const allumee = await changerSyncAlignement(true);
        verifier("My alignment sync: turned on, the checks go to the account and come back from other devices",
            allumee.ok && syncAlignementActive() && faux.tables.alignement_historique.length === 3 &&
            lireHistoriqueAlignement().length === 3 && lireHistoriqueAlignement().every((e) => e.envoye) &&
            faux.tables.alignement_historique.every((l) => l.user_id === "utilisateur-1" && typeof l.note === "number" && !("envoye" in l)));
        verifier("My alignment sync: nothing is sent twice", (await synchroniserAlignement()).envoyees === 0 &&
            faux.tables.alignement_historique.length === 3);
        const eteinte = await changerSyncAlignement(false);
        verifier("My alignment sync: turned off, the copy in the account is deleted, the device keeps its history",
            eteinte.ok && !syncAlignementActive() && faux.tables.alignement_historique.length === 0 && lireHistoriqueAlignement().length === 3);
        // La table n'existe pas encore (migration 011 pas exécutée) : un message clair, et la synchronisation reste éteinte.
        const vraiFrom = faux.from;
        faux.from = () => ({ upsert: async () => ({ error: { code: "PGRST205", message: "Could not find the table 'public.alignement_historique' in the schema cache" } }) });
        const sansTable = await changerSyncAlignement(true);
        faux.from = vraiFrom;
        verifier("My alignment sync: a clear message if the server isn't ready, and the switch goes back off",
            !sansTable.ok && sansTable.erreur.includes("isn't set up on the server yet") && !syncAlignementActive());
        verifier("My alignment: the history is part of “Export my data” and deleted with the account",
            (await exporterMesDonnees()).onThisDevice.alignmentHistory.length === 3 &&
            PREFIXES_DONNEES_DU_COMPTE.includes("iaYoga.alignement.") && PREFIXES_DONNEES_DU_COMPTE.includes("iaYoga.alignementSync."));
        faux.tables.alignement_historique.push({ id: "x", user_id: "utilisateur-1" });
        await effacerHistoriqueAlignement();
        verifier("My alignment: “Delete my alignment history” empties the device and the account",
            lireHistoriqueAlignement().length === 0 && faux.tables.alignement_historique.length === 0);
        // L'IA reçoit les tendances de la posture.
        ecrireHistoriqueAlignement([1, 2, 3].map((jour) => uneTrace(jour, "4444444" + jour + "-4444-4444-8444-444444444444")));
        faux.appelsFonction = [];
        faux.reponseFonction = { data: { ok: true, restants: 8, conseil: { resume: "Good.", encouragement: "Keep going!", points: [] } }, error: null };
        const resumeGuerrier = resumerEchantillons(Array.from({ length: 8 }, () => ({ angles: { genouGauche: 130 },
            regles: [{ mesure: "genouLePlusPlie", angle: 130, statut: "a-corriger" }] })));
        const avecTendances = await demanderConseilAlignementIA(guerrier, resumeGuerrier);
        const corpsEnvoye = faux.optionsFonction.body;
        verifier("My alignment → AI: the trends of this pose go with the AI check (numbers only)",
            avecTendances.ok && corpsEnvoye.tendances && corpsEnvoye.tendances.seances === 3 &&
            corpsEnvoye.tendances.defaut.mesure === "genouLePlusPlie" && corpsEnvoye.tendances.defaut.sens === "above" &&
            textesDans(corpsEnvoye.tendances).every((texte) => ["genouLePlusPlie", "above", "below", "Beginner", "Intermediate", "Advanced"].includes(texte)) &&
            texteEnvoyeIA(avecTendances.envoye, avecTendances.tendances).includes("your usual point (front knee)"));
        effacerStockage(cleHistorique);
        effacerStockage(cleSync);
        memoriserCompte(compteAvant);
        faux.reponseFonction = { data: { ok: true }, error: null };
    }

    // Version 22 : les crédits.
    faux.reponseFonction = { data: null, error: { message: "Payment required", context: { status: 402,
        json: async () => ({ erreur: "AI feedback costs 3 credits, and you have 1.", credits: true, solde: 1 }) } } };
    const sansCredits = await demanderConseilAlignementIA(chaise, resumeChaise);
    verifier("Credits: when the AI says 'not enough credits', the app knows it (to open Unlock YogaVela)",
        !sansCredits.ok && sansCredits.credits === true && sansCredits.erreur === "AI feedback costs 3 credits, and you have 1.");
    faux.reponseFonction = { data: { ok: true }, error: null };

    const appelsRpc = [];
    let reponseRpc = { data: { ok: true, solde: 17, cout: 3, premiumJusquAu: null }, error: null };
    const clientCredits = { rpc: async (nom, args) => { appelsRpc.push([nom, args]); return reponseRpc; } };
    definirClientPourTests(clientCredits, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    const paye = await payerCamera();
    verifier("Credits: a camera session asks the server to spend credits (the app never counts them itself)",
        paye.ok && paye.solde === 17 && appelsRpc[0][0] === "depenser_credits" && appelsRpc[0][1].action === "camera" &&
        etatCredits.solde === 17);
    reponseRpc = { data: { ok: false, erreur: "credits", solde: 2, cout: 3 }, error: null };
    const refusCredits = await payerCamera();
    verifier("Credits: not enough credits → refused, with a clear message",
        !refusCredits.ok && refusCredits.raison === "credits" && refusCredits.message === "A session with the camera coach costs 3 credits, and you have 2.");
    reponseRpc = { data: null, error: { code: "PGRST202", message: "Could not find the function public.depenser_credits" } };
    verifier("Credits: if the server isn't set up yet (migration 007 not run), the camera still works",
        (await payerCamera()).ok === true);
    reponseRpc = { data: null, error: { message: "TypeError: Failed to fetch" } };
    verifier("Credits: no internet → a network message (nothing spent)", (await payerCamera()).raison === "reseau");
    reponseRpc = { data: { solde: 5, premiumJusquAu: null }, error: null };
    verifier("Credits: the balance is read from the server", (await lireEtatCredits()).solde === 5 && appelsRpc.at(-1)[0] === "etat_credits");
    definirClientPourTests(clientCredits, null);
    verifier("Credits: a guest is invited to create a free account", (await payerCamera()).raison === "compte");
    definirClientPourTests(clientCredits, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    reponseRpc = { data: { ok: true, solde: 15, premiumJusquAu: null }, error: null };
    verifier("Check-up: paying asks the server for the 'circuit' price",
        (await payerCamera("circuit")).ok && appelsRpc.at(-1)[1].action === "circuit");
    reponseRpc = { data: null, error: { code: "P0001", message: "This action is paid on the server." } };
    verifier("Check-up: if the server isn't ready (migration 012 not run), a clear message and nothing spent",
        (await payerCamera("circuit")).raison === "absent" && (await payerCamera()).raison === "reseau");
    definirClientPourTests(clientCredits, null);
    // La grille de prix de l'appli est la même que celle du serveur (migrations 007 et 012).
    const sql = await (await fetch("supabase/migrations/007_credits.sql")).text() +
        await (await fetch("supabase/migrations/012_circuit.sql")).text();
    verifier("Credits: the app and the server use the same prices and welcome credits",
        Object.entries(COUTS_CREDITS).every(([action, cout]) => sql.includes("when '" + action + "' then " + cout)) &&
        sql.includes("values (new.id, " + CREDITS_BIENVENUE + ", 'bienvenue')"));
    // Version 41 : l'essai gratuit de Premium (migration 014), la même durée que l'appli.
    const sqlEssai = await (await fetch("supabase/migrations/014_essai.sql")).text();
    const sourceStripe = await (await fetch("supabase/functions/paiement-stripe/source.ts")).text();
    verifier("Free trial: the server gives " + JOURS_ESSAI + " days of Premium to each new account, once, never over a real subscription",
        (sqlEssai.match(new RegExp("now\\(\\) \\+ interval '" + JOURS_ESSAI + " days', 'essai'", "g")) || []).length === 2 &&
        sqlEssai.includes("on conflict (user_id) do nothing") && sqlEssai.includes("'essai', coalesce(") &&
        sourceStripe.includes("etat.premiumJusquAu && !etat.essai"));

    // Version 22 : la signature des messages de Stripe (avec un faux secret de test).
    const secretTest = "whsec_test_yogavela";
    const corpsStripe = JSON.stringify({ id: "evt_1", type: "checkout.session.completed" });
    const maintenant = 1800000000;
    const cleTest = await crypto.subtle.importKey("raw", new TextEncoder().encode(secretTest), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const bonneSignature = enHexadecimal(await crypto.subtle.sign("HMAC", cleTest, new TextEncoder().encode(maintenant + "." + corpsStripe)));
    const entete = "t=" + maintenant + ",v1=" + bonneSignature;
    verifier("Stripe: a message signed by Stripe is accepted",
        await verifierSignatureStripe(corpsStripe, entete, secretTest, maintenant + 10));
    verifier("Stripe: wrong secret, changed message, old message or no signature → refused",
        !(await verifierSignatureStripe(corpsStripe, entete, "whsec_autre", maintenant)) &&
        !(await verifierSignatureStripe(corpsStripe.replace("evt_1", "evt_2"), entete, secretTest, maintenant)) &&
        !(await verifierSignatureStripe(corpsStripe, entete, secretTest, maintenant + 3600)) &&
        !(await verifierSignatureStripe(corpsStripe, null, secretTest, maintenant)));

    // L'appli demande la page de paiement à la fonction « paiement-stripe ».
    const fauxPaiement = creerFauxClient("utilisateur-1");
    definirClientPourTests(fauxPaiement, { id: "utilisateur-1", email: "test@example.com", nom: "Test" });
    fauxPaiement.appelsFonction = [];
    fauxPaiement.reponseFonction = { data: { ok: true, url: "https://checkout.stripe.com/c/pay/test" }, error: null };
    const paiement = await demanderPaiement("payer", "credits-10");
    verifier("Stripe: the app asks 'paiement-stripe' for a payment page, sending only the offer",
        paiement.ok && paiement.url.startsWith("https://checkout.stripe.com") && fauxPaiement.appelsFonction[0] === "paiement-stripe" &&
        fauxPaiement.optionsFonction.body.offre === "credits-10" && !("prix" in fauxPaiement.optionsFonction.body));
    fauxPaiement.reponseFonction = { data: null, error: { message: "Not found", context: { status: 404, json: async () => ({}) } } };
    verifier("Stripe: if payments aren't set up on the server yet, the app stays in test mode",
        (await demanderPaiement("payer", "credits-10")).nonConfigure === true);
    fauxPaiement.reponseFonction = { data: { ok: true, url: "javascript:alert(1)" }, error: null };
    verifier("Stripe: the app only opens a secure (https) payment page", !(await demanderPaiement("payer", "credits-10")).ok);
    fauxPaiement.reponseFonction = { data: { ok: true }, error: null };

    await testsAppli();

    // On remet tout comme avant (pas de compte, pas de faux client).
    definirClientPourTests(null, null);
}

// --- Version 24 : l'appli iPhone / Android (Capacitor) ---

// De faux plugins de téléphone : ils notent les appels et répondent ce qu'on leur dit.
function creerFauxTelephone(plateforme, reponses = {}) {
    const appels = [];
    const ecoutes = {};
    const fauxPlugin = (nom) => new Proxy({}, {
        get(_cible, methode) {
            if (methode === "addListener") {
                return async (evenement, fonction) => {
                    (ecoutes[evenement] = ecoutes[evenement] || []).push(fonction);
                    return { remove() { ecoutes[evenement] = ecoutes[evenement].filter((f) => f !== fonction); } };
                };
            }
            return async (options) => {
                appels.push([nom + "." + methode, options]);
                const reponse = reponses[nom + "." + methode];
                return typeof reponse === "function" ? reponse(options) : reponse;
            };
        },
    });
    return {
        appels,
        annoncer(evenement, donnees) { (ecoutes[evenement] || []).forEach((f) => f(donnees)); },
        capacitor: { Capacitor: { getPlatform: () => plateforme }, registerPlugin: fauxPlugin },
    };
}

async function testsAppli() {
    verifier("App: on the website, nothing changes (no phone bridge)", !dansAppli());

    // Les offres et les messages de RevenueCat.
    verifier("RevenueCat: the same offers and credits as on the website",
        Object.keys(PRODUITS_MAGASIN).join() === Object.keys(OFFRES_STRIPE).join() &&
        Object.entries(PRODUITS_MAGASIN).every(([id, p]) => p.credits === OFFRES_STRIPE[id].credits && p.type === OFFRES_STRIPE[id].type));
    verifier("RevenueCat: a Google product with its base plan is recognised",
        offreDuProduit("yogavela_premium_annual:annual") === "premium-annuel" && offreDuProduit("other") === null);
    const compte = "11111111-2222-4333-8444-555555555555", autreCompte = "99999999-2222-4333-8444-555555555555";
    const achat = (plus) => ({ id: "e1", environment: "PRODUCTION", store: "APP_STORE", app_user_id: compte, original_transaction_id: "t1",
        expiration_at_ms: Date.parse("2027-01-14T00:00:00Z"), product_id: "yogavela_premium_monthly", ...plus });
    const abonne = actionRevenueCat(achat({ type: "INITIAL_PURCHASE" }), false);
    verifier("RevenueCat: a subscription gives Premium until the date paid for",
        abonne.action === "premium" && abonne.source === "apple" && abonne.fin === "2027-01-14T00:00:00.000Z" && abonne.idPersonne === compte);
    const pack = achat({ type: "NON_RENEWING_PURCHASE", product_id: "yogavela_credits_30", store: "PLAY_STORE", expiration_at_ms: null });
    verifier("RevenueCat: a pack adds its credits, and a refund takes them back",
        actionRevenueCat(pack, false).credits === 30 && actionRevenueCat({ ...pack, type: "CANCELLATION" }, false).credits === -30);
    verifier("RevenueCat: cancelling keeps Premium until the end; a refund stops it now",
        actionRevenueCat(achat({ type: "CANCELLATION", cancel_reason: "UNSUBSCRIBE" }), false).action === "premium" &&
        actionRevenueCat(achat({ type: "CANCELLATION", cancel_reason: "CUSTOMER_SUPPORT" }), false).action === "fin");
    verifier("RevenueCat: test purchases count only when allowed, and unknown people or products never do",
        actionRevenueCat(achat({ type: "RENEWAL", environment: "SANDBOX" }), false).action === "rien" &&
        actionRevenueCat(achat({ type: "RENEWAL", environment: "SANDBOX" }), true).action === "premium" &&
        actionRevenueCat(achat({ type: "RENEWAL", app_user_id: "$RCAnonymousID:abc" }), true).action === "rien" &&
        actionRevenueCat(achat({ type: "RENEWAL", product_id: "x" }), true).action === "rien");
    const transfert = actionRevenueCat({ id: "e2", type: "TRANSFER", transferred_from: ["$RCAnonymousID:a", autreCompte], transferred_to: [compte] }, false);
    verifier("RevenueCat: a restored purchase moves to the new account",
        transfert.action === "transfert" && transfert.vers === compte && transfert.depuis.join() === autreCompte);

    // Les messages pour Apple et Google, signés avec de fausses clés de test.
    const enPem = async (cle) => "-----BEGIN PRIVATE KEY-----\n" +
        btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.exportKey("pkcs8", cle)))) + "\n-----END PRIVATE KEY-----";
    const depuisBase64Url = (texte) => cleEnOctets(texte);
    const signatureValide = async (jeton, clePublique, algorithme) => {
        const [entete, contenu, signature] = jeton.split(".");
        return crypto.subtle.verify(algorithme, clePublique, depuisBase64Url(signature), new TextEncoder().encode(entete + "." + contenu));
    };
    const clesApple = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
    const jetonApple = await creerJetonApns({ cle: await enPem(clesApple.privateKey), idCle: "CLE", idEquipe: "EQUIPE" }, 1800000000);
    verifier("Push: the Apple token is correctly signed",
        await signatureValide(jetonApple, clesApple.publicKey, { name: "ECDSA", hash: "SHA-256" }) &&
        JSON.parse(atob(jetonApple.split(".")[0])).kid === "CLE");
    const clesGoogle = await crypto.subtle.generateKey({ name: "RSASSA-PKCS1-v1_5", modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: "SHA-256" }, true, ["sign", "verify"]);
    const jetonGoogle = await creerDemandeAccesGoogle({ client_email: "a@b.c", private_key: await enPem(clesGoogle.privateKey) }, 1800000000);
    verifier("Push: the Google request is correctly signed", await signatureValide(jetonGoogle, clesGoogle.publicKey, "RSASSA-PKCS1-v1_5"));
    const contenu = contenuRappel("test", [], "2026-12-14T10:00:00Z", "Europe/Paris");
    verifier("Push: Apple and Google get the same reminder and the page to open",
        messageApns(contenu).aps.alert.body === contenu.body && messageApns(contenu).url === contenu.url &&
        messageFcm("jeton", contenu).message.notification.body === contenu.body && messageFcm("jeton", contenu).message.data.url === contenu.url);
    verifier("Push: an uninstalled app is forgotten, a passing error is not",
        resultatApns(410, "Unregistered") === "expire" && resultatApns(503, "") === "erreur" && resultatApns(200) === "ok" &&
        resultatFcm(404, { error: { details: [{ errorCode: "UNREGISTERED" }] } }) === "expire" && resultatFcm(500, {}) === "erreur");
    verifier("App: a notification only opens a YogaVela page",
        pageDeNotification(contenu.url) === contenu.url && pageDeNotification("https://evil.example") === "accueil.html" &&
        pageDeNotification("javascript:alert(1)") === "accueil.html");
    verifier("App: the Google sign-in code is read only from our own address",
        codeDeRetour("app.yogavela://connexion?code=abc") === "abc" && codeDeRetour("https://evil.example?code=abc") === null &&
        codeDeRetour("app.yogavela://connexion?error=access_denied") === null);
    {
        // Version 40 : Sign in with Apple dans l'appli, par le navigateur du téléphone (comme Google).
        const demandes = [];
        const fauxNavigateur = { open: async () => {}, addListener: async () => ({ remove() {} }) };
        const fauxRelais = { addListener: async () => ({ remove() {} }) };
        const connexion = creerConnexionGoogle(fauxNavigateur, fauxRelais, () => ({
            auth: { signInWithOAuth: async (options) => { demandes.push(options); return { data: { url: "" }, error: null }; } },
        }));
        const apple = await connexion.connecter("apple");
        verifier("App: Sign in with Apple uses the phone's browser and our return address, with its own messages",
            demandes[0].provider === "apple" && demandes[0].options.redirectTo === ADRESSE_RETOUR_APPLI &&
            apple.erreur === "Apple sign-in couldn't open. Please try again.");
        await connexion.connecter("n'importe quoi");
        verifier("App: an unknown service falls back to Google", demandes[1].provider === "google");
    }
    {
        const iphone = creerFauxTelephone("ios", { "Purchases.isConfigured": { isConfigured: true } });
        const pont = creerPontAppli(iphone.capacitor, { notificationsAndroid: false, clesRevenueCat: { ios: "appl_test", android: "" } });
        await pont.achats.deconnecter();
        const sansCle = creerFauxTelephone("ios");
        await creerPontAppli(sansCle.capacitor, { notificationsAndroid: false, clesRevenueCat: { ios: "", android: "" } }).achats.deconnecter();
        verifier("App: logging out also logs out of RevenueCat (a purchase never goes to the previous account)",
            iphone.appels.some((a) => a[0] === "Purchases.logOut") && !sansCle.appels.some((a) => a[0] === "Purchases.logOut"));
    }

    // La voix du téléphone.
    const finsDePhrase = [];
    const telephone = creerFauxTelephone("android", {
        "TextToSpeech.getSupportedVoices": { voices: [
            { name: "English United States", lang: "en-US", voiceURI: "a", localService: true },
            { name: "English United States", lang: "en-US", voiceURI: "b", localService: false }] },
        "TextToSpeech.speak": () => new Promise((fini) => finsDePhrase.push(fini)),
    });
    const voix = creerVoixTelephone(telephone.capacitor.registerPlugin("TextToSpeech"), true);
    await voix.charger();
    verifier("App voice: Android voices get different names", voix.getVoices().map((v) => v.name).join() === "Voice 1,Voice 2 (online)");
    voix.speak({ text: "Inhale", voice: voix.getVoices()[1] });
    voix.speak({ text: "Exhale" });
    const avantLaFin = voix.speaking;
    finsDePhrase[0]();
    await Promise.resolve(); await Promise.resolve();
    const premiereFinie = voix.speaking;
    finsDePhrase[1]();
    await new Promise((suite) => setTimeout(suite, 0));
    verifier("App voice: 'speaking' follows the last sentence only", avantLaFin && premiereFinie && !voix.speaking);
    verifier("App voice: the chosen voice is used",
        telephone.appels.filter((a) => a[0] === "TextToSpeech.speak").map((a) => a[1].voice).join() === "1,-1");

    // Les notifications et les achats, avec un faux compte et un faux magasin.
    const CLES_TEST = [CLE_JETON_APPLI, CLE_NOTIFICATIONS_DEMANDEES, "iaYoga.rappels." + compte];
    const gardees = CLES_TEST.map((cle) => localStorage.getItem(cle));
    CLES_TEST.forEach((cle) => localStorage.removeItem(cle));
    try {
        const faux = creerFauxClient(compte);
        definirClientPourTests(faux, { id: compte, email: "test@example.com", nom: "Test" });
        let permission = "prompt";
        let achatsFaits = 0;
        const iphone = creerFauxTelephone("ios", {
            "PushNotifications.checkPermissions": () => ({ receive: permission }),
            "PushNotifications.requestPermissions": () => ({ receive: (permission = "granted") }),
            "PushNotifications.register": () => iphone.annoncer("registration", { value: "jeton-iphone" }),
            "Purchases.isConfigured": { isConfigured: false },
            "Purchases.getProducts": ({ productIdentifiers }) => ({ products: productIdentifiers.map((identifier) => ({ identifier, priceString: "$5" })) }),
            "Purchases.purchaseStoreProduct": () => { achatsFaits++; if (achatsFaits > 1) throw Object.assign(new Error("cancelled"), { code: "1" }); return {}; },
        });
        window.pontAppli = creerPontAppli(iphone.capacitor, { notificationsAndroid: false, clesRevenueCat: { ios: "appl_test", android: "" } });

        verifier("App: first launch asks for notifications once, then saves this phone",
            await preparerRappelsAppli() === "actifs" && faux.tables.push_abonnements.length === 1 &&
            faux.tables.push_abonnements[0].type === "apns" && faux.tables.push_abonnements[0].endpoint === "jeton-iphone");
        await desactiverRappels();
        verifier("App: reminders turned off stay off at the next launch",
            faux.tables.push_abonnements.length === 0 && await preparerRappelsAppli() === "coupes" &&
            iphone.appels.filter((a) => a[0] === "PushNotifications.requestPermissions").length === 2);
        permission = "denied";
        verifier("App: notifications refused → the card explains where to turn them on",
            diagnosticNotifications(await etatDeCetAppareil({ id: compte })) === "appli-refuse");

        const bonAchat = await acheterDansAppli("credits-10");
        verifier("App: buying uses the store, linked to the YogaVela account, and never Stripe",
            bonAchat.ok && iphone.appels.some((a) => a[0] === "Purchases.configure" && a[1].appUserID === compte) &&
            iphone.appels.some((a) => a[0] === "Purchases.purchaseStoreProduct" && a[1].product.identifier === "yogavela_credits_10") &&
            !(faux.appelsFonction || []).includes("paiement-stripe"));
        verifier("App: a cancelled purchase isn't shown as an error", (await acheterDansAppli("credits-10")).annule === true);
        verifier("App: prices come from the store", (await window.pontAppli.achats.prix(compte)).prix["premium-annuel"] === "$5");

        const android = creerFauxTelephone("android");
        window.pontAppli = creerPontAppli(android.capacitor, { notificationsAndroid: false, clesRevenueCat: { ios: "", android: "" } });
        verifier("App: without Firebase, Android never touches notifications (it would crash)",
            await preparerRappelsAppli() === "rien" && diagnosticNotifications(await etatDeCetAppareil({ id: compte })) === "appli-indisponible" &&
            !android.appels.some((a) => a[0].startsWith("PushNotifications")));
        verifier("App: without a RevenueCat key, nothing is for sale and nothing breaks",
            (await acheterDansAppli("credits-10")).nonConfigure === true && android.appels.length === 0);
    } finally {
        delete window.pontAppli;
        CLES_TEST.forEach((cle, i) => { if (gardees[i] === null) localStorage.removeItem(cle); else localStorage.setItem(cle, gardees[i]); });
    }
    // Version 41 : Apple Santé / Health Connect (pont de l'appli, avec un faux téléphone).
    {
        verifier("Health: only finished minutes are saved, never under a minute",
            minutesPourSante(59) === 0 && minutesPourSante(60) === 1 && minutesPourSante(1290) === 22 && minutesPourSante("x") === 0 &&
            nomServiceSante("ios") === "Apple Health" && nomServiceSante("android") === "Health Connect");
        const iphone = creerFauxTelephone("ios", {
            "Health.isAvailable": { available: true, platform: "ios", reason: "" },
            "Health.requestAuthorization": { readAuthorized: [], readDenied: [], writeAuthorized: ["mindfulness"], writeDenied: [] },
        });
        const pont = creerPontAppli(iphone.capacitor, { notificationsAndroid: false, sante: true, clesRevenueCat: { ios: "", android: "" } });
        const autorise = await pont.sante.autoriser();
        const fin = new Date("2027-03-01T08:30:00Z");
        await pont.sante.enregistrer({ secondes: 1200 }, fin);
        const demande = iphone.appels.find(([nom]) => nom === "Health.requestAuthorization")[1];
        const ecrit = iphone.appels.find(([nom]) => nom === "Health.saveSample")[1];
        verifier("Health: asks to write Mindful Minutes only (reads nothing), then saves the session's real time",
            autorise.ok && demande.read.length === 0 && demande.write.join() === "mindfulness" &&
            ecrit.dataType === "mindfulness" && ecrit.value === 20 && ecrit.endDate === fin.toISOString() &&
            ecrit.startDate === "2027-03-01T08:10:00.000Z");
        const sansPlugin = creerFauxTelephone("android");
        const pont2 = creerPontAppli(sansPlugin.capacitor, { notificationsAndroid: false, clesRevenueCat: { ios: "", android: "" } });
        const refus = await pont2.sante.autoriser();
        verifier("Health: without the plugin in the app, nothing is asked and nothing is written",
            !pont2.sante.disponible && !refus.ok && !(await pont2.sante.enregistrer({ secondes: 600 })).ok &&
            !sansPlugin.appels.some(([nom]) => nom.startsWith("Health.")));
        verifier("Health: on the website, the switch never appears and nothing is saved",
            !santeDisponible() && !santeAllumee());
    }
}

// --- Version 39 : le test sur iPhone ---
verifier("Phone held upright: the camera frame takes the shape of the picture (480 × 640)",
    ratioCamera(480, 640) === 0.75 && ratioCamera(640, 480) === 4 / 3);
verifier("The camera frame keeps its usual shape when the size is unknown, and never gets extreme",
    ratioCamera(0, 0) === 4 / 3 && ratioCamera(undefined, 480) === 4 / 3 &&
    ratioCamera(100, 1000) === 9 / 16 && ratioCamera(1000, 100) === 16 / 9);
verifier("After a call or a locked screen (“interrupted” on iPhone), the sounds start again",
    doitReprendreSon("interrupted") && doitReprendreSon("suspended") && !doitReprendreSon("running") && !doitReprendreSon("closed"));
{
    // Un iPhone avant iOS 17 n'a pas « popover » : la liste du téléphone, à nos couleurs.
    const original = Object.getOwnPropertyDescriptor(HTMLElement.prototype, "popover");
    if (original && original.configurable) {
        delete HTMLElement.prototype.popover;
        const select = document.createElement("select");
        const resultat = ameliorerListe(select);
        Object.defineProperty(HTMLElement.prototype, "popover", original);
        verifier("Older iPhone without popover: the phone's own list, in our colours",
            resultat === null && select.classList.contains("liste-de-secours"));
    }
}

// --- Version 40 : tout préparer avant le lancement ---
verifier("Social links: nothing filled in, nothing shown",
    liensReseaux({}).length === 0 && liensReseaux(RESEAUX_YOGAVELA).length === Object.values(RESEAUX_YOGAVELA).filter(Boolean).length);
{
    const liens = liensReseaux({ instagram: "@yogavela", tiktok: "https://www.tiktok.com/@yoga.vela", youtube: "bad name!", x: "" });
    verifier("Social links: a “@” or a pasted address is cleaned, a wrong name is ignored",
        liens.length === 2 && liens[0].adresse === "https://www.instagram.com/yogavela/" && liens[0].compte === "@yogavela" &&
        liens[1].adresse === "https://www.tiktok.com/@yoga.vela");
}

verifier("“Cancel my subscription” is a request the payment function accepts",
    validerDemandePaiement({ action: "resilier", page: "dashboard.html" }).ok &&
    validerDemandePaiement({ action: "resilier" }).page === "accueil.html");
{
    const direct = new Map(parametresPortailResiliation({ idClient: "cus_1", abonnement: "sub_123", retour: "https://x/accueil.html" }));
    const simple = new Map(parametresPortailResiliation({ idClient: "cus_1", abonnement: "sub_1; drop", retour: "https://x/accueil.html" }));
    verifier("“Cancel my subscription” opens Stripe straight on the cancellation of this subscription",
        direct.get("flow_data[type]") === "subscription_cancel" && direct.get("flow_data[subscription_cancel][subscription]") === "sub_123" &&
        direct.get("customer") === "cus_1");
    verifier("Without a valid subscription number, the usual Stripe page opens (with its Cancel button)",
        !simple.has("flow_data[type]") && simple.get("return_url") === "https://x/accueil.html");
}
verifier("In the app, the store's subscriptions page opens when RevenueCat gives no address",
    adresseAbonnementsMagasin("ios").startsWith("https://apps.apple.com/") && adresseAbonnementsMagasin("android").startsWith("https://play.google.com/"));

{
    const serie = FLOWS_DE_BASE.find((f) => f.id === "ashtanga-primary").etapes.map((e) => e.posture);
    verifier("Primary Series: Supta Kurmasana comes right after Tortoise, as in the traditional order",
        serie[serie.indexOf("kurmasana") + 1] === "supta-kurmasana" && trouverPosture("supta-kurmasana").series.includes("Ashtanga Primary Series") &&
        jamaisProposee(trouverPosture("supta-kurmasana")));
}

{
    const soir = PROGRAMMES.find((p) => p.id === "sleep-5");
    verifier("New program “Calm evenings”: 5 calm Hatha evenings, made of our own flows",
        Boolean(soir) && soir.jours.length === 5 &&
        soir.jours.every((jour) => blocsDuJour(jour).every((bloc) => FLOWS_DE_BASE.find((f) => f.id === bloc.flow).style === "hatha")) &&
        adresseJourProgramme(soir, 0) === "seance.html?flow=sleep-deep-rest&tours=1&programme=sleep-5&jour=0");
}

    // Version 41 : le score d'alignement global (« 62 il y a un mois, 78 aujourd'hui »).
    {
        const jour = 24 * 60 * 60 * 1000;
        const maintenant = Date.parse("2027-03-01T12:00:00Z");
        const trace41 = (id, posture, joursAvant, note) => ({ id: "s" + id, posture, date: new Date(maintenant - joursAvant * jour).toISOString(), note, regles: [] });
        const histoire = [
            trace41(1, "virabhadrasana-2", 40, 60), trace41(2, "virabhadrasana-2", 35, 64), trace41(3, "utkatasana", 33, 60),
            trace41(4, "virabhadrasana-2", 5, 80), trace41(5, "virabhadrasana-2", 3, 84), trace41(6, "utkatasana", 1, 70),
        ];
        const score = scoreAlignementAu(histoire, maintenant);
        verifier("Alignment score: the average of each pose's average over 14 days",
            score.score === Math.round((82 + 70) / 2) && score.postures === 2 && score.verifications === 3);
        const progression = progressionAlignement(histoire, maintenant);
        verifier("Alignment score: today vs a month ago, and 12 weeks of bars",
            progression.actuel === 76 && progression.avant === Math.round((62 + 60) / 2) && progression.depuis === "month" &&
            progression.ecart === 15 && progression.semaines.length === 12 && progression.semaines[11] !== null &&
            texteProgressionAlignement(progression) === "61 a month ago, 76 today (+15).");
        const debut = [trace41(7, "utkatasana", 25, 50), trace41(8, "utkatasana", 2, 72)];
        const depuisDebut = progressionAlignement(debut, maintenant);
        verifier("Alignment score: without a month of history, compared with the first checks (older than the 14 days)",
            depuisDebut.avant === 50 && depuisDebut.depuis === "start" &&
            texteProgressionAlignement(depuisDebut) === "50 at your first checks, 72 today (+22).");
        const recent = progressionAlignement([trace41(9, "utkatasana", 3, 50), trace41(10, "utkatasana", 1, 60)], maintenant);
        verifier("Alignment score: too recent to compare, or nothing in the last 14 days",
            recent.avant === null && texteProgressionAlignement(recent) === "Your alignment score today: 55." &&
            progressionAlignement([trace41(11, "utkatasana", 20, 50)], maintenant) === null);
    }

    // Version 41 : « 🎲 Surprise me ».
    {
        const options = { minutes: 20, zone: "hips", style: "hatha", niveau: "Beginner", graine: 12345 };
        const id = idSurprise(options);
        verifier("Surprise me: the address says everything, and is read back safely",
            id === "surprise:20-hips-hatha-b-12345" && JSON.stringify(optionsSurprise(id)) === JSON.stringify(options) &&
            optionsSurprise("surprise:25-hips-hatha-b-1") === null && optionsSurprise("surprise:20-toes-hatha-b-1") === null &&
            optionsSurprise("surprise:20-hips-power-b-1") === null && optionsSurprise("morning-wake-up") === null &&
            optionsSurprise("surprise:20-hips-yin-b-1").style === "yin");
        verifier("Surprise me: the same address always gives the same session",
            JSON.stringify(composerSurprise(options)) === JSON.stringify(composerSurprise({ ...options })) &&
            JSON.stringify(composerSurprise(options).etapes) !== JSON.stringify(composerSurprise({ ...options, graine: 999 }).etapes));
        const toutes = [];
        for (const minutes of OPTIONS_SURPRISE.minutes) {
            for (const style of OPTIONS_SURPRISE.styles) {
                for (const niveau of NIVEAUX) {
                    for (const zone of OPTIONS_SURPRISE.zones) {
                        for (const graine of [1, 77, 4242]) toutes.push({ options: { minutes, zone, style, niveau, graine }, flow: composerSurprise({ minutes, zone, style, niveau, graine }) });
                    }
                }
            }
        }
        verifier("Surprise me: every session lasts about the time chosen (−12 % to +5 %)",
            toutes.every(({ options: o, flow }) => {
                const secondes = secondesSurprise(flow.etapes, o.style);
                return secondes >= o.minutes * 60 * 0.88 && secondes <= o.minutes * 60 * 1.05;
            }));
        verifier("Surprise me: never a High risk or Expert pose, never above the level, never an inversion",
            toutes.every(({ options: o, flow }) => flow.etapes.every((e) => {
                const p = trouverPosture(e.posture);
                return p && !jamaisProposee(p) && convientAuNiveau(p, o.niveau) && (!(p.types || []).includes("Inversion") || p.id === "chien-tete-en-bas");
            })));
        verifier("Surprise me: starts standing (seated in Yin), ends with Savasana, the longest hold; both sides for two-sided poses",
            toutes.every(({ flow }) => {
                const etapes = flow.etapes;
                if (flow.style === "yin" && etapes[0].posture !== "sukhasana") return false;
                const savasana = etapes[etapes.length - 1];
                const droite = etapes.filter((e) => e.note === "Right side").length;
                const gauche = etapes.filter((e) => e.note === "Left side").length;
                return (flow.style === "yin" || etapes[0].posture === "samasthiti") && savasana.posture === "savasana" &&
                    etapes.slice(0, -1).every((e) => (e.respirations || 1) < savasana.respirations) && droite === gauche;
            }));
        verifier("Surprise me: the chosen focus shows up in the floor poses",
            toutes.filter(({ options: o }) => o.zone !== "any").every(({ options: o, flow }) =>
                flow.etapes.some((e) => (trouverPosture(e.posture).zones || []).includes(o.style === "yin" && o.zone === "core" ? "spine" : o.zone))));
        const dos = composerSurprise({ ...options, zone: "any" }, ["dos"]);
        const poignets = composerSurprise({ ...options, style: "vinyasa", niveau: "Intermediate" }, ["poignets"]);
        verifier("Surprise me: the areas to protect (practice profile) are respected, salutations included",
            [[dos, "dos"], [poignets, "poignets"]].every(([flow, zone]) => flow.etapes.every((e) => e.posture === "samasthiti" ||
                e.posture === "savasana" || zonesAMenagerPour(trouverPosture(e.posture), [zone]).length === 0)) &&
            secondesSurprise(poignets.etapes, "vinyasa") >= 20 * 60 * 0.88);
        // 27 décembre 2026 : « 10 min » dure 10 min une fois jouée (temps pour se placer compris).
        const horsTemps = [];
        for (const style of OPTIONS_SURPRISE.styles) for (const minutes of OPTIONS_SURPRISE.minutes)
            for (const niveau of ["Beginner", "Advanced"]) for (const graine of [3, 4242]) {
                const f = composerSurprise({ minutes, zone: "any", style, niveau, graine });
                const reelles = f.etapes.reduce((t, e) => t + dureeEtapeFlow(f, e, RYTHME_AUTO), 0) / 60;
                if (reelles < minutes * 0.9 || reelles > minutes * 1.04) horsTemps.push(style + " " + minutes + " → " + reelles.toFixed(1));
            }
        verifier("Surprise me: the session really lasts the time chosen (10, 20, 30, 60 min, setup time included)" +
            (horsTemps.length ? " (off: " + horsTemps.join(", ") + ")" : ""), horsTemps.length === 0);
        verifier("Surprise me: a style and a title",
            dos.style === "hatha" && composerSurprise(options).titre === "🎲 Surprise: 20-min Hatha · Hips" && styleFlow(dos) === "hatha");
    }

    // Version 42 : le Yin (demande de Kevin).
    {
        const yin = FLOWS_DE_BASE.filter((f) => f.style === "yin");
        verifier("V42 Yin: a third style, 5-second breath, with its own Yin flows",
            STYLES_FLOW.yin.rythme === 5 && yin.length >= 4 && yin.every((f) => f.rythmeConseille === 5 && f.complete && styleFlow(f) === "yin"));
        verifier("V42 Yin: long passive holds on the floor (2 minutes or more, rebounds and the start apart), never standing",
            yin.every((f) => f.etapes.every((e) => {
                const p = trouverPosture(e.posture);
                return p && p.position !== "Standing" && !jamaisProposee(p) &&
                    (e.note === "Rebound" || e.note === "Arrive and settle" || e.posture === "apanasana" || e.respirations >= 24);
            })));
        verifier("V42 Yin: the time is said in minutes and matches the breaths (12 per minute)",
            etapeYin("baddha-konasana-fold", 3, "Butterfly").respiration === "Hold for 3 minutes" &&
            etapeYin("baddha-konasana-fold", 3).respirations === 36 && reboundYin().respiration === "Rest for 30 seconds" &&
            reboundYin().respirations === 6 && etapeYin("savasana", 1).respiration === "Rest for 1 minute" &&
            deuxCotesYin("ashva-sanchalanasana", 3, "Dragon").map((e) => e.note).join() === "Dragon · Right side,Dragon · Left side" &&
            coteEtape(deuxCotesYin("ashva-sanchalanasana", 3, "Dragon")[1]) === "L");
        verifier("V42 Yin: each Yin flow lasts 18 to 40 minutes (rounded up), Savasana the longest hold",
            yin.every((f) => {
                const minutes = dureeFlow(f) / 60;
                const savasana = f.etapes[f.etapes.length - 1];
                return minutes >= 18 && minutes <= 40.5 && savasana.posture === "savasana" &&
                    f.etapes.slice(0, -1).every((e) => e.respirations < savasana.respirations);
            }));
        verifier("V42 Yin: the Holds setting and longer key poses never shorten a Yin flow",
            JSON.stringify(flowAvecReglages(yin[0])) === JSON.stringify(yin[0]));
        const cree = { etapes: [etapeDeBase("balasana", 24), etapeDeBase("paschimottanasana", 30), etapeDeBase("baddha-konasana", 30), etapeDeBase("savasana", 40)] };
        verifier("V42 Yin: a flow someone creates with long floor holds (20 breaths or more) is recognised as Yin",
            styleFlow(cree) === "yin" && styleFlow({ etapes: [etapeDeBase("balasana", 24), etapeDeBase("paschimottanasana", 8), etapeDeBase("savasana", 40)] }) === "hatha");
        const groupes = groupesDeFlows(FLOWS_DE_BASE);
        const enYin = groupes.find((g) => g.id === "yin");
        const conseilles = groupes.find((g) => g.id === "conseilles");
        verifier("V42 Yin: the Yin flows have their own group on Flows (and only there)",
            enYin && enYin.flows.length === yin.length && !conseilles.flows.some((f) => f.style === "yin") &&
            groupes.map((g) => g.id).join() === "conseilles,yin,tradition" &&
            groupesDeFlows(FLOWS_DE_BASE, classerFlowsConseilles(flowsConseillables(FLOWS_DE_BASE), { style: "yin" })).map((g) => g.id).join() === "yin,conseilles,tradition");
        verifier("V42 Yin: Yin can be chosen in the practice profile, and the session advised then prefers Yin",
            QUESTIONS_QUIZ.find((q) => q.id === "style").reponses.some((r) => r.valeur === "yin") &&
            validerReponsesQuiz({ style: "yin" }).style === "yin" &&
            noterFlowPourProfil(yin[0], validerReponsesQuiz({ style: "yin" }), "journee").score >
                noterFlowPourProfil(yin[0], validerReponsesQuiz({ style: "hatha" }), "journee").score);
        const semaineYin = PROGRAMMES.find((p) => p.id === "yin-5");
        verifier("V42 Yin: a 5-day “Yin week” program, made only of Yin flows",
            Boolean(semaineYin) && semaineYin.jours.length === 5 &&
            semaineYin.jours.every((jour) => blocsDuJour(jour).every((bloc) => FLOWS_DE_BASE.find((f) => f.id === bloc.flow).style === "yin")) &&
            adresseJourProgramme(semaineYin, 0) === "seance.html?flow=yin-short&tours=1&programme=yin-5&jour=0");
        verifier("V42: the chosen voice tone wins over the style; automatic follows it",
            tonEffectif("auto", "dynamique") === "dynamique" && tonEffectif("auto", "doux") === "doux" &&
            tonEffectif("doux", "dynamique") === "doux" && tonEffectif("dynamique", "doux") === "dynamique" &&
            tonEffectif("n'importe quoi", "dynamique") === "dynamique" && validerReglageTon(undefined) === "auto");
        verifier("V42 review: welcome counters, programme pill, screen-reader names and Sanskrit details are translated to French",
            traduireFr("Welcome · 2 of 3") === "Bienvenue · 2 sur 3" && traduireFr("Question 1 of 8") === "Question 1 sur 8" &&
            traduireFr("Day 2: Week 1") === "Jour 2 : Semaine 1" && traduireFr("Tadasana (on tiptoes)") === "Tadasana (sur la pointe des pieds)" &&
            traduireFr("Lotus Pose, expert, high risk: see details") === "Lotus, experte, risque élevé : voir la fiche" &&
            traduireFr("Add Goddess Pose (Utkata Konasana)") === "Ajouter Posture de la déesse (Utkata Konasana)" &&
            traduireFr("★ For you") === "★ Pour toi" && traduireFr("Goddess Pose (Utkata Konasana)") === "Goddess Pose (Utkata Konasana)");
        verifier("V42 review: the Yin name of a step comes from its note, never a side or a rebound",
            nomYinEtape({ note: "Butterfly" }) === "Butterfly" && nomYinEtape({ note: "Dragon · Right side" }) === "Dragon" &&
            nomYinEtape({ note: "Right side" }) === null && nomYinEtape({ note: "Rebound" }) === null &&
            nomYinEtape({ note: "Arrive and settle" }) === null && nomYinEtape({}) === null);
        const posturesYin = ["seal", "ankle-stretch", "cat-pulling-tail", "supported-fish", "winged-dragon", "twisted-dragon", "shoelace-fold"];
        verifier("V42 Yin: the 7 new Yin poses exist, each in a family of variations, none high risk or expert",
            posturesYin.every((id) => trouverPosture(id) && FAMILLES_POSTURES.some((f) => f.postures.includes(id)) && !jamaisProposee(trouverPosture(id))));
        verifier("V42 Yin: every new Yin pose is used in a Yin session",
            posturesYin.every((id) => yin.some((f) => f.etapes.some((e) => e.posture === id))));
        const fish = trouverPosture("supported-fish");
        const svgFish = dessinerAvatar(fish.avatar, "femme");
        verifier("V42 Yin: Supported Fish lies on a cushion, drawn under the body and kept during the animation",
            svgFish.querySelector("rect.coussin") !== null && svgFish.querySelector("rect.coussin").nextElementSibling.classList.contains("corps") &&
            melangerPostures(trouverPosture("savasana").avatar, fish.avatar, 0.8).coussin.join() === fish.avatar.coussin.join() &&
            !("coussin" in melangerPostures(fish.avatar, trouverPosture("savasana").avatar, 0.8)) &&
            !("coussin" in completerPoints(fish.avatar)));
        verifier("V42 Yin: the voice uses the soft tone for Yin",
            tonPourStyle(styleFlow(yin[0])) === "doux");
        verifier("V42 Yin: searching a Yin name finds the pose (butterfly, dragon, swan, caterpillar)",
            rechercherPostures(POSTURES, "butterfly").some((p) => p.id === "baddha-konasana") &&
            rechercherPostures(POSTURES, "swan").some((p) => p.id === "sleeping-pigeon") &&
            rechercherPostures(POSTURES, "caterpillar").some((p) => p.id === "paschimottanasana") &&
            rechercherPostures(POSTURES, "dragon").some((p) => p.id === "ashva-sanchalanasana"));
        verifier("V42 Yin: Yin texts are translated into French (minutes, Yin names, surprise title)",
            traduireFr("Hold for 3 minutes") === "Tiens 3 minutes" && traduireFr("Rest for 30 seconds") === "Repos, 30 secondes" &&
            traduireFr("Rest for 1 minute") === "Repos, 1 minute" && traduireFr("Dragon · Right side") === "Dragon · Côté droit" &&
            traduireFr("🎲 Surprise: 20-min Yin · Hips") === "🎲 Surprise : Yin de 20 min · Hanches" && traduireFr("Yin flows (4)") === "Flows Yin (4)" &&
            traduireFr("Sukhasana · Arrive and settle") === "Sukhasana · Arrive et installe-toi" &&
            traduireFr("Eka Pada Rajakapotasana · Sleeping Swan · Left side") === "Eka Pada Rajakapotasana · Cygne endormi · Côté gauche" &&
            traduireFr("🌙 This flow is Yin. " + STYLES_FLOW.yin.texte + " For Hatha, hold the poses for 5 to 10 breaths.").startsWith("🌙 Ce flow est du Yin."));
        const surpriseYin = composerSurprise({ minutes: 30, zone: "hips", style: "yin", niveau: "Beginner", graine: 5 });
        verifier("V42 Yin: Surprise me makes a Yin session: seated then lying, long holds, no standing pose",
            surpriseYin.style === "yin" && surpriseYin.rythmeConseille === 5 && surpriseYin.titre === "🎲 Surprise: 30-min Yin · Hips" &&
            surpriseYin.etapes.every((e) => trouverPosture(e.posture).position !== "Standing") &&
            surpriseYin.etapes.filter((e) => !["sukhasana", "savasana", "supta-matsyendrasana"].includes(e.posture)).every((e) => e.respirations === 36));
    }

    // Version 41 : l'essai gratuit de Premium (credits.js).
    {
        const maintenant = new Date("2027-03-01T10:00:00Z");
        const essai = { solde: 20, premiumJusquAu: "2027-03-06T09:00:00Z", essai: true };
        const dernierJour = { solde: 20, premiumJusquAu: "2027-03-01T18:00:00Z", essai: true };
        const paye = { solde: 20, premiumJusquAu: "2027-04-01T09:00:00Z", essai: false };
        verifier("Free trial: it's Premium, with the days left (the current day counts)",
            estPremium(essai, maintenant) && estEssai(essai, maintenant) && !estEssai(paye, maintenant) &&
            joursEssaiRestants(essai, maintenant) === 5 && joursEssaiRestants(dernierJour, maintenant) === 1 &&
            !estEssai({ ...essai, premiumJusquAu: "2027-02-28T10:00:00Z" }, maintenant));
        verifier("Free trial: the badge and the camera note say so",
            texteCredits(essai, maintenant) === "✦ Free trial · 5 days left" && texteCredits(dernierJour, maintenant) === "✦ Free trial · last day" &&
            texteCredits(paye, maintenant) === "✦ Premium" &&
            noteCoutCamera(true, essai, maintenant) === "📷 Camera coach included in your free trial (5 days left)." &&
            noteCoutCamera(false, null, maintenant).includes(JOURS_ESSAI + " days of Premium"));
        verifier("Free trial: unlimited like Premium, and back to credits when it ends",
            peutPayer({ solde: 0, premiumJusquAu: "2027-03-06T09:00:00Z", essai: true }, "circuit", maintenant) &&
            utilisationsRestantes({ solde: 7, premiumJusquAu: "2027-02-28T09:00:00Z", essai: true }, "camera", maintenant) === 2);
    }

    // Version 41 : « 📺 TV view » : comment partager l'écran selon l'appareil.
    verifier("TV view: the right screen-sharing tip for iPhone, Android, Mac and Chrome",
        conseilPartageEcran("Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X)").includes("Screen Mirroring") &&
        conseilPartageEcran("Mozilla/5.0 (Linux; Android 14)").includes("Cast") &&
        conseilPartageEcran("Mozilla/5.0 (Macintosh; Intel Mac OS X 13_7) Safari/605").includes("AirPlay") &&
        conseilPartageEcran("Mozilla/5.0 (Windows NT 10.0) Chrome/130").includes("Chromecast"));

    // Version 41 : la voix enregistrée (voix-humaine.js).
    {
        verifier("Recorded voice: a text is cut into clean sentences, without the final dot",
            decouperPhrasesVoix("Mountain Pose. Hold for 5 breaths. Stand tall, arms by your sides.").join("|") ===
            "Mountain Pose|Hold for 5 breaths|Stand tall, arms by your sides" &&
            decouperPhrasesVoix("Hold 1.5 times longer.").length === 1 && normaliserPhraseVoix("  Inhale.  ") === "Inhale");
        verifier("Recorded voice: each sentence has a stable 8-character file name",
            /^[0-9a-f]{8}$/.test(cleFichierVoix("Inhale")) && cleFichierVoix("Inhale.") === cleFichierVoix("Inhale") &&
            cleFichierVoix("Inhale") !== cleFichierVoix("Exhale"));
        const catalogue = { langue: "en", format: "m4a", voix: {
            "femme-doux": { [cleFichierVoix("Mountain Pose")]: 1, [cleFichierVoix("Inhale")]: 1, [cleFichierVoix("Close your eyes")]: 1 },
            "femme-dynamique": { [cleFichierVoix("Mountain Pose")]: 1, [cleFichierVoix("Inhale")]: 1 },
            "homme-doux": {}, "homme-dynamique": {} } };
        verifier("Recorded voice: played only if EVERY sentence has its file (never two voices in one announcement)",
            fichiersPourTexte("Mountain Pose. Inhale.", catalogue, "femme").join() ===
            "voix/en/femme-doux/" + cleFichierVoix("Mountain Pose") + ".m4a,voix/en/femme-doux/" + cleFichierVoix("Inhale") + ".m4a" &&
            fichiersPourTexte("Mountain Pose. Exhale.", catalogue, "femme") === null && fichiersPourTexte("", catalogue) === null);
        verifier("Recorded voice: it follows the figure (woman: Sage, man: Ballad), each with its own files",
            catalogueVoixPret(catalogue, "femme") && !catalogueVoixPret(catalogue, "homme") &&
            fichiersPourTexte("Inhale.", catalogue, "homme") === null);
        verifier("V42 recorded voice: the tone follows the style (soft for Hatha, Yin and relaxation; dynamic for Vinyasa and Ashtanga)",
            tonPourStyle("hatha") === "doux" && tonPourStyle("yin") === "doux" && tonPourStyle("vinyasa") === "dynamique" &&
            tonPourStyle("ashtanga") === "dynamique" &&
            fichiersPourTexte("Inhale.", catalogue, "femme", "dynamique")[0] === "voix/en/femme-dynamique/" + cleFichierVoix("Inhale") + ".m4a");
        verifier("V42 recorded voice: a text missing in the dynamic tone is said entirely in the soft tone (relaxation), never mixed",
            fichiersPourTexte("Inhale. Close your eyes.", catalogue, "femme", "dynamique").every((f) => f.startsWith("voix/en/femme-doux/")));
        verifier("Recorded voice: with the empty catalogue, the phone's voice is used as before",
            // (un catalogue vide : le vrai se remplit avec les essais de Kevin)
            !catalogueVoixPret({ langue: "en", format: "m4a", voix: {} }, "femme") &&
            fichiersPourTexte("Inhale.", { langue: "en", format: "m4a", voix: {} }, "homme") === null);
    }

    // Version 41 : YogaVela en français (traduction.js).
    verifier("French: exact texts and texts with numbers are translated, the rest stays as is",
        traduireFr("Today") === "Aujourd'hui" && traduireFr("  Pose Library ") === "Bibliothèque de postures" &&
        traduireFr("⏱︎ 16 min · 35 steps") === "⏱︎ 16 min · 35 étapes" && traduireFr("⏱︎ 5 min · 1 step") === "⏱︎ 5 min · 1 étape" &&
        traduireFr("Step 1 of 35 · 15 s · 10:15 left") === "Étape 1 sur 35 · 15 s · reste 10:15" &&
        traduireFr("Mon, Oct 5: no practice") === "lun. 5 oct. : pas de pratique" &&
        traduireFr("Tree Pose: see details") === "Posture de l'arbre : voir la fiche" &&
        traduireFr("Breathing pace: Calm breath (4 s)") === "Rythme de respiration : Respiration calme (4 s)" &&
        traduireFr("Utkatasana") === "Utkatasana" && !aUneTraductionFr("Stand tall, arms by your sides."));
    verifier("French: every breathing text of the flows (sides, counter poses, key poses)",
        traduireFr("Hold for 8 breaths, Right side") === "Tiens 8 respirations, Côté droit" &&
        traduireFr("Exhale, then 5 breaths") === "Expire, puis 5 respirations" &&
        traduireFr("Rest for 48 breaths") === "Repos, 48 respirations" && traduireFr("Repeat 12 times, Left side") === "Répète 12 fois, Côté gauche" &&
        traduireFr("Hold for 12 breaths · key pose") === "Tiens 12 respirations · posture clé" &&
        traduireFr("Hold for 14 breaths, Counter pose") === "Tiens 14 respirations, Contre-posture" &&
        traduireFr("Inhale, right leg forward") === "Inspire, jambe droite devant" &&
        traduireFr("Hold for 5 breaths, A: hold the big toes") === "Tiens 5 respirations, A : tiens les gros orteils" &&
        traduireFr("Hold for 5 breaths, Something new") === "Hold for 5 breaths, Something new");
    verifier("French typography: a no-break space before : ; ? ! » and after «, so punctuation never starts a line",
        typographieFr("Plus facile : pose les genoux.") === "Plus facile\u00A0: pose les genoux." &&
        typographieFr("Prêt ? « Respire »") === "Prêt\u202F? «\u00A0Respire\u00A0»" &&
        typographieFr("Sans ponctuation") === "Sans ponctuation" && !/[\u00A0\u202F]/.test(traduireFr("Hold for 5 breaths, A: hold the big toes")));
    verifier("French voice: said in French only if every sentence is translated (Sanskrit names stay as they are)",
        texteVoixFr("Utkatasana. Hold for 5 breaths.", new Set(["Utkatasana"])) === "Utkatasana. Tiens 5 respirations." &&
        texteVoixFr("Well done. Your practice is complete.") === "Bravo. Ta pratique est terminée." &&
        texteVoixFr("Chair Pose. Hold for 5 breaths.", new Set(["Utkatasana"])) === "Posture de la chaise. Tiens 5 respirations." &&
        texteVoixFr("Something new. Hold for 5 breaths.") === null);
    verifier("French voice: the most natural French voice is chosen, never a joke voice",
        meilleureVoixFr([{ name: "Thomas", lang: "fr-FR" }, { name: "Amélie (Enhanced)", lang: "fr-CA" }, { name: "Samantha", lang: "en-US" }, { name: "Bulles", lang: "fr-FR" }]).name === "Amélie (Enhanced)" &&
        meilleureVoixFr([{ name: "Samantha", lang: "en-US" }]) === null && langueActuelle() === "en");

// ----- Version 42 : les textes des postures, des flows, des programmes et des faits yoga en français -----
{
    const textes = [];
    for (const p of POSTURES) {
        textes.push(p.nom, p.description);
        for (const cle of ["conseils", "bienfaits", "precautions", "alignementCles", "phases"]) textes.push(...(p[cle] || []));
        for (const regle of p.alignement || []) textes.push(regle.siTropPetit, regle.siTropGrand);
    }
    for (const f of FLOWS_DE_BASE) textes.push(f.titre, f.description);
    for (const programme of PROGRAMMES) textes.push(programme.titre, programme.description, ...programme.jours.map((j) => j.texte));
    for (const info of INFOS_YOGA) textes.push(info.theme, info.texte);
    const manquants = textes.filter((t) => typeof t === "string" && t.trim() && dictionnaireFr(t) === undefined && !aUneTraductionFr(t));
    verifier("V42 French: every pose, flow, program and yoga fact text has a French translation" + (manquants.length ? " (missing: " + manquants.slice(0, 3).join(" | ") + ")" : ""),
        manquants.length === 0);
    const notes = new Set();
    for (const f of FLOWS_DE_BASE) for (const e of f.etapes || []) if (e.note) notes.add(e.note);
    const notesManquantes = [...notes].filter((n) => traduireFr("Hold for 5 breaths, " + n) === "Hold for 5 breaths, " + n);
    verifier("V42 French: every step note of the flows is translated" + (notesManquantes.length ? " (missing: " + notesManquantes.join(" | ") + ")" : ""),
        notesManquantes.length === 0);
    verifier("V42 French: no empty translation, and the Sanskrit names are never changed",
        Object.values(TEXTES_DONNEES_FR).every((t) => typeof t === "string" && t.trim()) &&
        POSTURES.every((p) => !p.sanskrit || traduireFr(p.sanskrit) === p.sanskrit || p.sanskrit === p.nom));
    verifier("V42 French: the data itself stays in English (sides are read from the English notes)",
        trouverPosture("samasthiti").nom === "Equal Standing" && coteEtape({ note: "Right side" }) === "R");
}

// ----- Version 42 : le point habituel rappelé dans Practice, les programmes sur Flows -----
{
    const guerrier2 = trouverPosture("virabhadrasana-2") || POSTURES.find((p) => p.alignement && !p.dynamique);
    const defaut = { message: "Bend the front knee more", fois: 4, sur: 5 };
    const rappel = rappelPointHabituel(guerrier2, { posture: guerrier2.id, respirations: 5 }, { defaut });
    verifier("V42 Practice: the usual point is shown and said once (\"Remember: …\", the coach's own phrase)",
        rappel !== null && rappel.voix === "Remember: bend the front knee more" &&
        rappel.texte.includes(guerrier2.nom) && rappel.texte.includes("4 of your last 5"));
    verifier("V42 Practice: no reminder without a usual point, for a short step or a moving pose",
        rappelPointHabituel(guerrier2, { respirations: 5 }, { defaut: null }) === null &&
        rappelPointHabituel(guerrier2, { respirations: 1 }, { defaut }) === null &&
        rappelPointHabituel(POSTURES.find((p) => p.dynamique), { respirations: 5 }, { defaut }) === null &&
        rappelPointHabituel(null, { respirations: 5 }, { defaut }) === null);
    verifier("V42 Flows: the program cards are drawn by a shared function (Today and Flows)",
        typeof afficherCartesProgrammes === "function");
}

verifier("In the app, recorded voice files come from the website (not packed in the app)", () => {
    const site = "https://yogavela.app/";
    return adresseFichierVoix("voix/en/femme-doux/abc.m4a", true, site) === "https://yogavela.app/voix/en/femme-doux/abc.m4a"
        && adresseFichierVoix("voix/en/femme-doux/abc.m4a", false, site) === "voix/en/femme-doux/abc.m4a"
        && adresseFichierVoix("./voix/en/homme-doux/x.m4a", true, "https://a.app") === "https://a.app/voix/en/homme-doux/x.m4a"
        && adresseFichierVoix("voix/en/x.m4a", true, "") === "voix/en/x.m4a";
});

verifier("Breathe: rounds fit the chosen minutes, the circle grows on inhale and shrinks on exhale, holds keep it still", (() => {
    const carre = trouverExerciceRespiration("carre");
    const calme = trouverExerciceRespiration("coherence");
    const sommeil = trouverExerciceRespiration("4-7-8");
    const debut = etatRespiration(carre, 3, 0);
    const milieuInspire = etatRespiration(carre, 3, 2);
    const retiens = etatRespiration(carre, 3, 5);
    const expire = etatRespiration(carre, 3, 10);
    const attends = etatRespiration(carre, 3, 13);
    return dureeCycleRespiration(carre) === 16 && cyclesRespiration(carre, 3) === 11
        && cyclesRespiration(calme, 5) === 30 && dureeExerciceRespiration(calme, 10) === 600
        && cyclesRespiration(sommeil, 10) === 8 && cyclesRespiration(sommeil, 1) === 3
        && debut.phase === "inspire" && debut.cycle === 1 && debut.taille === 0
        && milieuInspire.taille === 0.5 && retiens.phase === "retiens" && retiens.taille === 1
        && expire.phase === "expire" && Math.abs(expire.taille - 0.5) < 1e-9 && attends.phase === "attends" && attends.taille === 0
        && etatRespiration(carre, 3, 16).cycle === 2 && etatRespiration(carre, 3, 9999).fini
        && trouverExerciceRespiration("inconnu").id === "coherence"
        && seanceRespiration(calme, 300.4).flowId === "breathe-coherence" && seanceRespiration(calme, 300.4).secondes === 300
        && EXERCICES_RESPIRATION.every((e) => e.phases.every(([phase, s]) => TEXTES_PHASES_RESPIRATION[phase] && s > 0 && (phase === "inspire" || phase === "expire" || s <= 7)))
        && PHRASES_VOIX_RESPIRATION.includes(TEXTES_PHASES_RESPIRATION.retiens);
})());

verifier("TV link: 4-digit codes, secret session id, only numbers for the skeleton, messages checked", (() => {
    const codes = [0, 0.0427, 0.5, 0.99999999].map(codeTeleAleatoire);
    const points = [{ x: 0.123456, y: 0.5, visibility: 0.91234 }, { x: 0.2, y: 0.3 }];
    const compact = compacterPointsTele(points);
    const id = identifiantSeanceTele(new Uint8Array(16).fill(171));
    return codes.join(",") === "0000,0427,5000,9999"
        && validerCodeTele(" 04 27 ") === "0427" && validerCodeTele("427") === null && validerCodeTele("12a4") === null
        && canalCodeTele("0427") === "yogavela-tv-0427"
        && id === "ab".repeat(16) && identifiantSeanceValide(id) && !identifiantSeanceValide("1234")
        && canalSeanceTele(id) !== canalCodeTele("0427")
        && JSON.stringify(compact) === "[[0.123,0.5,0.912],[0.2,0.3,1]]"
        && decompacterPointsTele(compact)[0].visibility === 0.912
        && validerMessageTele("squelette", { points: compact })
        && !validerMessageTele("squelette", { points: [[0.1, 0.2, "x"]] })
        && !validerMessageTele("squelette", { points: [[5, 0.2, 1]] })
        && !validerMessageTele("image", { data: "..." })
        && !validerMessageTele("accepte", { seance: "court" }) && validerMessageTele("accepte", { seance: id })
        && !validerMessageTele("voix", { texte: "x".repeat(2000) }) && validerMessageTele("voix", { texte: "Inhale." })
        && !validerMessageTele("etat", { texte: "x".repeat(30000) })
        && peutEnvoyerTele(0, 1000, 1000) && !peutEnvoyerTele(500, 1000, 1000)
        && secondesVoixTele("one two three four five six seven eight nine ten one two three") > 5
        && compacterResultatsTele([{ regle: { mesure: "genou", min: 80, max: 100 }, angle: 120.6, sommet: 25, statut: "a-corriger", message: "long text" }])[0].angle === 121;
})());

verifier("TV link without typing: QR address with the code, code read from the address, account channel", (() => {
    const id = "ab".repeat(16);
    return adresseQrTele("https://yogavela.app/", "0427") === "https://yogavela.app/seance.html?tele=0427"
        && adresseQrTele("https://yogavela.app", "42") === null
        && codeTeleDansAdresse("?tele=0427&flow=x") === "0427" && codeTeleDansAdresse("?tele=abcd") === null
        && codeTeleDansAdresse("") === null
        && canalCompteTele(id) === "yogavela-tv-c-" + id && canalCompteTele("court") === null
        && canalCompteTele(id) !== canalSeanceTele(id)
        && validerMessageTele("prete", {})
        // Le téléphone se souvient des 3 dernières télés (la dernière en premier, sans doublon).
        && canalMemoireTele(id) === "yogavela-tv-m-" + id && canalMemoireTele("x") === null
        && JSON.stringify(ajouterTeleConnue(["1".repeat(32), "2".repeat(32), "3".repeat(32)], "2".repeat(32)))
            === JSON.stringify(["2".repeat(32), "1".repeat(32), "3".repeat(32)])
        && ajouterTeleConnue(["1".repeat(32), "2".repeat(32), "3".repeat(32)], "4".repeat(32)).length === 3
        && ajouterTeleConnue(["abîmée", null], null).length === 0
        && validerMessageTele("accepte", { seance: id, cle: id }) && !validerMessageTele("accepte", { seance: id, cle: "x" });
})());

verifier("QR codes: error correction, format and version bits match the standard, sizes grow with the text", (() => {
    // Exemple connu (version 1-M, « HELLO WORLD ») : les 10 codes de correction attendus.
    const correction = correctionQr([32, 91, 11, 120, 209, 114, 220, 77, 67, 64, 236, 17, 236, 17, 236, 17], 10);
    const court = creerQr("https://yogavela.app/seance.html?tele=1234");
    const long = creerQr("https://yogavela.app/" + "abc".repeat(55));
    // Les trois grands carrés des coins : 7 modules noirs en haut de chacun.
    const coin = (grille, x, y) => [0, 1, 2, 3, 4, 5, 6].every((i) => grille[y][x + i]);
    return correction.join(",") === "196,35,39,119,235,215,231,226,93,23"
        && bitsFormatQr(0).toString(2).padStart(15, "0") === "101010000010010"
        && bitsVersionQr(7).toString(2).padStart(18, "0") === "000111110010010100"
        && versionQrPour(10) === 1 && versionQrPour(300) === null
        && court.length === 29 && long.length === 57
        && coin(court, 0, 0) && coin(court, court.length - 7, 0) && coin(court, 0, court.length - 7)
        && court[court.length - 8][8] === true
        && creerQr("x".repeat(300)) === null
        && cheminSvgQr([[true, false]]) === "M4 4h1v1h-1z";
})());

verifier("Align voice guide: where to stand, get ready with the description, hold, then the tips one by one", (() => {
    const posture = { nom: "Warrior II", description: "Front knee bent over the ankle, arms wide.", conseils: ["Tip one.", "Tip two."] };
    const g = creerGuideAlignement(posture, 0);
    const pas = (temps, visible, autres = {}) => avancerGuideAlignement(g, { temps, visible, voixLibre: true, ...autres });
    const r = [];
    r.push(pas(1, false) === null);                                              // on laisse 2 s
    r.push(pas(2.5, false, { conseilCourt: "Move left" }) === "Move a little to your left.");
    r.push(pas(5, false) === null);                                              // 10 s entre deux
    r.push(pas(13, false) === "Take a few steps back so your whole body is in the picture.");
    r.push(coachPermisParGuide(g) === false);
    r.push(pas(14, true) === "Get ready. Warrior II. Front knee bent over the ankle, arms wide.");
    r.push(pas(16, true) === null);                                              // le temps de s'installer
    const installe = 14 + dureeInstallationGuide(posture);
    r.push(pas(installe, true, { voixLibre: false }) === null);                  // jamais par-dessus une voix
    r.push(pas(installe + 0.1, true) === "Now hold the pose and breathe calmly.");
    r.push(coachPermisParGuide(g) === true);
    r.push(pas(installe + 5, true) === null);
    r.push(pas(installe + 13, true) === "Tip one.");
    r.push(pas(installe + 26, true) === "Tip two.");
    r.push(pas(installe + 39, true) === "Well done. Rest when you're ready.");
    r.push(pas(installe + 60, true) === null);
    // sortie de l'image plus de 4 s : retour au placement, puis on recommence
    pas(installe + 61, false);
    pas(installe + 66, false);
    r.push(g.etape === "placement" && pas(installe + 68.5, false) !== null);
    g.enPause = true;
    r.push(pas(installe + 90, true) === null);
    return r.every(Boolean) && PHRASES_GUIDE_ALIGNEMENT.every((p) => traduireFr(p) !== p);
})());

testsAsynchrones().catch((erreur) => {
    verifier("The online tests ran without crashing (" + erreur.message + ")", false);
}).finally(() => {
    document.getElementById("resume").textContent =
        reussis + " tests passed, " + echoues + " failed.";
});

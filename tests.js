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
verifier("Un angle droit mesure 90°", Math.round(calculerAngle(a, b, c)) === 90);
verifier("Un membre tendu mesure 180°", Math.round(calculerAngle(a, b, { x: 2, y: 0 })) === 180);

// Test 2 : chaque pantin doit réussir sa propre posture.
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

for (const posture of POSTURES) {
    const resultats = verifierPosture(pantinVersPoints(posture.avatar), posture);
    for (const r of resultats) {
        verifier(posture.nomFrancais + " : " + r.regle.mesure + " = " + r.angle + "° (attendu " +
            r.regle.min + " à " + r.regle.max + "°)", r.statut === "ok");
    }
}

document.getElementById("resume").textContent =
    reussis + " tests réussis, " + echoues + " échoués.";

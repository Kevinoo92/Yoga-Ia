// Le lecteur de séance : une posture à la fois, avec un minuteur.
// (La durée d'une respiration, DUREE_RESPIRATION, est maintenant réglée dans flows.js.)

// Les éléments de la page qu'on va modifier.
const titreSeance = document.getElementById("titre-seance");
const choixFlow = document.getElementById("choix-flow");
const scene = document.getElementById("scene");
const texteRespiration = document.getElementById("respiration");
const nomPosture = document.getElementById("nom-posture");
const detailsPosture = document.getElementById("details-posture");
const barreProgression = document.getElementById("progression");
const compteur = document.getElementById("compteur");
const boutonLecture = document.getElementById("bouton-lecture");
const boutonRecommencer = document.getElementById("bouton-recommencer");

// L'« état » du lecteur : tout ce qui change pendant la séance.
let flow = FLOWS_DE_BASE[0];
let indexEtape = 0;          // l'étape en cours (0 = la première)
let tempsRestant = 0;        // secondes restantes pour cette étape
let minuteur = null;         // le minuteur, quand la séance tourne
let pointsActuels = null;    // la position actuelle du pantin
let animation = null;        // l'animation en cours du pantin

// Combien de secondes dure une étape.
function dureeEtape(etape) {
    return (etape.respirations || 1) * DUREE_RESPIRATION;
}

// Fait glisser le pantin de sa position actuelle vers une nouvelle posture.
function animerPantin(avatarCible) {
    if (pointsActuels === null) {
        pointsActuels = avatarCible;
    }
    const depart = pointsActuels;
    const debut = performance.now();
    const duree = 800; // millisecondes

    cancelAnimationFrame(animation);

    function image(maintenant) {
        const t = Math.min(1, (maintenant - debut) / duree);
        // Un mouvement qui démarre et finit en douceur.
        const douceur = t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
        pointsActuels = melangerPostures(depart, avatarCible, douceur);
        scene.replaceChildren(dessinerAvatar(pointsActuels));
        if (t < 1) {
            animation = requestAnimationFrame(image);
        }
    }
    animation = requestAnimationFrame(image);
}

// Affiche l'étape numéro « index ».
function afficherEtape(index) {
    indexEtape = index;
    const etape = flow.etapes[index];
    const posture = trouverPosture(etape.posture);

    texteRespiration.textContent = etape.respiration;
    nomPosture.textContent = posture.nom;
    detailsPosture.textContent = posture.nomSanskrit + (etape.note ? ", " + etape.note : "");
    tempsRestant = dureeEtape(etape);
    animerPantin(posture.avatar);
    mettreAJourCompteur();
}

function mettreAJourCompteur() {
    const total = flow.etapes.length;
    compteur.textContent = "Step " + (indexEtape + 1) + " of " + total +
        " · " + Math.ceil(tempsRestant) + " s";
    // La barre avance au fil des étapes et du temps qui passe.
    const etape = flow.etapes[indexEtape];
    const avancement = (indexEtape + 1 - tempsRestant / dureeEtape(etape)) / total;
    barreProgression.style.width = (avancement * 100) + "%";
}

// Appelée 10 fois par seconde pendant la séance.
function tic() {
    tempsRestant -= 0.1;
    if (tempsRestant > 0) {
        mettreAJourCompteur();
    } else if (indexEtape < flow.etapes.length - 1) {
        afficherEtape(indexEtape + 1);
    } else {
        terminerSeance();
    }
}

function demarrer() {
    minuteur = setInterval(tic, 100);
    boutonLecture.textContent = "Pause";
}

function mettreEnPause() {
    clearInterval(minuteur);
    minuteur = null;
    boutonLecture.textContent = "Resume";
}

function terminerSeance() {
    mettreEnPause();
    tempsRestant = 0;
    mettreAJourCompteur();
    texteRespiration.textContent = "Well done, practice complete!";
    boutonLecture.textContent = "Start";
    indexEtape = -1; // au prochain « Start », on repart du début
}

function choisirFlow(id) {
    mettreEnPause();
    boutonLecture.textContent = "Start";
    flow = trouverFlow(id) || FLOWS_DE_BASE[0];
    choixFlow.value = flow.id;
    titreSeance.textContent = flow.titre;
    afficherEtape(0);
}

// La liste déroulante contient tous les flows, y compris les tiens.
for (const unFlow of tousLesFlows()) {
    const option = document.createElement("option");
    option.value = unFlow.id;
    option.textContent = unFlow.titre;
    choixFlow.append(option);
}
choixFlow.addEventListener("change", () => choisirFlow(choixFlow.value));

// Les clics sur les boutons.
boutonLecture.addEventListener("click", () => {
    if (minuteur !== null) {
        mettreEnPause();
    } else {
        if (indexEtape === -1) {
            afficherEtape(0);
        }
        demarrer();
    }
});

boutonRecommencer.addEventListener("click", () => {
    mettreEnPause();
    boutonLecture.textContent = "Start";
    afficherEtape(0);
});

// Au chargement : le flow demandé dans l'adresse (seance.html?flow=...),
// sinon le premier de la liste.
const parametres = new URLSearchParams(window.location.search);
choisirFlow(parametres.get("flow") || FLOWS_DE_BASE[0].id);

// Le lecteur de séance : une posture à la fois, avec un minuteur.

// Réglage : la durée d'une respiration, en secondes.
const DUREE_RESPIRATION = 2.5;

// Les éléments de la page qu'on va modifier.
const titreSeance = document.getElementById("titre-seance");
const scene = document.getElementById("scene");
const texteRespiration = document.getElementById("respiration");
const nomPosture = document.getElementById("nom-posture");
const detailsPosture = document.getElementById("details-posture");
const barreProgression = document.getElementById("progression");
const compteur = document.getElementById("compteur");
const boutonLecture = document.getElementById("bouton-lecture");
const boutonRecommencer = document.getElementById("bouton-recommencer");
const boutonsSalutation = document.querySelectorAll(".bouton-salutation[data-salutation]");

// L'« état » du lecteur : tout ce qui change pendant la séance.
let salutation = SALUTATIONS.A;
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
    const etape = salutation.etapes[index];
    const posture = trouverPosture(etape.posture);

    texteRespiration.textContent = etape.respiration;
    nomPosture.textContent = posture.nomFrancais;
    detailsPosture.textContent = posture.nomSanskrit + (etape.note ? ", " + etape.note : "");
    tempsRestant = dureeEtape(etape);
    animerPantin(posture.avatar);
    mettreAJourCompteur();
}

function mettreAJourCompteur() {
    const total = salutation.etapes.length;
    compteur.textContent = "Étape " + (indexEtape + 1) + " sur " + total +
        " · " + Math.ceil(tempsRestant) + " s";
    // La barre avance au fil des étapes et du temps qui passe.
    const etape = salutation.etapes[indexEtape];
    const avancement = (indexEtape + 1 - tempsRestant / dureeEtape(etape)) / total;
    barreProgression.style.width = (avancement * 100) + "%";
}

// Appelée 10 fois par seconde pendant la séance.
function tic() {
    tempsRestant -= 0.1;
    if (tempsRestant > 0) {
        mettreAJourCompteur();
    } else if (indexEtape < salutation.etapes.length - 1) {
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
    boutonLecture.textContent = "Reprendre";
}

function terminerSeance() {
    mettreEnPause();
    tempsRestant = 0;
    mettreAJourCompteur();
    texteRespiration.textContent = "Bravo, séance terminée !";
    boutonLecture.textContent = "Démarrer";
    indexEtape = -1; // au prochain « Démarrer », on repart du début
}

function choisirSalutation(lettre) {
    mettreEnPause();
    boutonLecture.textContent = "Démarrer";
    salutation = SALUTATIONS[lettre];
    titreSeance.textContent = salutation.titre;
    for (const bouton of boutonsSalutation) {
        bouton.classList.toggle("actif", bouton.dataset.salutation === lettre);
    }
    afficherEtape(0);
}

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
    boutonLecture.textContent = "Démarrer";
    afficherEtape(0);
});

for (const bouton of boutonsSalutation) {
    bouton.addEventListener("click", () => choisirSalutation(bouton.dataset.salutation));
}

// Au chargement : Salutation A, prête à démarrer.
choisirSalutation("A");

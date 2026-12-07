// Le lecteur de séance : une posture à la fois, avec un minuteur et une voix.
// (La durée d'une respiration, DUREE_RESPIRATION, est réglée dans flows.js.)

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
const boutonVoix = document.getElementById("bouton-voix");
const zoneSuite = document.getElementById("zone-suite");
const apercuSuivant = document.getElementById("apercu-suivant");
const astucesPosture = document.getElementById("astuces-posture");
const zoneVue = document.getElementById("zone-vue");

// Le bouton « Side / Front » : il change la vue de la posture en cours.
const choixVueSeance = creerChoixVue("profil", (vue) => {
    const posture = trouverPosture(flow.etapes[Math.max(0, indexEtape)].posture);
    animerPantin(avatarSelonVue(posture, vue), vue);
});
zoneVue.append(choixVueSeance);
let bandeSuite = null;        // la bande de cartes du carrousel « Up next »

// L'« état » du lecteur : tout ce qui change pendant la séance.
let flow = FLOWS_DE_BASE[0];
let indexEtape = 0;          // l'étape en cours (0 = la première)
let tempsRestant = 0;        // secondes restantes pour cette étape
let minuteur = null;         // le minuteur, quand la séance tourne
let pointsActuels = null;    // la position actuelle du pantin
let animation = null;        // l'animation en cours du pantin
let phaseDynamique = -1;     // pour une posture dynamique : 0 = première forme, 1 = seconde
let vueActuelle = "profil";  // la vue du pantin affiché : "profil" ou "face"

// Combien de secondes dure une étape.
function dureeEtape(etape) {
    return (etape.respirations || 1) * DUREE_RESPIRATION;
}

// Fait glisser le pantin de sa position actuelle vers une nouvelle posture.
// Si la vue change (profil ↔ face), on ne fait pas glisser : passer d'un
// profil à une vue de face donnerait un mouvement bizarre. Le nouveau
// pantin apparaît simplement en fondu.
function animerPantin(avatarCible, vueCible = "profil") {
    if (pointsActuels === null) {
        pointsActuels = avatarCible;
    }
    if (vueCible !== vueActuelle) {
        cancelAnimationFrame(animation);
        vueActuelle = vueCible;
        pointsActuels = avatarCible;
        const dessin = dessinerAvatar(pointsActuels);
        dessin.classList.add("apparition");
        scene.replaceChildren(dessin);
        return;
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
    nomPosture.textContent = posture.nom + " ⓘ";
    nomPosture.setAttribute("aria-label", posture.nom + ": see details");
    phaseDynamique = -1;
    detailsPosture.textContent = posture.nomSanskrit + (etape.note ? " · " + etape.note : "");
    afficherAstuces(posture);
    afficherApercuSuivant(index);
    tempsRestant = dureeEtape(etape);
    // La vue par défaut de la posture, et le bouton « Side / Front » si elle a une vue de face.
    const vue = vueParDefaut(posture);
    // Côté gauche : le pantin se retourne (dessiné en miroir).
    scene.classList.toggle("miroir", coteEtape(etape) === "L");
    animerPantin(avatarSelonVue(posture, vue), vue);
    choixVueSeance.choisir(vue);
    zoneVue.hidden = !aUneVueDeFace(posture) || Boolean(posture.dynamique);
    mettreAJourCompteur();
    mettreAJourSuite();
    // La voix annonce l'étape seulement pendant la séance.
    if (minuteur !== null) {
        parler(texteAnnonce(etape, posture));
    }
}

// Les conseils de la posture, sous son nom.
function afficherAstuces(posture) {
    astucesPosture.replaceChildren(...posture.conseils.map((conseil) => {
        const element = document.createElement("li");
        element.textContent = conseil;
        return element;
    }));
}

// L'aperçu de la posture suivante, dans le coin du lecteur.
function afficherApercuSuivant(index) {
    const suivante = flow.etapes[index + 1];
    const titre = document.createElement("span");
    titre.className = "titre-apercu";
    if (!suivante) {
        titre.textContent = "Last pose";
        apercuSuivant.replaceChildren(titre);
        return;
    }
    const posture = trouverPosture(suivante.posture);
    titre.textContent = "Next";
    const nom = document.createElement("strong");
    nom.textContent = posture.nom;
    apercuSuivant.replaceChildren(titre, dessinerEtape(posture, suivante), nom);
}

// --- La fiche détaillée ---
// Pendant la séance, le chrono se met en pause tant que la fiche est ouverte.
function ouvrirFicheSeance(idPosture) {
    const enCours = minuteur !== null;
    if (enCours) mettreEnPause();
    ouvrirFiche(idPosture, {
        surFermeture: () => {
            if (enCours) demarrer();
        },
    });
}

nomPosture.addEventListener("click", () => ouvrirFicheSeance(flow.etapes[Math.max(0, indexEtape)].posture));
scene.addEventListener("click", () => ouvrirFicheSeance(flow.etapes[Math.max(0, indexEtape)].posture));
function ouvrirFicheSuivante() {
    const suivante = flow.etapes[indexEtape + 1];
    if (suivante) ouvrirFicheSeance(suivante.posture);
}
apercuSuivant.addEventListener("click", ouvrirFicheSuivante);
apercuSuivant.addEventListener("keydown", (evenement) => {
    if (evenement.key === "Enter" || evenement.key === " ") {
        evenement.preventDefault();
        ouvrirFicheSuivante();
    }
});

// --- Le carrousel « Up next » ---

function construireSuite() {
    const cadre = creerCarrousel(flow.etapes);
    bandeSuite = cadre.querySelector(".carrousel");
    // Un clic sur une carte saute à cette étape (la séance continue si elle tourne).
    [...bandeSuite.children].forEach((carte, index) => {
        carte.classList.add("carte-cliquable");
        carte.addEventListener("click", () => {
            afficherEtape(index);
        });
    });
    zoneSuite.replaceChildren(cadre);
}

// Met en avant la carte en cours, grise les étapes passées,
// et fait défiler la bande pour que la carte en cours soit visible.
function mettreAJourSuite() {
    if (bandeSuite === null) return;
    const cartes = [...bandeSuite.children];
    cartes.forEach((carte, index) => {
        const etat = etatEtape(index, indexEtape);
        carte.classList.toggle("passee", etat === "passee");
        carte.classList.toggle("en-cours", etat === "en-cours");
    });
    const carteEnCours = cartes[indexEtape];
    if (carteEnCours) {
        // On ne fait défiler que la bande, pas toute la page.
        bandeSuite.scrollTo({ left: carteEnCours.offsetLeft - bandeSuite.offsetLeft - 8, behavior: "smooth" });
    }
}

// La posture en cours : utilisée par la caméra (seance-camera.js).
function postureEnCours() {
    const etape = flow.etapes[Math.max(0, indexEtape)];
    return trouverPosture(etape.posture);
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

// Une posture dynamique alterne entre ses deux formes au rythme de la
// respiration : une forme à l'inspiration, l'autre à l'expiration
// (chacune dure une demi-respiration).
function mettreAJourDynamique() {
    const etape = flow.etapes[indexEtape];
    const posture = trouverPosture(etape.posture);
    if (!posture.dynamique) return;
    const ecoule = dureeEtape(etape) - tempsRestant;
    const phase = Math.floor(ecoule / (DUREE_RESPIRATION / 2)) % 2;
    if (phase === phaseDynamique) return;
    phaseDynamique = phase;
    animerPantin(phase === 0 ? posture.avatar : posture.avatarB, "profil");
    texteRespiration.textContent = posture.phases[phase];
    parlerSiLibre(posture.phases[phase].replace(":", ","));
}

// Appelée 10 fois par seconde pendant la séance.
function tic() {
    tempsRestant -= 0.1;
    if (tempsRestant > 0) {
        mettreAJourCompteur();
        mettreAJourDynamique();
    } else if (indexEtape < flow.etapes.length - 1) {
        afficherEtape(indexEtape + 1);
    } else {
        terminerSeance();
    }
}

function demarrer() {
    minuteur = setInterval(tic, 100);
    boutonLecture.textContent = "Pause";
    const etape = flow.etapes[indexEtape];
    parler(texteAnnonce(etape, trouverPosture(etape.posture)));
}

function mettreEnPause() {
    arreterVoix();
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
    parler("Well done. Your practice is complete.");
    // On enregistre la séance pour le Dashboard (en ligne si tu es connecté).
    enregistrerSeance({
        flowId: flow.id,
        titre: flow.titre,
        secondes: Math.round(dureeFlow(flow)),
        postures: flow.etapes.map((etape) => etape.posture),
    }).then((resultat) => {
        if (resultat && resultat.enAttente) {
            texteRespiration.textContent = "Well done! You're offline: your session is saved on this device and will sync later.";
        }
        // Le bon moment pour proposer les rappels de pratique (voir rappels.js).
        proposerRappelApresSeance(document.querySelector(".lecteur")).catch(() => { /* pas grave */ });
    }).catch((erreur) => {
        texteRespiration.textContent = "Well done! (Your session couldn't be saved: " + erreur.message + ")";
    });
    indexEtape = -1; // au prochain « Start », on repart du début
}

function choisirFlow(id) {
    mettreEnPause();
    boutonLecture.textContent = "Start";
    flow = listeFlows.find((unFlow) => unFlow.id === id) || FLOWS_DE_BASE[0];
    choixFlow.value = flow.id;
    titreSeance.textContent = flow.titre;
    construireSuite();
    afficherEtape(0);
}

// La liste déroulante contient tous les flows, y compris les tiens
// (qui arrivent d'internet si tu es connecté : voir chargerFlows plus bas).
let listeFlows = FLOWS_DE_BASE;

function remplirChoixFlow() {
    choixFlow.replaceChildren(...listeFlows.map((unFlow) => {
        const option = document.createElement("option");
        option.value = unFlow.id;
        option.textContent = unFlow.titre;
        return option;
    }));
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
    arreterVoix();
    boutonLecture.textContent = "Start";
    afficherEtape(0);
});

// Le bouton de la voix : on l'allume ou on l'éteint.
brancherBoutonsVoix(boutonVoix, document.getElementById("bouton-coaching"));

// Pour la caméra (seance-camera.js) : la séance tourne-t-elle, et quelle est l'étape ?
function seanceEnCours() {
    return minuteur !== null;
}

function etapeEnCours() {
    return { index: indexEtape, etape: flow.etapes[Math.max(0, indexEtape)] };
}

// Au chargement : le flow demandé dans l'adresse (seance.html?flow=...),
// sinon le premier de la liste.
// On affiche tout de suite les flows de base, puis on ajoute les tiens.
const parametres = new URLSearchParams(window.location.search);
remplirChoixFlow();
choisirFlow(parametres.get("flow") || FLOWS_DE_BASE[0].id);

async function chargerFlows() {
    try {
        listeFlows = await tousLesFlows();
    } catch (erreur) {
        listeFlows = FLOWS_DE_BASE;
    }
    const enCours = flow.id;
    remplirChoixFlow();
    // Le flow demandé dans l'adresse est peut-être un des tiens, arrivé seulement maintenant.
    const demande = parametres.get("flow");
    if (demande && demande !== enCours && listeFlows.some((unFlow) => unFlow.id === demande) && minuteur === null) {
        choisirFlow(demande);
    } else {
        choixFlow.value = enCours;
    }
}
chargerFlows();
window.addEventListener("yogia:compte", chargerFlows);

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
// Le texte du bouton de lecture (Start, Pause, Resume) ; data-etat choisit son icône (style.css).
function ecrireBoutonLecture(texte) {
    boutonLecture.textContent = texte;
    boutonLecture.dataset.etat = texte.toLowerCase();
}
const boutonRecommencer = document.getElementById("bouton-recommencer");
const boutonVoix = document.getElementById("bouton-voix");
const zoneSuite = document.getElementById("zone-suite");
const apercuSuivant = document.getElementById("apercu-suivant");
const astucesPosture = document.getElementById("astuces-posture");
const zoneVue = document.getElementById("zone-vue");
const choixTours = document.getElementById("choix-tours");
const contenuEtape = document.getElementById("contenu-etape");
const finSeance = document.getElementById("fin-seance");
const guideRespiration = document.getElementById("guide-respiration");
const boutonPrecedent = document.getElementById("bouton-precedent");
const boutonSuivant = document.getElementById("bouton-suivant");

// Le bouton « Side / Front » : il change la vue de la posture en cours.
const choixVueSeance = creerChoixVue("profil", (vue) => {
    const etape = flow.etapes[Math.max(0, indexEtape)];
    const posture = posturePourCote(trouverPosture(etape.posture), coteEtape(etape));
    animerPantin(avatarSelonVue(posture, vue), vue);
});
zoneVue.append(choixVueSeance);
let bandeSuite = null;        // la bande de cartes du carrousel « Up next »

// L'« état » du lecteur : tout ce qui change pendant la séance.
let flowBase = FLOWS_DE_BASE[0]; // le flow choisi
let tours = 1;                   // combien de fois on l'enchaîne (« rounds »)
let flow = FLOWS_DE_BASE[0];     // le flow joué : flowBase répété « tours » fois
let indexEtape = 0;          // l'étape en cours (0 = la première)
let tempsRestant = 0;        // secondes restantes pour cette étape
let minuteur = null;         // le minuteur, quand la séance tourne
let pointsActuels = null;    // la position actuelle du pantin
let animation = null;        // l'animation en cours du pantin
let phaseDynamique = -1;     // pour une posture dynamique : 0 = première forme, 1 = seconde
let vueActuelle = "profil";  // la vue du pantin affiché : "profil" ou "face"
let secondesPratiquees = 0;  // le temps vraiment pratiqué (version 23 : pour une fin en avance)

// Combien de secondes dure une étape.
function dureeEtape(etape) {
    return dureeEtapeFlow(flowBase, etape);
}

// Version 37 : dans un flow créé, les 5 premières secondes d'une posture tenue servent à
// s'installer. Le cercle de respiration et le coach attendent la fin de ce temps.
function enInstallation() {
    const etape = flow.etapes[indexEtape];
    return Boolean(etape) && minuteur !== null && dureeEtape(etape) - tempsRestant < installationEtape(flowBase, etape);
}

// Même question, avant que le minuteur tourne (reprise d'une séance en pause).
function enInstallationA(etape) {
    return dureeEtape(etape) - tempsRestant < installationEtape(flowBase, etape);
}

let installationAffichee = false;
let texteDetailsNormal = "";
function suivreInstallation() {
    const oui = enInstallation();
    if (oui === installationAffichee) return;
    installationAffichee = oui;
    const etape = flow.etapes[indexEtape];
    if (etape) texteRespiration.textContent = oui ? "Get into the pose" : etape.respiration;
    // 27 décembre 2026 (audit, point 8) : les consignes pour se placer s'affichent aussi à
    // l'écran pendant ce temps (son coupé, malentendants), à la place du nom sanskrit.
    const posture = etape && trouverPosture(etape.posture);
    const decrite = oui && posture && etapeDecrite(flowBase, etape, posture);
    detailsPosture.textContent = decrite ? posture.description : texteDetailsNormal;
    detailsPosture.classList.toggle("consigne-installation", Boolean(decrite));
    guideRespiration.classList.toggle("respire", minuteur !== null && !oui);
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
    // Version 23 : un grand mouvement prend plus de temps qu'un petit (de 0,7 à 1,4 s).
    const duree = dureeTransition(depart, avatarCible);

    cancelAnimationFrame(animation);
    // Avec « réduire les animations » (réglage du téléphone), on passe directement.
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        pointsActuels = avatarCible;
        scene.replaceChildren(dessinerAvatar(pointsActuels));
        return;
    }

    function image(maintenant) {
        const t = Math.min(1, (maintenant - debut) / duree);
        // Un mouvement qui démarre et finit en douceur (courbe « sinus »).
        const douceur = (1 - Math.cos(Math.PI * t)) / 2;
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
    afficherBilan(false);
    noterSeanceEnCours();
    // Sur la dernière étape, ⏭ termine la séance (version 23).
    const derniere = index === flow.etapes.length - 1;
    boutonSuivant.setAttribute("aria-label", derniere ? "Finish the session" : "Next pose");
    boutonSuivant.title = derniere ? "Finish the session (→)" : "Next pose (→)";
    // Le cercle de respiration repart du début (petit = début de l'inspiration).
    guideRespiration.classList.remove("respire");
    void guideRespiration.offsetWidth; // petite astuce : force le navigateur à relancer l'animation
    guideRespiration.classList.toggle("respire", minuteur !== null);

    texteRespiration.textContent = etape.respiration;
    installationAffichee = false;
    nomPosture.textContent = posture.nom + " ⓘ";
    nomPosture.setAttribute("aria-label", posture.nom + ": see details");
    phaseDynamique = -1;
    texteDetailsNormal = posture.nomSanskrit + (etape.note ? " · " + etape.note : "");
    detailsPosture.textContent = texteDetailsNormal;
    detailsPosture.classList.remove("consigne-installation");
    // La mention des postures à risque (version 29), avec la raison.
    const zoneRisque = document.getElementById("risque-posture");
    // Version 31 : les postures expertes ont leur avertissement et une variante plus facile.
    const textesPrudence = [];
    if (estExperte(posture)) {
        const facile = variantesPlusFacilesSures(posture, 1)[0];
        textesPrudence.push("⚠️ Expert: " + AVERTISSEMENT_EXPERT + (facile ? " Easier: " + facile.nom + "." : ""));
    }
    if (estARisque(posture)) {
        textesPrudence.push("⚠️ High risk: " + raisonsRisque(posture).join(" ") + " Skip it unless a teacher has taught it to you.");
    }
    zoneRisque.hidden = textesPrudence.length === 0;
    // Experte seulement : en violet (le rouge reste pour les postures à risque).
    zoneRisque.classList.toggle("prudence-expert", estExperte(posture) && !estARisque(posture));
    zoneRisque.textContent = textesPrudence.join(" ");
    afficherAstuces(posture);
    afficherApercuSuivant(index);
    utiliserRythme(rythmeEtape(flowBase, etape)); // le cercle de respiration suit (version 36)
    tempsRestant = dureeEtape(etape);
    suivreInstallation();
    // La vue par défaut de la posture, et le bouton « Side / Front » si elle a une vue de face.
    const vue = vueParDefaut(posture);
    // Côté gauche : le pantin garde le même sens, mais change de jambe et de bras.
    const postureCote = posturePourCote(posture, coteEtape(etape));
    // Les parties du corps qui travaillent, en pêche sur le pantin.
    marquerZonesTravaillees(scene, posture);
    preparerSavasana(etape, posture);
    animerPantin(avatarSelonVue(postureCote, vue), vue);
    choixVueSeance.choisir(vue);
    zoneVue.hidden = !aUneVueDeFace(posture) || Boolean(posture.dynamique);
    mettreAJourCompteur();
    mettreAJourSuite();
    if (typeof liaisonTele !== "undefined") liaisonTele.signaler();
    // La voix (et la cloche) annoncent l'étape seulement pendant la séance.
    if (minuteur !== null) {
        if (index > 0) sons.nouvelleEtape(etape);
        parler(texteAnnonce(etape, posture, etapeDecrite(flowBase, etape, posture)));
    }
}

// 28 décembre 2026 : ce que la télé reliée affiche (ecran-tele.js). Seulement du texte et
// des nombres : la télé redessine elle-même le personnage.
window.etatPourTele = () => {
    const etape = flow.etapes[Math.max(0, indexEtape)];
    if (!etape) return null;
    const suivante = flow.etapes[indexEtape + 1];
    return {
        mode: "seance",
        titre: flowBase.titre,
        posture: etape.posture,
        cote: coteEtape(etape),
        vue: vueActuelle,
        phase: phaseDynamique,
        details: detailsPosture.textContent,
        respiration: texteRespiration.textContent,
        rythme: DUREE_RESPIRATION,
        compteur: compteur.textContent,
        progression: parseFloat(barreProgression.style.width) || 0,
        enPause: minuteur === null,
        termine: !finSeance.hidden,
        suivante: suivante ? trouverPosture(suivante.posture).nom : "",
        ...etatCameraPourTele(),
    };
};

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
    // Dans un flow Yin, le nom Yin (« Butterfly ») : c'est celui que dit la séance.
    nom.textContent = (styleFlow(flow) === "yin" && nomYinEtape(suivante)) || posture.nom;
    apercuSuivant.replaceChildren(titre, dessinerEtape(posture, suivante), nom);
}

// --- La fiche détaillée ---
// Pendant la séance, le chrono se met en pause tant que la fiche est ouverte.
function ouvrirFicheSeance(idPosture) {
    const enCours = minuteur !== null;
    if (enCours) mettreEnPause();
    ouvrirFiche(idPosture, {
        sansActions: true, // pendant une séance, aucun bouton ne fait quitter la page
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
        // Au clavier aussi (version 30) : Tab, puis Entrée.
        carte.tabIndex = 0;
        carte.setAttribute("role", "button");
        carte.addEventListener("click", () => {
            afficherEtape(index);
        });
        carte.addEventListener("keydown", (evenement) => {
            if (evenement.key !== "Enter" && evenement.key !== " ") return;
            evenement.preventDefault();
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
    if (indexEtape < 0) return;
    const total = flow.etapes.length;
    const etape = flow.etapes[indexEtape];
    // « Round 2 of 3 · Step 14 of 31 · 4 s · 6:12 left »
    const tour = flow.tours > 1 && etape.tour ? "Round " + etape.tour + " of " + flow.tours + " · " : "";
    compteur.textContent = tour + "Step " + (indexEtape + 1) + " of " + total +
        " · " + Math.ceil(tempsRestant) + " s · " +
        formaterChrono(tempsRestantFlow(flow.etapes, indexEtape, tempsRestant, dureeEtape)) + " left";
    // La barre avance au fil des étapes et du temps qui passe.
    const avancement = (indexEtape + 1 - tempsRestant / dureeEtape(etape)) / total;
    barreProgression.style.width = (avancement * 100) + "%";
}

// Une posture dynamique alterne entre ses deux formes au rythme de la
// respiration : une forme à l'inspiration, l'autre à l'expiration
// (chacune dure une demi-respiration).
function mettreAJourDynamique() {
    const etape = flow.etapes[indexEtape];
    const posture = posturePourCote(trouverPosture(etape.posture), coteEtape(etape));
    if (!posture.dynamique) return;
    const ecoule = dureeEtape(etape) - tempsRestant - installationEtape(flowBase, etape);
    if (ecoule < 0) return; // on s'installe encore
    const phase = Math.floor(ecoule / (DUREE_RESPIRATION / 2)) % 2;
    if (phase === phaseDynamique) return;
    phaseDynamique = phase;
    if (typeof liaisonTele !== "undefined") liaisonTele.signaler();
    animerPantin(phase === 0 ? posture.avatar : posture.avatarB, "profil");
    texteRespiration.textContent = posture.phases[phase];
    parlerSiLibre(posture.phases[phase].replace(":", ","));
}

// Appelée 10 fois par seconde pendant la séance.
// Version 30 : on mesure le temps vraiment passé. Dans un onglet en arrière-plan, le
// navigateur n'appelle plus tic() qu'une fois par seconde : compter « 0,1 s » à chaque
// appel ralentissait la séance par dix. (2 s au plus : après une mise en veille du
// téléphone, on reprend là où on en était, au lieu de sauter des postures.)
let dernierTic = 0;

function tic() {
    const maintenant = performance.now();
    const ecoule = Math.min(2, Math.max(0, (maintenant - dernierTic) / 1000));
    dernierTic = maintenant;
    tempsRestant -= ecoule;
    secondesPratiquees += ecoule;
    if (tempsRestant > 0) {
        mettreAJourCompteur();
        suivreInstallation();
        mettreAJourDynamique();
        direPhraseGuidee();
        suivreEcranSavasana();
    } else if (indexEtape < flow.etapes.length - 1) {
        afficherEtape(indexEtape + 1);
    } else {
        terminerSeance();
    }
}

// --- Savasana (la relaxation finale) : musique douce et relaxation guidée (sons.js) ---
let phrasesGuidees = []; // les phrases qui restent à dire pendant ce Savasana

function estSavasana(etape) {
    return Boolean(etape) && etape.posture === "savasana";
}

// L'écran apaisant de Savasana (savasana-ecran.js) : ouvert seulement quand Savasana tourne.
const ecranSavasana = creerEcranSavasana({ surPause: () => mettreEnPause() });

function suivreEcranSavasana() {
    const etape = flow.etapes[indexEtape];
    const actif = minuteur !== null && estSavasana(etape);
    ecranSavasana.suivre(actif, actif ? dureeEtape(etape) - tempsRestant : 0, tempsRestant);
}

// À chaque nouvelle étape : la musique démarre (ou s'arrête), et on prépare les phrases.
function preparerSavasana(etape, posture) {
    const savasana = estSavasana(etape);
    const guidee = sons.savasanaGuidee() || Boolean(flowBase.savasanaGuidee);
    // Version 43 : hors de Savasana, les consignes de placement pendant les longues tenues.
    // Version 43 : une posture décrite dit son nom et ses respirations à la fin de l'installation.
    const installation = installationEtape(flowBase, etape);
    const apresInstallation = etapeDecrite(flowBase, etape, posture)
        ? [{ temps: installation, texte: texteApresInstallation(etape, posture), siLibre: true }] : [];
    phrasesGuidees = savasana ? (guidee ? phrasesSavasanaGuidee(dureeEtape(etape)) : [])
        : [...apresInstallation, ...consignesPendantTenue(etape, posture, dureeEtape(etape), installation)];
    sons.savasana(savasana && minuteur !== null, Boolean(flowBase.savasanaGuidee));
    suivreEcranSavasana();
}

// Pendant la tenue : on dit la phrase dont c'est le moment. Après une pause ou un
// retour en arrière, les phrases déjà passées depuis plus de 3 s sont oubliées.
function direPhraseGuidee() {
    if (phrasesGuidees.length === 0) return;
    const ecoule = dureeEtape(flow.etapes[indexEtape]) - tempsRestant;
    // Une consigne de placement (siLibre) attend que la voix se taise (annonce, coach),
    // jusqu'à 12 s ; jamais dans les 3 dernières secondes de l'étape.
    const oubli = (phrase) => phrase.temps < ecoule - (phrase.siLibre ? 12 : 3) || (phrase.siLibre && tempsRestant < 3);
    while (phrasesGuidees.length > 0 && oubli(phrasesGuidees[0])) phrasesGuidees.shift();
    if (phrasesGuidees.length > 0 && ecoule >= phrasesGuidees[0].temps) {
        if (phrasesGuidees[0].siLibre && voixOccupee()) return;
        parler(phrasesGuidees.shift().texte);
    }
}

function demarrer() {
    clearInterval(minuteur); // jamais deux minuteurs à la fois
    dernierTic = performance.now();
    minuteur = setInterval(tic, 100);
    ecrireBoutonLecture("Pause");
    sons.demarrer();
    const etape = flow.etapes[indexEtape];
    sons.savasana(estSavasana(etape), Boolean(flowBase.savasanaGuidee));
    // Reprise pendant l'installation : les consignes ; après : le nom et les respirations.
    const posture = trouverPosture(etape.posture);
    const decrite = etapeDecrite(flowBase, etape, posture);
    if (decrite && !enInstallationA(etape)) {
        const texte = texteApresInstallation(etape, posture);
        phrasesGuidees = phrasesGuidees.filter((phrase) => phrase.texte !== texte);
        parler(texte);
    } else {
        parler(texteAnnonce(etape, posture, decrite));
    }
    entrerEnPratique(true);
    installationAffichee = false;
    suivreInstallation();
    suivreEcranSavasana();
    if (typeof liaisonTele !== "undefined") liaisonTele.signaler();
}

function mettreEnPause() {
    arreterVoix();
    sons.arreter();
    clearInterval(minuteur);
    minuteur = null;
    ecrireBoutonLecture("Resume");
    entrerEnPratique(false);
    suivreInstallation();
    ecranSavasana.cacher();
    if (typeof liaisonTele !== "undefined") liaisonTele.signaler();
}

// --- Pendant la pratique : l'écran reste allumé, et le mode « focus » sur téléphone ---
// « Wake Lock » demande au navigateur de ne pas éteindre l'écran : pendant une tenue
// de 10 respirations, on ne touche pas le téléphone, et il se mettrait en veille.
let verrouEcran = null;

async function garderEcranAllume(oui) {
    try {
        if (oui && !verrouEcran && "wakeLock" in navigator && document.visibilityState === "visible") {
            verrouEcran = await navigator.wakeLock.request("screen");
            verrouEcran.addEventListener("release", () => { verrouEcran = null; });
        } else if (!oui && verrouEcran) {
            await verrouEcran.release();
            verrouEcran = null;
        }
    } catch (erreur) {
        // Batterie faible ou navigateur trop ancien : l'écran pourra s'éteindre, tant pis.
        verrouEcran = null;
    }
}

// Le navigateur relâche le verrou quand on change d'onglet : on le redemande au retour.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && minuteur !== null) garderEcranAllume(true);
});

// En pratique : le cercle de respiration tourne, l'écran reste allumé, et sur téléphone
// la page passe en mode « focus » (sans bannière ni onglets, un grand pantin).
function entrerEnPratique(oui) {
    garderEcranAllume(oui);
    guideRespiration.classList.toggle("respire", oui);
    const avant = document.body.classList.contains("seance-active");
    document.body.classList.toggle("seance-active", oui);
    // Version 39 : tout en haut de la page (et non du lecteur), sinon « Next » passait sous
    // l'encoche de l'iPhone. Pareil quand le téléphone est couché.
    if (oui && !avant && window.matchMedia("(max-width: 700px), (max-height: 500px) and (pointer: coarse)").matches) {
        window.scrollTo({ top: 0, behavior: "instant" });
    }
}

// --- Les boutons ⏮ ⏭ : la posture précédente ou suivante ---
function sauterEtape(decalage) {
    // Version 23 (revue mobile) : ⏭ sur la dernière étape d'une séance commencée = « Finish ».
    if (decalage > 0 && indexEtape === flow.etapes.length - 1 && secondesPratiquees > 0) {
        arreterVoix();
        terminerSeance();
        return;
    }
    const depart = indexEtape < 0 ? (decalage > 0 ? -1 : flow.etapes.length) : indexEtape;
    const cible = Math.max(0, Math.min(flow.etapes.length - 1, depart + decalage));
    if (cible === indexEtape) return;
    arreterVoix();
    if (indexEtape < 0 && minuteur === null) ecrireBoutonLecture("Start");
    afficherEtape(cible);
}
boutonPrecedent.addEventListener("click", () => sauterEtape(-1));
boutonSuivant.addEventListener("click", () => sauterEtape(1));

// Au clavier (ordinateur) : Espace = lecture / pause, flèches = posture précédente / suivante.
document.addEventListener("keydown", (evenement) => {
    if (evenement.target.closest("input, select, textarea, dialog, .liste-panneau, .carrousel") || document.querySelector("dialog[open]") ||
        evenement.altKey || evenement.ctrlKey || evenement.metaKey) return;
    // Version 30 : juste après un clic sur Start, le bouton garde le « focus » : les flèches
    // marchent quand même. Espace, lui, appuie déjà sur le bouton choisi.
    if (evenement.key === " ") {
        if (evenement.target.closest("button, a, summary, [role=button]")) return;
        evenement.preventDefault();
        boutonLecture.click();
    } else if (evenement.key === "ArrowRight") {
        sauterEtape(1);
    } else if (evenement.key === "ArrowLeft") {
        sauterEtape(-1);
    }
});

// « seance.html?flow=…&programme=back-5&jour=2 » : une séance d'un programme
// (page Today). À la fin, on note ce jour comme fait, sur cet appareil.
function noterJourDeProgramme(bilan) {
    const parametres = new URLSearchParams(window.location.search);
    const cle = cleUtilisateur("iaYoga.programmes");
    const donnees = lireStockage(cle, null) || {};
    // Le plan « Your first 2 weeks » (version 21) est gardé avec les programmes.
    const programme = trouverProgramme(parametres.get("programme") || "", donnees.plan || null);
    const jour = Number(parametres.get("jour"));
    if (!programme || !Number.isInteger(jour) || !programme.jours[jour]) return;
    if (idSeanceDuJour(programme.jours[jour]) !== flowBase.id) return; // la personne a changé de flow
    const suivis = donnees.suivis || {};
    suivis[programme.id] = marquerJourProgramme(suivis[programme.id] || null, jour, new Date());
    ecrireStockage(cle, { ...donnees, actif: programme.id, suivis });
    const etat = etatProgramme(programme, suivis[programme.id], new Date());
    bilan.ajouter(etat.termine
        ? "🎉 You finished the program “" + programme.titre + "”!"
        : "✓ Day " + (jour + 1) + " of " + etat.total + " of “" + programme.titre + "” done. See you tomorrow.");
}

// Où on en est, pour « ▶ Continue » sur Today (version 23) : seulement une séance commencée.
function noterSeanceEnCours() {
    if (secondesPratiquees <= 0 || indexEtape < 1) return;
    // Le jour de programme (s'il y en a un) et le temps déjà pratiqué sont gardés aussi (version 30).
    const parametres = new URLSearchParams(window.location.search);
    const programme = parametres.get("programme");
    ecrireStockage(cleUtilisateur(CLE_SEANCE_EN_COURS), {
        ...(programme && parametres.get("flow") === flowBase.id ? { programme, jour: Number(parametres.get("jour")) } : {}),
        secondes: Math.round(secondesPratiquees),
        flow: flowBase.id, titre: flowBase.titre, tours, index: indexEtape,
        total: flow.etapes.length, date: new Date().toISOString(),
    });
}

function oublierSeanceEnCours() {
    ecrireStockage(cleUtilisateur(CLE_SEANCE_EN_COURS), null);
}

// On ne compte que le temps vraiment pratiqué (et rien sous une minute). Version 30 : même
// si on laisse finir la dernière posture : sauter presque tout un flow comptait sa durée entière.
async function terminerSeance() {
    mettreEnPause();
    tempsRestant = 0;
    mettreAJourCompteur();
    barreProgression.style.width = "100%";
    ecrireBoutonLecture("Start");
    sons.fin();
    parler("Well done. Your practice is complete.");
    indexEtape = -1; // au prochain « Start », on repart du début
    const seance = {
        flowId: flowBase.id,
        titre: flowBase.titre + (tours > 1 ? " × " + tours : ""),
        secondes: Math.round(secondesPratiquees),
        postures: flow.etapes.map((etape) => etape.posture),
    };
    secondesPratiquees = 0;
    oublierSeanceEnCours();
    // Les séances d'avant, pour fêter la série et les nouveaux badges.
    const avant = await lireSeances().catch(() => null);
    const bilan = construireBilan(seance);
    afficherBilan(true);
    if (seance.secondes < 60) {
        bilan.message("Sessions shorter than a minute aren't added to your progress.");
        return;
    }
    noterJourDeProgramme(bilan);
    // On enregistre la séance pour la page Progress (en ligne si tu es connecté).
    try {
        const resultat = await enregistrerSeance(seance);
        if (resultat && resultat.enAttente) {
            bilan.message("You're offline: your session is saved on this device and will sync later.");
        }
        if (avant) bilan.recompenses(avant, [...avant, { ...seance, date: new Date().toISOString() }]);
        // Version 41 : dans l'appli, si la personne l'a allumé (sante.js).
        if (typeof enregistrerDansSante === "function") enregistrerDansSante(seance).catch(() => { /* pas grave */ });
        // Le bon moment pour proposer les rappels de pratique (voir rappels.js).
        proposerRappelApresSeance(bilan.dernier).catch(() => { /* pas grave */ });
    } catch (erreur) {
        bilan.message("Your session couldn't be saved. " + traduireErreur(erreur));
    }
}

// Montre (ou cache) le bilan à la place de l'étape en cours.
function afficherBilan(visible) {
    finSeance.hidden = !visible;
    contenuEtape.hidden = visible;
    document.body.classList.toggle("seance-terminee", visible);
}

// Le bilan de fin de séance : une petite fête, le temps, les postures, la série,
// les badges gagnés, « How do you feel? », puis « Practice again » et « Back to flows ».
function construireBilan(seance) {
    const element = (balise, classe, texte) => {
        const e = document.createElement(balise);
        if (classe) e.className = classe;
        if (texte !== undefined) e.textContent = texte;
        return e;
    };
    const fete = element("p", "fete-fin", "🎉");
    fete.setAttribute("aria-hidden", "true");
    const titre = element("h2", "", "Well done!");
    const sousTitre = element("p", "compteur", seance.titre + " is complete.");
    const chiffres = element("div", "chiffres-fin");
    // Moins d'une minute : « <1 », car la séance n'est alors pas comptée (version 30).
    const minutes = seance.secondes < 60 ? "<1" : Math.round(seance.secondes / 60);
    const differentes = new Set(seance.postures).size;
    for (const [valeur, libelle] of [[minutes, minutes === 1 || minutes === "<1" ? "minute" : "minutes"], [differentes, differentes === 1 ? "pose" : "poses"]]) {
        const tuile = element("div", "chiffre-fin");
        tuile.append(element("strong", "", String(valeur)), element("span", "", libelle));
        chiffres.append(tuile);
    }
    const message = element("p", "compteur message-fin");
    message.hidden = true;
    const recompenses = element("div", "recompenses-fin");

    // « How do you feel? » : gardé seulement sur cet appareil.
    const ressenti = element("div", "ressenti-fin");
    const question = element("p", "", "How do you feel?");
    const choix = element("div", "choix-ressenti");
    for (const humeur of HUMEURS) {
        const bouton = element("button", "bouton-secondaire bouton-ressenti");
        bouton.type = "button";
        bouton.setAttribute("aria-pressed", "false");
        bouton.append(element("span", "icone-ressenti", humeur.icone), document.createTextNode(humeur.texte));
        bouton.addEventListener("click", () => {
            enregistrerHumeur(seance.flowId, humeur.id);
            choix.querySelectorAll("button").forEach((b) => b.setAttribute("aria-pressed", String(b === bouton)));
            question.textContent = "Thank you. Noted on your Progress page.";
        });
        choix.append(bouton);
    }
    ressenti.append(question, choix);

    const boutons = element("div", "boutons-fin");
    const encore = element("button", "bouton-principal", "↻ Practice again");
    encore.type = "button";
    encore.addEventListener("click", () => {
        afficherEtape(0);
        demarrer();
    });
    const retour = element("a", "bouton-secondaire", "Back to flows");
    retour.href = "flow.html";
    const progres = element("a", "lien-bouton", "See my progress →");
    progres.href = "dashboard.html";
    boutons.append(encore, retour, progres);

    finSeance.replaceChildren(fete, titre, sousTitre, chiffres, message, recompenses, ressenti, boutons);
    return {
        dernier: boutons,
        message(texte) {
            message.hidden = false;
            message.textContent = texte;
        },
        // Une ligne de plus dans les récompenses (par exemple, un jour de programme fait).
        ajouter(texte) {
            recompenses.append(element("p", "serie-fin", texte));
        },
        // La série et les nouveaux badges, une fois la séance enregistrée.
        recompenses(seancesAvant, seancesApres) {
            const serie = serieActuelle(seancesApres, new Date());
            if (serie >= 2) recompenses.append(element("p", "serie-fin", "🔥 " + serie + " days in a row"));
            for (const badge of nouveauxBadges(seancesAvant, seancesApres)) {
                const carte = element("p", "badge-fin");
                carte.append(element("span", "icone-badge", badge.icone), element("strong", "", "New badge: " + badge.titre));
                recompenses.append(carte);
            }
        },
    };
}

// Le ressenti est gardé dans ce navigateur (jamais envoyé en ligne), pour la page Progress.
const CLE_HUMEURS = "iaYoga.humeurs";

function enregistrerHumeur(flowId, humeur) {
    const cle = cleUtilisateur(CLE_HUMEURS);
    const liste = lireStockage(cle, []).filter((h) => Date.now() - new Date(h.date).getTime() > 60 * 1000 || h.flowId !== flowId);
    liste.push({ date: new Date().toISOString(), flowId, humeur });
    ecrireStockage(cle, liste.slice(-200)); // on garde les 200 derniers, pas plus
}

function choisirFlow(id, nombreTours = tours) {
    mettreEnPause();
    ecrireBoutonLecture("Start");
    flowBase = flowsDisponibles().find((unFlow) => unFlow.id === id) || FLOWS_DE_BASE[0];
    tours = Math.max(1, Math.min(10, Math.round(Number(nombreTours)) || 1)); // comme repeterFlow
    // Version 23 : les tenues choisies dans « Holds » (ou le flow tel qu'il est écrit).
    flow = flowAvecReglages(repeterFlow(flowBase, tours));
    // Le rythme : celui conseillé par le flow (Ashtanga : 8 s), sinon le réglage gardé,
    // ou en « Auto » celui du style du flow (Vinyasa 2,5 s, Hatha 4 s).
    utiliserRythme(rythmeDuFlow(flowBase));
    afficherChoixRythme(flowBase.rythmeConseille || lireReglageRythme());
    afficherStyleSeance();
    choixFlow.value = flowBase.id;
    choixTours.value = String(tours);
    titreSeance.textContent = flowBase.titre;
    titreChoixFlow.textContent = flowBase.titre;
    construireSuite();
    // « &etape=6 » (« ▶ Continue » de Today) : on reprend à cette étape, une seule fois.
    const demande = parametresPage.get("flow") || (flowPosture && flowPosture.id);
    const reprise = etapeDemandee !== null && flowBase.id === demande ? etapeDemandee : 0;
    if (reprise > 0 && reprise < flow.etapes.length) {
        etapeDemandee = null;
        // La séance compte comme commencée, avec le temps déjà pratiqué (version 30).
        const sauvegarde = seanceAReprendre(lireStockage(cleUtilisateur(CLE_SEANCE_EN_COURS), null));
        secondesPratiquees = Math.max(0.1, sauvegarde && sauvegarde.flow === flowBase.id ? Number(sauvegarde.secondes) || 0 : 0);
        ecrireBoutonLecture("Resume");
        afficherEtape(reprise);
        return;
    }
    afficherEtape(0);
}

// La liste déroulante contient tous les flows, y compris les tiens
// (qui arrivent d'internet si tu es connecté : voir chargerFlows plus bas).
let listeFlows = FLOWS_DE_BASE;

// « seance.html?posture=vrksasana » (bouton « ▶ Practice this pose » de la fiche) :
// un petit flow pour cette seule posture, en tête de la liste.
const parametresPage = new URLSearchParams(window.location.search);
// L'étape où reprendre (version 23), comptée à partir de 0 ; null sinon.
let etapeDemandee = Number(parametresPage.get("etape")) > 1 ? Math.floor(Number(parametresPage.get("etape"))) - 1 : null;
const postureSeule = trouverPosture(parametresPage.get("posture") || "");
const flowPosture = postureSeule ? flowPourPosture(postureSeule) : null;

// « seance.html?flow=seance:morning-wake-upx1+evening-unwindx1 » (version 21) :
// plusieurs flows à la suite, pour une séance de 30 min, 1 h… (Today, programmes).
const blocsDemandes = blocsDeSeanceComposee(parametresPage.get("flow"));
const flowCompose = blocsDemandes
    ? combinerFlows(blocsDemandes.map((bloc) => ({ flow: FLOWS_DE_BASE.find((f) => f.id === bloc.flow), tours: bloc.tours })))
    : null;

// « seance.html?flow=surprise:20-hips-hatha-b-12345 » (version 41, « 🎲 Surprise me ») : la même
// adresse donne toujours la même séance (surprise-regles.js), avec les zones à ménager du profil.
const optionsDemandees = typeof optionsSurprise === "function" ? optionsSurprise(parametresPage.get("flow")) : null;
const flowSurprise = optionsDemandees
    ? composerSurprise(optionsDemandees, validerReponsesQuiz(lireQuiz()).zones)
    : null;

function flowsDisponibles() {
    const enTete = [flowPosture, flowCompose, flowSurprise].filter(Boolean);
    return [...enTete, ...listeFlows];
}

function remplirChoixFlow() {
    choixFlow.replaceChildren(...flowsDisponibles().map((unFlow) => {
        const option = document.createElement("option");
        option.value = unFlow.id;
        option.textContent = unFlow.titre;
        return option;
    }));
}
choixFlow.addEventListener("change", () => choisirFlow(choixFlow.value));

// --- Le choix du flow, avec un aperçu (version 23, idée de Kevin) ---
// Comme la page Flows, en plus petit : chaque flow avec son niveau, son style,
// sa durée et ses premières postures. Un clic le choisit.
const boutonChoixFlow = document.getElementById("bouton-choix-flow");
const titreChoixFlow = document.getElementById("titre-choix-flow");

function creerCarteChoixFlow(unFlow, fenetre) {
    const carte = document.createElement("button");
    carte.type = "button";
    carte.className = "carte-choix-flow";
    const actuel = flowBase && unFlow.id === flowBase.id;
    carte.classList.toggle("actuel", actuel);
    if (actuel) carte.setAttribute("aria-current", "true");

    const haut = document.createElement("span");
    haut.className = "haut-carte-choix";
    const titre = document.createElement("span");
    titre.className = "titre-carte-choix";
    titre.textContent = (actuel ? "✓ " : "") + unFlow.titre;
    const infos = document.createElement("span");
    infos.className = "infos-carte-choix";
    const style = STYLES_FLOW[styleFlow(unFlow)];
    const minutes = Math.max(1, Math.round(dureePratique(unFlow) / 60));
    infos.textContent = resumeFlow(unFlow).niveau + " · " + style.icone + " " + style.nom + " · " + minutes + " min";
    haut.append(titre, infos);

    // Les premières postures, en petit
    // Sur téléphone, 5 petites postures (sinon le « +N » sortait de la carte).
    const bande = creerBandeApercu(unFlow, window.matchMedia("(max-width: 700px)").matches ? 5 : 8);
    carte.append(haut, bande);
    if (unFlow.description) {
        const description = document.createElement("span");
        description.className = "description-carte-choix";
        description.textContent = unFlow.description;
        carte.append(description);
    }
    carte.addEventListener("click", () => {
        fenetre.close();
        if (!actuel) choisirFlow(unFlow.id, 1);
    });
    return carte;
}

function ouvrirChoixFlows() {
    const fenetre = document.createElement("dialog");
    fenetre.className = "fenetre fenetre-choix-flows";
    fenetre.setAttribute("aria-labelledby", "titre-choix-flows");
    const fermer = document.createElement("button");
    fermer.type = "button";
    fermer.className = "bouton-fermer";
    fermer.textContent = "✕";
    fermer.setAttribute("aria-label", "Close");
    fermer.addEventListener("click", () => fenetre.close());
    const titre = document.createElement("h2");
    titre.id = "titre-choix-flows";
    titre.textContent = "Choose a flow";
    fenetre.append(fermer, titre);

    // En tête : la posture seule ou la séance composée demandée par l'adresse.
    const enTete = flowsDisponibles().filter((unFlow) => !listeFlows.includes(unFlow));
    const groupes = [
        ...(enTete.length ? [{ titre: "This session", texte: "", flows: enTete }] : []),
        ...groupesDeFlows(listeFlows, classerFlowsConseilles(flowsConseillables(listeFlows), lireQuiz())),
    ];
    for (const groupe of groupes) {
        const titreGroupe = document.createElement("h3");
        titreGroupe.className = "titre-groupe-choix";
        titreGroupe.textContent = groupe.titre;
        const grille = document.createElement("div");
        grille.className = "grille-choix-flows";
        grille.append(...groupe.flows.map((unFlow) => creerCarteChoixFlow(unFlow, fenetre)));
        fenetre.append(titreGroupe, grille);
    }
    // Un clic sur le fond grisé ferme la fenêtre.
    fenetre.addEventListener("click", (evenement) => {
        const cadre = fenetre.getBoundingClientRect();
        const dehors = evenement.clientX < cadre.left || evenement.clientX > cadre.right ||
            evenement.clientY < cadre.top || evenement.clientY > cadre.bottom;
        if (evenement.target === fenetre && dehors) fenetre.close();
    });
    fenetre.addEventListener("close", () => {
        fenetre.remove();
        boutonChoixFlow.focus();
    });
    document.body.append(fenetre);
    fenetre.showModal();
    // On fait voir le flow en cours.
    fenetre.querySelector(".carte-choix-flow.actuel")?.scrollIntoView({ block: "center" });
}
boutonChoixFlow.addEventListener("click", ouvrirChoixFlows);
choixTours.addEventListener("change", () => choisirFlow(flowBase.id, choixTours.value));

// Le rythme de la respiration (version 19) : on reste sur la même étape, en pause.
// Version 21 : « Auto » (par défaut) suit le style du flow.
const choixRythme = document.getElementById("choix-rythme");
const optionAuto = document.createElement("option");
optionAuto.value = RYTHME_AUTO;
// Version 23 : « Your own pace… » ouvre une petite fenêtre pour choisir son rythme ;
// le rythme choisi apparaît ensuite dans la liste (« Custom: 6 s »).
const optionPerso = document.createElement("option");
const optionChoisir = document.createElement("option");
optionChoisir.value = "choisir";
optionChoisir.textContent = "Custom…";
choixRythme.replaceChildren(optionAuto, ...RYTHMES_RESPIRATION.map((rythme) => {
    const option = document.createElement("option");
    option.value = String(rythme.secondes);
    option.textContent = rythme.texte;
    return option;
}), optionChoisir);

// La liste montre le réglage (ou le rythme conseillé du flow) ; « Auto » dit quel
// rythme il donne pour ce flow.
function afficherChoixRythme(valeur) {
    const auto = rythmeDuFlow(flowBase, RYTHME_AUTO);
    optionAuto.textContent = flowBase.rythmeConseille
        ? "Auto: recommended for this flow (" + auto + " s)"
        : "Auto: " + STYLES_FLOW[styleFlow(flowBase)].nom + " breath (" + auto + " s" +
            // Un flow créé par la personne : les postures tenues respirent plus calmement.
            (flow.etapes.some((e) => rythmeEtape(flowBase, e, RYTHME_AUTO) !== auto) ? ", holds " + STYLES_FLOW.hatha.rythme + " s" : "") + ")";
    // Un rythme personnel : sa propre ligne, juste avant « Your own pace… ».
    const secondes = valeur === RYTHME_AUTO ? null : Number(valeur);
    if (rythmePersonnel(secondes)) {
        optionPerso.value = String(secondes);
        optionPerso.textContent = "Custom: " + secondes + " s";
        choixRythme.insertBefore(optionPerso, optionChoisir);
    } else {
        optionPerso.remove();
    }
    choixRythme.value = String(valeur);
}

// La petite fenêtre « Your breathing pace » : un curseur de 2 à 10 s.
function ouvrirRythmePersonnel() {
    const actuel = DUREE_RESPIRATION;
    const fenetre = document.createElement("dialog");
    fenetre.className = "fenetre fenetre-rythme";
    fenetre.setAttribute("aria-labelledby", "titre-rythme");
    const titre = document.createElement("h2");
    titre.id = "titre-rythme";
    titre.textContent = "Custom breathing pace";
    const aide = document.createElement("p");
    aide.className = "compteur";
    aide.textContent = "How long one breath lasts (in and out). Slower is calmer; try it with the breathing circle.";
    const curseur = document.createElement("input");
    curseur.type = "range";
    curseur.min = String(RYTHME_MIN);
    curseur.max = String(RYTHME_MAX);
    curseur.step = "0.5";
    curseur.value = String(actuel);
    curseur.className = "curseur-rythme";
    curseur.setAttribute("aria-label", "Seconds per breath");
    const valeur = document.createElement("p");
    valeur.className = "valeur-rythme";
    valeur.setAttribute("aria-live", "polite");
    const montrer = () => { valeur.textContent = texteRythme(Number(curseur.value)); };
    curseur.addEventListener("input", montrer);
    montrer();
    const boutons = document.createElement("div");
    boutons.className = "boutons-fenetre";
    const annuler = document.createElement("button");
    annuler.type = "button";
    annuler.className = "bouton-secondaire";
    annuler.textContent = "Cancel";
    const valider = document.createElement("button");
    valider.type = "button";
    valider.className = "bouton-principal";
    valider.textContent = "Use this pace";
    // On termine une seule fois : avec un rythme choisi, ou annulé (Cancel, Échap).
    let termine = false;
    function terminer(choisi) {
        if (termine) return;
        termine = true;
        if (fenetre.open) fenetre.close();
        fenetre.remove();
        if (choisi === null) {
            // Annulé : la liste revient sur le réglage d'avant.
            const reglage = lireReglageRythme();
            afficherChoixRythme(flowBase.rythmeConseille && reglage === RYTHME_AUTO ? flowBase.rythmeConseille : reglage);
        } else {
            appliquerChoixRythme(choisi);
        }
    }
    annuler.addEventListener("click", () => terminer(null));
    valider.addEventListener("click", () => terminer(Number(curseur.value)));
    boutons.append(annuler, valider);
    fenetre.append(titre, aide, curseur, valeur, boutons);
    fenetre.addEventListener("close", () => terminer(null));
    document.body.append(fenetre);
    fenetre.showModal();
    curseur.focus();
}

// Après un changement de réglage : on reste sur la même étape, en pause. Version 30 : si le
// bilan de fin est affiché, on le laisse (il n'y a plus d'étape en cours : la page plantait).
function revenirALEtape() {
    if (indexEtape < 0) {
        ecrireBoutonLecture("Start");
        return;
    }
    mettreEnPause();
    ecrireBoutonLecture(indexEtape === 0 ? "Start" : "Resume");
    afficherEtape(Math.min(indexEtape, flow.etapes.length - 1));
}

// Garde le rythme choisi, puis reprend la séance en pause sur la même étape.
function appliquerChoixRythme(valeur) {
    const reglage = changerRythme(valeur);
    utiliserRythme(reglage === RYTHME_AUTO ? rythmeDuFlow(flowBase) : reglage);
    afficherChoixRythme(reglage);
    revenirALEtape();
}

// La petite phrase sous le titre : le style du flow (Vinyasa ou Hatha).
function afficherStyleSeance() {
    const style = STYLES_FLOW[styleFlow(flowBase)];
    // Version 23 (revue mobile) : sur téléphone, seulement « 🌊 Vinyasa » (la phrase longue est cachée en CSS).
    const accroche = document.getElementById("accroche-seance");
    const longue = document.createElement("span");
    longue.className = "accroche-longue";
    longue.textContent = " · " + style.texte;
    accroche.replaceChildren(style.icone + " " + style.nom, longue);
    // Version 42 : la voix enregistrée prend le ton du style (doux ou dynamique) ; la relaxation guidée reste douce.
    if (typeof definirTonVoix === "function") {
        definirTonVoix(flowBase && flowBase.savasanaGuidee ? "doux" : tonPourStyle(styleFlow(flowBase)));
    }
}

choixRythme.addEventListener("change", () => {
    if (choixRythme.value === "choisir") {
        ouvrirRythmePersonnel();
        return;
    }
    appliquerChoixRythme(choixRythme.value);
});

// L'interrupteur « Longer holds on key poses » (version 23) : on garde l'étape en cours.
const boutonPosturesCles = document.getElementById("bouton-postures-cles");
function afficherPosturesCles() {
    boutonPosturesCles.setAttribute("aria-checked", String(lirePosturesCles()));
}
afficherPosturesCles();
boutonPosturesCles.addEventListener("click", () => {
    changerPosturesCles(!lirePosturesCles());
    afficherPosturesCles();
    mettreEnPause();
    flow = flowAvecReglages(repeterFlow(flowBase, tours));
    construireSuite();
    revenirALEtape();
});

// Le nombre de respirations par posture tenue (version 23) : on garde l'étape en cours.
const choixTenue = document.getElementById("choix-tenue");
const optionTenuePrevue = document.createElement("option");
optionTenuePrevue.value = TENUE_PREVUE;
optionTenuePrevue.textContent = "Holds: as planned";
choixTenue.replaceChildren(optionTenuePrevue, ...TENUES_POSSIBLES.map((nombre) => {
    const option = document.createElement("option");
    option.value = String(nombre);
    option.textContent = "Holds: " + nombre + " breaths";
    return option;
}));
choixTenue.value = String(lireReglageTenue());
choixTenue.addEventListener("change", () => {
    choixTenue.value = String(changerReglageTenue(choixTenue.value));
    mettreEnPause();
    flow = flowAvecReglages(repeterFlow(flowBase, tours));
    construireSuite();
    revenirALEtape();
});

// Les clics sur les boutons.
boutonLecture.addEventListener("click", () => {
    if (minuteur !== null) {
        mettreEnPause();
    } else {
        if (indexEtape === -1) {
            afficherEtape(0);
            secondesPratiquees = 0;
        }
        demarrer();
    }
});

boutonRecommencer.addEventListener("click", () => {
    mettreEnPause();
    arreterVoix();
    ecrireBoutonLecture("Start");
    secondesPratiquees = 0;
    oublierSeanceEnCours();
    afficherEtape(0);
});

// Le bouton de la voix : on l'allume ou on l'éteint.
brancherBoutonsVoix(boutonVoix, document.getElementById("bouton-coaching"));
brancherChoixVoix(document.getElementById("choix-voix"));
brancherChoixTon(document.getElementById("choix-ton"), document.getElementById("choix-voix"));

// Le pantin (version 21) : le choix est gardé dans le navigateur, le CSS fait le reste.
const choixPantin = document.getElementById("choix-pantin");
for (const pantin of PANTINS) {
    const option = document.createElement("option");
    option.value = pantin.valeur;
    option.textContent = "🧍 Figure: " + pantin.texte.toLowerCase();
    choixPantin.append(option);
}
choixPantin.value = lirePantin();
// La coiffure (version 23) : les choix dépendent du personnage.
const choixCoiffure = document.getElementById("choix-coiffure");
function remplirChoixCoiffure() {
    const genre = lirePantin();
    choixCoiffure.replaceChildren(...COIFFURES[genre].map((coiffure) => {
        const option = document.createElement("option");
        option.value = coiffure.valeur;
        option.textContent = "💇 Hair: " + coiffure.texte.toLowerCase();
        return option;
    }));
    choixCoiffure.value = lireCoupe(genre);
}
remplirChoixCoiffure();
choixPantin.addEventListener("change", () => {
    choixPantin.value = changerPantin(choixPantin.value);
    remplirChoixCoiffure();
});
choixCoiffure.addEventListener("change", () => {
    choixCoiffure.value = changerCoupe(lirePantin(), choixCoiffure.value);
});
// Les sons doux : la cloche et le fond sonore (sons.js).
const sons = brancherReglagesSons(document.getElementById("bouton-cloche"),
    document.getElementById("choix-ambiance"), () => minuteur !== null,
    document.getElementById("choix-savasana"));
// Si on change le réglage pendant Savasana, on prépare tout de suite les phrases (ou on les retire).
document.getElementById("choix-savasana").addEventListener("change", () => {
    const etape = flow.etapes[indexEtape];
    if (estSavasana(etape)) preparerSavasana(etape, trouverPosture(etape.posture));
});

// Pour la caméra (seance-camera.js) : la séance tourne-t-elle, et quelle est l'étape ?
function seanceEnCours() {
    return minuteur !== null;
}

function etapeEnCours() {
    return { index: indexEtape, etape: flow.etapes[Math.max(0, indexEtape)] };
}

// Au chargement : le flow demandé dans l'adresse (seance.html?flow=...&tours=3),
// sinon la posture demandée (?posture=...), sinon le premier de la liste.
// On affiche tout de suite les flows de base, puis on ajoute les tiens.
const parametres = parametresPage;
remplirChoixFlow();
choisirFlow(parametres.get("flow") || (flowPosture ? flowPosture.id : FLOWS_DE_BASE[0].id), parametres.get("tours") || 1);

async function chargerFlows() {
    try {
        listeFlows = (await tousLesFlows()).filter((unFlow) => unFlow.etapes.length > 0);
    } catch (erreur) {
        listeFlows = FLOWS_DE_BASE;
    }
    const enCours = flowBase.id;
    remplirChoixFlow();
    // Le flow demandé dans l'adresse est peut-être un des tiens, arrivé seulement maintenant.
    const demande = parametres.get("flow");
    if (demande && demande !== enCours && listeFlows.some((unFlow) => unFlow.id === demande) && minuteur === null) {
        choisirFlow(demande, tours);
    } else {
        choixFlow.value = enCours;
    }
    // Version 30 : un lien vers un flow supprimé (ou d'un autre compte) ouvrait un autre flow
    // sans rien dire.
    document.getElementById("flow-introuvable").hidden = !demande || Boolean(flowsDisponibles().find((unFlow) => unFlow.id === demande));
}
chargerFlows();
window.addEventListener("yogavela:compte", chargerFlows);

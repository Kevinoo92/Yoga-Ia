// La page « Breathe » (respiration.html), 28 décembre 2026. Les règles : respiration-regles.js.
// Un rond qui grandit à l'inspiration et rapetisse à l'expiration, le nom de la phase en
// grand, la voix (« Inhale », « Hold », « Exhale ») et une cloche à la fin. La séance est
// gardée dans Progress (une minute au moins), comme une séance de Practice.

const CLE_RESPIRATION = "iaYoga.respiration";
const reglage = lireStockage(CLE_RESPIRATION, {});
let exercice = trouverExerciceRespiration(reglage.exercice);
let minutes = MINUTES_RESPIRATION.includes(reglage.minutes) ? reglage.minutes : 3;

const rond = document.getElementById("rond-respiration");
const textePhase = document.getElementById("phase-respiration");
const secondesPhase = document.getElementById("secondes-phase");
const tempsTexte = document.getElementById("temps-respiration");
const bouton = document.getElementById("bouton-respiration");
const boutonArret = document.getElementById("bouton-arret-respiration");
const boutonVoix = document.getElementById("bouton-voix");
const message = document.getElementById("message-respiration");
document.getElementById("avertissement-respiration").textContent = AVERTISSEMENT_RESPIRATION;

let ecoule = 0;          // secondes respirées
let minuteur = null;
let dernierTic = 0;
let dernierePhase = "";
let verrouEcran = null;

function formater(secondes) {
    const s = Math.max(0, Math.ceil(secondes));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
}

// Les boutons de choix (exercices, durées) : un groupe de « radios » accessibles.
function creerChoix(conteneur, valeurs, actuelle, texte, choisir) {
    conteneur.replaceChildren(...valeurs.map((valeur) => {
        const choix = document.createElement("button");
        choix.type = "button";
        choix.className = "choix-respiration-option";
        choix.setAttribute("role", "radio");
        choix.setAttribute("aria-checked", String(valeur === actuelle));
        texte(choix, valeur);
        choix.addEventListener("click", () => {
            if (minuteur !== null) return;
            choisir(valeur);
            afficherChoix();
        });
        return choix;
    }));
}

function afficherChoix() {
    creerChoix(document.getElementById("exercices-respiration"), EXERCICES_RESPIRATION, exercice, (choix, ex) => {
        choix.append(creerElement("strong", "", ex.nom), creerElement("span", "sous-titre-respiration", ex.sousTitre),
            creerElement("span", "description-respiration", ex.description));
    }, (ex) => { exercice = ex; });
    creerChoix(document.getElementById("durees-respiration"), MINUTES_RESPIRATION, minutes, (choix, m) => {
        choix.textContent = m + " min";
    }, (m) => { minutes = m; });
    ecrireStockage(CLE_RESPIRATION, { exercice: exercice.id, minutes });
    document.getElementById("description-choisie").textContent = exercice.description;
    const cycles = cyclesRespiration(exercice, minutes);
    document.getElementById("duree-annoncee").textContent = cycles + " rounds · " + formater(dureeExerciceRespiration(exercice, minutes));
    if (minuteur === null && ecoule === 0) {
        tempsTexte.textContent = formater(dureeExerciceRespiration(exercice, minutes)) + " left";
    }
}

function dessiner(etat) {
    // De 45 % à 100 % de la taille : le rond ne disparaît jamais.
    rond.style.setProperty("--taille-souffle", String(0.45 + 0.55 * etat.taille));
    if (etat.fini) return;
    const texte = TEXTES_PHASES_RESPIRATION[etat.phase];
    textePhase.textContent = texte;
    secondesPhase.textContent = String(Math.ceil(etat.restePhase));
    rond.dataset.phase = etat.phase;
    tempsTexte.textContent = "Round " + etat.cycle + " of " + cyclesRespiration(exercice, minutes) +
        " · " + formater(etat.reste) + " left";
    const cle = etat.cycle + "-" + etat.index;
    if (cle !== dernierePhase) {
        dernierePhase = cle;
        parler(texte);
    }
}

function tic() {
    const maintenant = performance.now();
    ecoule += Math.min(2, Math.max(0, (maintenant - dernierTic) / 1000));
    dernierTic = maintenant;
    const etat = etatRespiration(exercice, minutes, ecoule);
    dessiner(etat);
    if (etat.fini) terminer(true);
}

async function garderEcranAllume(oui) {
    try {
        if (oui && "wakeLock" in navigator && !verrouEcran) verrouEcran = await navigator.wakeLock.request("screen");
        if (!oui && verrouEcran) {
            await verrouEcran.release();
            verrouEcran = null;
        }
    } catch (erreur) { /* l'écran suivra ses propres réglages */ }
}

function demarrer() {
    preparerAudio();
    message.textContent = "";
    dernierTic = performance.now();
    minuteur = setInterval(tic, 100);
    bouton.textContent = "Pause";
    boutonArret.hidden = false;
    document.body.classList.add("respiration-en-cours");
    garderEcranAllume(true);
    tic();
}

function mettreEnPause() {
    clearInterval(minuteur);
    minuteur = null;
    arreterVoix();
    bouton.textContent = "Resume";
    garderEcranAllume(false);
}

async function terminer(complet) {
    clearInterval(minuteur);
    minuteur = null;
    garderEcranAllume(false);
    document.body.classList.remove("respiration-en-cours");
    const secondes = ecoule;
    ecoule = 0;
    dernierePhase = "";
    bouton.textContent = "Start";
    boutonArret.hidden = true;
    rond.dataset.phase = "";
    rond.style.setProperty("--taille-souffle", "0.45");
    textePhase.textContent = complet ? "Well done!" : "Ready";
    secondesPhase.textContent = "";
    afficherChoix();
    if (complet) {
        jouerCloche();
        parler(PHRASE_FIN_RESPIRATION);
    } else {
        arreterVoix();
    }
    if (secondes < 60) {
        if (secondes > 0) message.textContent = "Sessions shorter than a minute aren't added to your progress.";
        return;
    }
    const seance = seanceRespiration(exercice, secondes);
    try {
        const resultat = await enregistrerSeance(seance);
        message.textContent = resultat && resultat.enAttente
            ? "You're offline: your session is saved on this device and will sync later."
            : "Saved in your progress: " + Math.round(secondes / 60) + " min of breathing.";
        if (typeof enregistrerDansSante === "function") enregistrerDansSante(seance).catch(() => { /* pas grave */ });
    } catch (erreur) {
        message.textContent = "Your session couldn't be saved. " + traduireErreur(erreur);
    }
}

bouton.addEventListener("click", () => {
    if (minuteur === null) demarrer();
    else mettreEnPause();
});
boutonArret.addEventListener("click", () => terminer(false));

function afficherBoutonVoix() {
    boutonVoix.textContent = voixActive ? "🔊 Voice on" : "🔇 Voice off";
    boutonVoix.setAttribute("aria-pressed", String(voixActive));
}
boutonVoix.addEventListener("click", () => {
    changerVoix(!voixActive);
    afficherBoutonVoix();
});
afficherBoutonVoix();

// Espace : démarrer ou mettre en pause (ordinateur).
document.addEventListener("keydown", (evenement) => {
    if (evenement.key !== " " || evenement.target.closest("button, a, input, select, textarea, dialog")) return;
    evenement.preventDefault();
    bouton.click();
});

// ?exercice=4-7-8&minutes=5 : une adresse directe (depuis Today, par exemple).
const parametres = new URLSearchParams(window.location.search);
if (parametres.get("exercice")) exercice = trouverExerciceRespiration(parametres.get("exercice"));
if (MINUTES_RESPIRATION.includes(Number(parametres.get("minutes")))) minutes = Number(parametres.get("minutes"));
afficherChoix();
dessiner({ fini: true, taille: 0 });

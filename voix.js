// La voix qui guide la séance, avec la synthèse vocale du navigateur
// (speechSynthesis) : aucun fichier audio, aucun service externe.

const CLE_VOIX = "iaYoga.voixActive";
let voixActive = lireStockage(CLE_VOIX, true);

// Le « Live coaching » : la voix corrige la posture pendant les tenues (voir coach.js).
// Il ne marche que si la voix est allumée.
const CLE_COACHING = "iaYoga.coachingActif";
let coachingActif = lireStockage(CLE_COACHING, true);

function changerCoaching(actif) {
    coachingActif = actif;
    ecrireStockage(CLE_COACHING, actif);
}

// Les deux boutons (voix et coaching) se ressemblent sur les pages Practice et Alignment.
function brancherBoutonsVoix(boutonVoix, boutonCoaching) {
    function afficher() {
        boutonVoix.textContent = voixActive ? "🔊 Voice on" : "🔇 Voice off";
        boutonVoix.setAttribute("aria-pressed", voixActive);
        boutonCoaching.textContent = coachingActif ? "🎯 Live coaching on" : "🎯 Live coaching off";
        boutonCoaching.setAttribute("aria-pressed", coachingActif && voixActive);
        boutonCoaching.disabled = !voixActive;
        boutonCoaching.title = voixActive
            ? "The voice corrects your pose during long holds, using the camera."
            : "Turn the voice on to use live coaching.";
    }
    boutonVoix.addEventListener("click", () => {
        changerVoix(!voixActive);
        afficher();
    });
    boutonCoaching.addEventListener("click", () => {
        changerCoaching(!coachingActif);
        afficher();
    });
    afficher();
}

// La voix est-elle en train de parler ?
function voixOccupee() {
    return Boolean(window.speechSynthesis && speechSynthesis.speaking);
}

function choisirVoixAnglaise() {
    const voix = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    return voix.find((v) => v.lang === "en-US") || voix.find((v) => v.lang.startsWith("en")) || null;
}

function parler(texte) {
    if (!voixActive || !window.speechSynthesis) return;
    speechSynthesis.cancel(); // on coupe la phrase précédente
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = "en-US";
    phrase.rate = 0.95; // un peu plus lent, plus apaisant
    const voix = choisirVoixAnglaise();
    if (voix) phrase.voice = voix;
    speechSynthesis.speak(phrase);
}

// Parle seulement si la voix ne dit rien d'autre (pour les postures dynamiques :
// on n'interrompt pas l'annonce de la posture pour dire « Inhale »).
function parlerSiLibre(texte) {
    if (window.speechSynthesis && speechSynthesis.speaking) return;
    parler(texte);
}

function arreterVoix() {
    if (window.speechSynthesis) speechSynthesis.cancel();
}

function changerVoix(active) {
    voixActive = active;
    ecrireStockage(CLE_VOIX, active);
    if (!active) arreterVoix();
}

// Ce que la voix dit pour une étape : le nom, la respiration, et pour les
// postures tenues plusieurs respirations, le conseil de la description
// (et les deux phases pour une posture dynamique).
function texteAnnonce(etape, posture) {
    let texte = posture.nom + ". " + etape.respiration + ".";
    if (posture.dynamique) {
        // Pour une posture en mouvement : on annonce les deux phases.
        texte += " " + posture.phases.join(". ") + ".";
    } else if ((etape.respirations || 1) >= 3) {
        texte += " " + posture.description;
    }
    return texte;
}

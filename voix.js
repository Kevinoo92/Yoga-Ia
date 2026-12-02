// La voix qui guide la séance, avec la synthèse vocale du navigateur
// (speechSynthesis) : aucun fichier audio, aucun service externe.

const CLE_VOIX = "iaYoga.voixActive";
let voixActive = lireStockage(CLE_VOIX, true);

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

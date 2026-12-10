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

// --- Choisir la voix la plus naturelle (version 19) ---
// Chaque appareil a ses propres voix. Les plus agréables ont souvent un mot
// dans leur nom : « Natural », « Neural », « Premium », « Enhanced »… On donne
// une note à chaque voix anglaise et on prend la meilleure (fonctions pures, testées).

const MOTS_VOIX_NATURELLES = ["natural", "neural", "premium", "enhanced", "siri"];
// Des voix d'Apple et de Microsoft connues pour être douces.
const VOIX_DOUCES = ["samantha", "ava", "allison", "susan", "zoe", "serena", "karen", "moira", "tessa", "daniel", "aria", "jenny", "libby", "sonia"];
// Les voix « pour s'amuser » de macOS : jamais pour une séance de yoga.
const VOIX_A_EVITER = ["albert", "bad news", "bahh", "bells", "boing", "bubbles", "cellos", "good news", "jester", "organ",
    "superstar", "trinoids", "whisper", "wobble", "zarvox", "fred", "junior", "ralph", "kathy", "grandma", "grandpa", "rocko", "shelley", "flo", "eddy", "reed", "sandy",
    // Les mêmes voix « pour rire », quand macOS est en français (remarque de Kevin, V22).
    "bonnes nouvelles", "mauvaises nouvelles", "bouffon", "bulles", "cloches", "orgue", "violoncelles", "chuchotement",
    "murmure", "trinoïdes", "vibrato", "grand-mère", "grand-père"];

// Leur identifiant (voiceURI) reste en anglais, quelle que soit la langue de macOS :
// « com.apple.speech.synthesis.voice.Bubbles », « com.apple.eloquence.en-US.Eddy »…
const IDS_VOIX_A_EVITER = ["albert", "badnews", "bahh", "bells", "boing", "bubbles", "cellos", "goodnews", "jester", "organ",
    "superstar", "trinoids", "whisper", "wobble", "zarvox", "deranged", "hysterical", "princess", "pipeorgan"];

function voixPourRire(voix) {
    const nom = String(voix.name || "").toLowerCase().split(/[\s(]+/).join(" ");
    if (VOIX_A_EVITER.some((mot) => nom.startsWith(mot))) return true;
    const uri = String(voix.voiceURI || "");
    if (uri.startsWith("com.apple.eloquence.")) return true; // Eddy, Flo, Reed… (voix robotiques)
    if (!uri.startsWith("com.apple.speech.synthesis.voice.")) return false;
    const id = uri.split(".").pop().toLowerCase().replace(/[^a-z]/g, "");
    return IDS_VOIX_A_EVITER.includes(id);
}

function noteVoix(voix) {
    if (!voix || !String(voix.lang || "").toLowerCase().startsWith("en")) return -Infinity;
    const nom = String(voix.name || "").toLowerCase();
    if (voixPourRire(voix)) return -100;
    let note = 0;
    if (MOTS_VOIX_NATURELLES.some((mot) => nom.includes(mot))) note += 10;
    if (VOIX_DOUCES.some((mot) => nom.split(/[^a-z]+/).includes(mot))) note += 4;
    if (nom.startsWith("google")) note += 2;
    const langue = String(voix.lang).replace("_", "-");
    if (langue === "en-US") note += 1.5;
    else if (langue === "en-GB") note += 1;
    if (voix.localService) note += 0.5; // une voix de l'appareil marche aussi hors-ligne
    return note;
}

// La meilleure voix anglaise d'une liste, ou null.
function meilleureVoix(liste) {
    let meilleure = null;
    for (const voix of liste || []) {
        if (noteVoix(voix) > -100 && (!meilleure || noteVoix(voix) > noteVoix(meilleure))) meilleure = voix;
    }
    return meilleure;
}

// Les voix anglaises, de la meilleure à la moins bonne (pour la liste « Voice »).
function voixAnglaisesTriees(liste) {
    return (liste || []).filter((v) => noteVoix(v) > -100).sort((a, b) => noteVoix(b) - noteVoix(a));
}

// La voix choisie par la personne (son identifiant), ou "" pour « automatique ».
const CLE_VOIX_CHOISIE = "iaYoga.voixChoisie";

function choisirVoixAnglaise() {
    const voix = window.speechSynthesis ? speechSynthesis.getVoices() : [];
    const choisie = lireStockage(CLE_VOIX_CHOISIE, "");
    return (choisie && voix.find((v) => v.voiceURI === choisie)) || meilleureVoix(voix);
}

// La liste « Voice » de la page Practice : « Automatic (best) », puis les voix anglaises.
// En changeant, on entend une petite phrase d'essai.
function brancherChoixVoix(liste) {
    if (!window.speechSynthesis) {
        liste.hidden = true;
        return;
    }
    function remplir() {
        const voix = voixAnglaisesTriees(speechSynthesis.getVoices());
        const auto = document.createElement("option");
        auto.value = "";
        auto.textContent = "🗣️ Voice: automatic" + (voix[0] ? " (" + voix[0].name + ")" : "");
        liste.replaceChildren(auto, ...voix.map((v) => {
            const option = document.createElement("option");
            option.value = v.voiceURI;
            option.textContent = v.name + " · " + v.lang;
            return option;
        }));
        const choisie = lireStockage(CLE_VOIX_CHOISIE, "");
        liste.value = voix.some((v) => v.voiceURI === choisie) ? choisie : "";
    }
    remplir();
    // Les voix arrivent parfois un peu après le chargement de la page.
    speechSynthesis.addEventListener("voiceschanged", remplir);
    liste.addEventListener("change", () => {
        ecrireStockage(CLE_VOIX_CHOISIE, liste.value);
        if (voixActive) parler("Breathe in slowly. And breathe out.");
    });
}

function parler(texte) {
    if (!voixActive || !window.speechSynthesis) return;
    speechSynthesis.cancel(); // on coupe la phrase précédente
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = "en-US";
    phrase.rate = 0.9;  // un peu plus lent, plus apaisant
    phrase.pitch = 0.95; // un tout petit peu plus grave, plus doux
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

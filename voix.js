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
    if (typeof liaisonTele !== "undefined" && liaisonTele.voixOccupee()) return true;
    if (typeof voixHumaineOccupee === "function" && voixHumaineOccupee()) return true;
    return Boolean(window.speechSynthesis && speechSynthesis.speaking);
}

// --- Version 41 : la voix enregistrée (voix-humaine.js, voix/<langue>/catalogue.js) ---
// « yogavela » dans la liste Voice ; « automatique » la prend aussi dès que les fichiers existent.
const VOIX_ENREGISTREE = "yogavela";

function catalogueVoixActuel() {
    return typeof CATALOGUE_VOIX !== "undefined" ? CATALOGUE_VOIX : null;
}

// La voix enregistrée suit le personnage de Practice : Sage pour la femme, Ballad pour l'homme.
function personnageVoix() {
    return typeof lirePantin === "function" ? lirePantin() : "femme";
}

// Version 42 : le ton de la voix enregistrée suit le style du flow (seance.js appelle
// definirTonVoix) ; ailleurs (Align, Check-up), le ton doux. La personne peut aussi imposer
// un ton (liste « Tone » de Practice, gardée sous iaYoga.tonVoix) : il passe avant le style.
const CLE_TON_VOIX = "iaYoga.tonVoix";
let tonDuStyleActuel = "doux";
function definirTonVoix(ton) {
    tonDuStyleActuel = ton === "dynamique" ? "dynamique" : "doux";
}
function tonVoixUtilise() {
    return tonEffectif(lireStockage(CLE_TON_VOIX, "auto"), tonDuStyleActuel);
}

// La liste « Tone » de Practice : visible seulement avec la voix enregistrée de YogaVela.
function brancherChoixTon(liste, listeVoix) {
    const textes = {
        auto: "🎚️ Tone: automatic (follows the style)",
        doux: "🌿 Tone: soft",
        dynamique: "⚡ Tone: dynamic",
    };
    liste.replaceChildren(...REGLAGES_TON_VOIX.map((valeur) => {
        const option = document.createElement("option");
        option.value = valeur;
        option.textContent = textes[valeur];
        return option;
    }));
    liste.value = validerReglageTon(lireStockage(CLE_TON_VOIX, "auto"));
    function montrerSiUtile() {
        liste.hidden = !voixEnregistreeChoisie();
        const bouton = liste.nextElementSibling;
        if (bouton && bouton.classList.contains("liste-bouton")) bouton.hidden = liste.hidden;
    }
    montrerSiUtile();
    if (listeVoix) listeVoix.addEventListener("change", montrerSiUtile);
    liste.addEventListener("change", () => {
        ecrireStockage(CLE_TON_VOIX, validerReglageTon(liste.value));
        if (voixActive) parler("Breathe in slowly. And breathe out.");
    });
    return montrerSiUtile;
}

function voixEnregistreeChoisie() {
    if (typeof catalogueVoixPret !== "function" || !catalogueVoixPret(catalogueVoixActuel(), personnageVoix())) return false;
    if (typeof langueActuelle === "function" && langueActuelle() !== catalogueVoixActuel().langue) return false;
    const choisie = lireStockage(CLE_VOIX_CHOISIE, "");
    return choisie === "" || choisie === VOIX_ENREGISTREE;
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
        // V42 (revue) : la voix enregistrée n'existe qu'en anglais ; en français, la voix
        // automatique est la meilleure voix française de l'appareil (pas de nom anglais affiché).
        const autreLangue = typeof langueActuelle === "function" && langueActuelle() !== catalogueVoixActuel().langue;
        const enregistree = !autreLangue && typeof catalogueVoixPret === "function" && catalogueVoixPret(catalogueVoixActuel(), personnageVoix());
        const auto = document.createElement("option");
        auto.value = "";
        auto.textContent = "🗣️ Voice: automatic" + (enregistree ? " (YogaVela voice)" : voix[0] && !autreLangue ? " (" + voix[0].name + ")" : "");
        const options = [auto];
        if (enregistree) {
            const option = document.createElement("option");
            option.value = VOIX_ENREGISTREE;
            option.textContent = "🎙️ YogaVela voice (recorded)";
            options.push(option);
        }
        liste.replaceChildren(...options, ...voix.map((v) => {
            const option = document.createElement("option");
            option.value = v.voiceURI;
            option.textContent = v.name + " · " + v.lang;
            return option;
        }));
        const choisie = lireStockage(CLE_VOIX_CHOISIE, "");
        liste.value = voix.some((v) => v.voiceURI === choisie) || (enregistree && choisie === VOIX_ENREGISTREE) ? choisie : "";
    }
    remplir();
    // Les voix arrivent parfois un peu après le chargement de la page.
    speechSynthesis.addEventListener("voiceschanged", remplir);
    liste.addEventListener("change", () => {
        ecrireStockage(CLE_VOIX_CHOISIE, liste.value);
        if (voixActive) parler("Breathe in slowly. And breathe out.");
    });
}

// Version 41 : la voix française (traduction.js). Les noms sanskrits se disent tels quels.
const VOIX_FR_DOUCES = ["amélie", "amelie", "audrey", "aurélie", "aurelie", "marie", "thomas", "denise", "julie", "henri", "eloise", "vivienne"];

function noteVoixFr(voix) {
    if (!voix || !String(voix.lang || "").toLowerCase().startsWith("fr")) return -Infinity;
    if (voixPourRire(voix)) return -100;
    const nom = String(voix.name || "").toLowerCase();
    let note = 0;
    if (MOTS_VOIX_NATURELLES.some((mot) => nom.includes(mot))) note += 10;
    if (VOIX_FR_DOUCES.some((mot) => nom.split(/[^a-zéè]+/).includes(mot))) note += 4;
    if (nom.startsWith("google")) note += 2;
    if (String(voix.lang).replace("_", "-") === "fr-FR") note += 1.5;
    return note;
}

function meilleureVoixFr(liste) {
    const triees = (liste || []).filter((v) => noteVoixFr(v) > -100).sort((a, b) => noteVoixFr(b) - noteVoixFr(a));
    return triees[0] || null;
}

let nomsSanskrits = null;
function nomsNeutresVoix() {
    if (!nomsSanskrits) nomsSanskrits = new Set(typeof POSTURES !== "undefined" ? POSTURES.map((p) => p.nomSanskrit).filter(Boolean) : []);
    return nomsSanskrits;
}

function parler(texte) {
    if (!voixActive) return;
    // 28 décembre 2026 : une télé est reliée (ecran-tele.js) : c'est elle qui parle.
    if (typeof liaisonTele !== "undefined" && liaisonTele.actif) {
        arreterVoix();
        liaisonTele.voix(texte);
        return;
    }
    // En français, si toutes les phrases sont traduites et qu'une voix française existe.
    if (typeof langueActuelle === "function" && langueActuelle() === "fr" && window.speechSynthesis) {
        const fr = texteVoixFr(texte, nomsNeutresVoix());
        const voixFr = fr && meilleureVoixFr(speechSynthesis.getVoices());
        if (voixFr) {
            if (typeof arreterVoixHumaine === "function") arreterVoixHumaine();
            parlerTelephone(fr, voixFr);
            return;
        }
    }
    // Version 41 : la voix enregistrée, si toutes les phrases du texte ont leur fichier.
    const fichiers = voixEnregistreeChoisie() ? fichiersPourTexte(texte, catalogueVoixActuel(), personnageVoix(), tonVoixUtilise()) : null;
    if (fichiers) {
        if (window.speechSynthesis) speechSynthesis.cancel();
        jouerVoixHumaine(fichiers, texte, parlerTelephone);
        return;
    }
    if (typeof arreterVoixHumaine === "function") arreterVoixHumaine();
    parlerTelephone(texte);
}

// La voix du téléphone (synthèse vocale du navigateur). voixImposee : une voix française.
function parlerTelephone(texte, voixImposee = null) {
    if (!voixActive || !window.speechSynthesis) return;
    speechSynthesis.cancel(); // on coupe la phrase précédente
    const phrase = new SpeechSynthesisUtterance(texte);
    phrase.lang = voixImposee ? voixImposee.lang : "en-US";
    phrase.rate = 0.9;  // un peu plus lent, plus apaisant
    phrase.pitch = 0.95; // un tout petit peu plus grave, plus doux
    const voix = voixImposee || choisirVoixAnglaise();
    if (voix) phrase.voice = voix;
    speechSynthesis.speak(phrase);
}

// Parle seulement si la voix ne dit rien d'autre (pour les postures dynamiques :
// on n'interrompt pas l'annonce de la posture pour dire « Inhale »).
function parlerSiLibre(texte) {
    if (voixOccupee()) return;
    parler(texte);
}

function arreterVoix() {
    if (typeof arreterVoixHumaine === "function") arreterVoixHumaine();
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
// Version 43 (demande de Kevin) : le nom, puis comment se placer (la description), et
// seulement ensuite combien de respirations tenir.
// Ce que la voix dit au début d'une étape (version 43, demande de Kevin) :
// - une posture décrite (etapeDecrite, flows.js) : seulement les consignes pour se placer ;
//   le nom et les respirations viennent après le temps d'installation (texteApresInstallation) ;
// - un enchaînement rapide (1 ou 2 respirations) : seulement le nom ;
// - sinon : le nom et les respirations (et les deux phases d'une posture en mouvement).
// En français : le nom sanskrit (la description est traduite par parler, texteVoixFr).
function texteAnnonce(etape, posture, decrite = false) {
    if (decrite && posture.description) return posture.description;
    const francais = typeof langueActuelle === "function" && langueActuelle() === "fr" && posture.nomSanskrit;
    const nom = francais ? posture.nomSanskrit : posture.nom;
    if ((etape.respirations || 1) < 3 && !posture.dynamique) return nom + ".";
    let texte = nom + ". " + etape.respiration + ".";
    if (posture.dynamique && !francais) texte += " " + posture.phases.join(". ") + ".";
    return texte;
}

// Après le temps d'installation d'une posture décrite : le nom, puis les respirations.
function texteApresInstallation(etape, posture) {
    const francais = typeof langueActuelle === "function" && langueActuelle() === "fr" && posture.nomSanskrit;
    return (francais ? posture.nomSanskrit : posture.nom) + ". " + etape.respiration + ".";
}

// Version 43 (demande de Kevin) : pendant une tenue assez longue, la voix donne toutes
// les consignes pour bien se placer (les conseils de la posture), réparties dans la tenue,
// après l'annonce, et jamais dans les 3 dernières secondes. Rien pour une tenue courte,
// une posture en mouvement ni Savasana (qui a sa relaxation guidée).
// → [{ temps, texte, siLibre: true }] : temps en secondes depuis le début de l'étape.
function consignesPendantTenue(etape, posture, duree, installation = 0) {
    if (!posture || posture.dynamique || etape.posture === "savasana" || (etape.respirations || 1) < 5) return [];
    const conseils = (posture.conseils || []).filter(Boolean);
    if (!conseils.length) return [];
    // Après l'annonce ; pour une posture décrite, après l'installation et « nom, respirations ».
    const debut = installation > 0
        ? Math.max(8, installation + secondesDeParole(texteApresInstallation(etape, posture)) + 2)
        : Math.max(8, secondesDeParole(texteAnnonce(etape, posture)) + 2);
    const fin = duree - 3;
    const parole = conseils.reduce((total, conseil) => total + secondesDeParole(conseil), 0);
    // L'écart entre deux consignes : au moins 3 s, au plus 20 s (une longue tenue Yin reste calme).
    const ecart = Math.min(20, Math.max(3, (fin - debut - parole) / conseils.length));
    const phrases = [];
    let temps = debut;
    for (const conseil of conseils) {
        if (temps + secondesDeParole(conseil) > fin) break;
        phrases.push({ temps: Math.round(temps * 10) / 10, texte: conseil, siLibre: true });
        temps += secondesDeParole(conseil) + ecart;
    }
    return phrases;
}

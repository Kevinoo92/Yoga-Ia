// Les sons doux de la page Practice (version 19) : une petite cloche quand on
// change de posture, et un fond sonore (vagues ou pluie) pendant la séance.
//
// Aucun fichier audio : les sons sont fabriqués par le navigateur avec la
// « Web Audio API » (des ondes et du bruit filtré). Rien n'est téléchargé.
// Tout est éteint par défaut, et le réglage est gardé dans ce navigateur.

const CLE_SONS = "iaYoga.sons";

const AMBIANCES = [
    { id: "aucune", texte: "No background sound" },
    { id: "vagues", texte: "🌊 Ocean waves" },
    { id: "pluie", texte: "🌧️ Soft rain" },
];

// Pendant Savasana (la relaxation finale) : une musique douce, et si on le veut,
// une voix qui guide la détente, partie du corps après partie du corps.
const MODES_SAVASANA = [
    { id: "musique", texte: "🌙 Savasana: soft music" },
    { id: "guidee", texte: "🌙 Savasana: guided + music" },
    { id: "silence", texte: "🌙 Savasana: silence" },
];

// Le texte de la relaxation guidée, écrit par nous : calme, sans promesse.
const PHRASES_SAVASANA = [
    "Let your arms rest a little away from your body, palms facing up. Let your feet fall open.",
    "Close your eyes. Let your breath become natural, without controlling it.",
    "Relax your feet, your ankles, and your legs. Let them feel heavy.",
    "Soften your belly. Let your back sink into the floor.",
    "Relax your hands, your arms, and your shoulders.",
    "Release your jaw. Soften your eyes and your forehead.",
    "Nothing to do now. Simply rest, and notice the calm.",
];
const PHRASE_FIN_SAVASANA = "Slowly deepen your breath. Move your fingers and your toes. When you're ready, roll onto your side.";

// --- Les règles (fonctions pures, testées) ---

// Les phrases de la relaxation guidée et le moment où les dire (en secondes depuis
// le début de Savasana), pour une tenue de « secondes » secondes.
// La première attend 8 s (le temps que la voix annonce la posture), deux phrases
// sont séparées d'au moins 12 s, et la phrase de fin arrive 15 s avant la fin.
function phrasesSavasanaGuidee(secondes) {
    const debut = 8;
    const fin = secondes - 15;
    if (fin - debut < 12) return []; // trop court pour guider
    const place = Math.min(PHRASES_SAVASANA.length, Math.floor((fin - debut) / 12));
    const ecart = (fin - debut) / place;
    const phrases = PHRASES_SAVASANA.slice(0, place).map((texte, i) => ({ temps: Math.round(debut + i * ecart), texte }));
    phrases.push({ temps: Math.round(fin), texte: PHRASE_FIN_SAVASANA });
    return phrases;
}


// Le réglage, toujours propre : { cloche: true/false, ambiance: "aucune" | "vagues" | "pluie",
// savasana: "musique" | "guidee" | "silence" }. La musique de Savasana est allumée par défaut :
// elle ne joue que pendant la relaxation finale, très doucement.
function validerReglageSons(reglage) {
    const propre = { cloche: false, ambiance: "aucune", savasana: "musique" };
    if (reglage && typeof reglage === "object") {
        propre.cloche = reglage.cloche === true;
        if (AMBIANCES.some((a) => a.id === reglage.ambiance)) propre.ambiance = reglage.ambiance;
        if (MODES_SAVASANA.some((m) => m.id === reglage.savasana)) propre.savasana = reglage.savasana;
    }
    return propre;
}

// La cloche sonne seulement pour une vraie tenue (3 respirations ou plus) :
// pendant une salutation, une cloche à chaque respiration serait trop.
function doitSonnerCloche(etape) {
    return Boolean(etape) && (etape.respirations || 1) >= 3;
}

// --- Le réglage gardé dans le navigateur ---

function lireReglageSons() {
    try {
        return validerReglageSons(JSON.parse(localStorage.getItem(CLE_SONS)));
    } catch (erreur) {
        return validerReglageSons(null);
    }
}

function ecrireReglageSons(reglage) {
    try {
        localStorage.setItem(CLE_SONS, JSON.stringify(validerReglageSons(reglage)));
    } catch (erreur) {
        // pas de stockage : le réglage vaut seulement pour cette page
    }
}

// --- Le moteur audio ---
// Le navigateur n'autorise le son qu'après un clic : le « contexte audio »
// est donc créé au premier son, qui suit toujours un clic sur « Start ».
let contexteAudio = null;
let ambianceEnCours = null; // { source, gain } du fond sonore qui joue

function contexte() {
    const Classe = window.AudioContext || window.webkitAudioContext;
    if (!Classe) return null; // très vieux navigateur : pas de son, pas d'erreur
    if (!contexteAudio) contexteAudio = new Classe();
    // Version 39 : après un appel ou l'écran verrouillé, l'iPhone dit « interrupted »
    // (et non « suspended ») : la cloche et la musique ne revenaient pas.
    if (doitReprendreSon(contexteAudio.state)) contexteAudio.resume().catch(() => { /* au prochain clic */ });
    return contexteAudio;
}

function doitReprendreSon(etat) {
    return etat !== "running" && etat !== "closed";
}

// De retour dans l'appli : on relance le son s'il avait été coupé.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && contexteAudio) contexte();
});

// Une cloche : deux ondes douces (une note et son harmonique) qui s'éteignent lentement.
function jouerCloche(volume = 0.12) {
    const ctx = contexte();
    if (!ctx) return;
    const debut = ctx.currentTime;
    for (const [frequence, force] of [[528, 1], [1056, 0.35], [1584, 0.12]]) {
        const onde = ctx.createOscillator();
        onde.type = "sine";
        onde.frequency.value = frequence;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, debut);
        gain.gain.exponentialRampToValueAtTime(volume * force, debut + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, debut + 3);
        onde.connect(gain).connect(ctx.destination);
        onde.start(debut);
        onde.stop(debut + 3.1);
    }
}

// Version 32 : à appeler pendant un clic (bouton de la caméra), pour que le navigateur
// (surtout l'iPhone) accepte de jouer un son plus tard.
function preparerAudio() {
    contexte();
}

// Version 32 : le petit signal « You're in frame » : deux notes douces qui montent.
function jouerSignalCadrage(volume = 0.1) {
    const ctx = contexte();
    if (!ctx) return;
    const debut = ctx.currentTime;
    [[660, 0], [880, 0.14]].forEach(([frequence, decalage]) => {
        const onde = ctx.createOscillator();
        onde.type = "sine";
        onde.frequency.value = frequence;
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, debut + decalage);
        gain.gain.exponentialRampToValueAtTime(volume, debut + decalage + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, debut + decalage + 0.6);
        onde.connect(gain).connect(ctx.destination);
        onde.start(debut + decalage);
        onde.stop(debut + decalage + 0.65);
    });
}

// Quelques secondes de bruit « brun » (grave et doux), qu'on fera tourner en boucle.
function creerBruit(ctx, secondes = 4) {
    const tampon = ctx.createBuffer(1, ctx.sampleRate * secondes, ctx.sampleRate);
    const donnees = tampon.getChannelData(0);
    let dernier = 0;
    for (let i = 0; i < donnees.length; i++) {
        const blanc = Math.random() * 2 - 1;
        dernier = (dernier + 0.02 * blanc) / 1.02;
        donnees[i] = dernier * 3.5;
    }
    return tampon;
}

function demarrerAmbiance(id) {
    arreterAmbiance();
    if (id === "aucune") return;
    const ctx = contexte();
    if (!ctx) return;
    const source = ctx.createBufferSource();
    source.buffer = creerBruit(ctx);
    source.loop = true;
    const filtre = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    gain.gain.value = 0;
    if (id === "vagues") {
        // Les vagues : un son grave dont le volume monte et descend lentement (toutes les 8 s).
        filtre.type = "lowpass";
        filtre.frequency.value = 500;
        const houle = ctx.createOscillator();
        houle.frequency.value = 1 / 8;
        const force = ctx.createGain();
        force.gain.value = 0.1;
        houle.connect(force).connect(gain.gain);
        houle.start();
        source.onended = () => houle.stop();
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.14, ctx.currentTime + 2);
    } else {
        // La pluie : un bruit plus aigu, régulier, très bas.
        filtre.type = "bandpass";
        filtre.frequency.value = 1200;
        filtre.Q.value = 0.6;
        gain.gain.setValueAtTime(0, ctx.currentTime);
        gain.gain.linearRampToValueAtTime(0.25, ctx.currentTime + 2);
    }
    source.connect(filtre).connect(gain).connect(ctx.destination);
    source.start();
    ambianceEnCours = { source, gain, ctx };
}

// On baisse le son en douceur (1 seconde) avant de l'arrêter.
function arreterAmbiance() {
    if (!ambianceEnCours) return;
    const { source, gain, ctx } = ambianceEnCours;
    ambianceEnCours = null;
    const maintenant = ctx.currentTime;
    gain.gain.cancelScheduledValues(maintenant);
    gain.gain.setValueAtTime(gain.gain.value, maintenant);
    gain.gain.linearRampToValueAtTime(0, maintenant + 1);
    source.stop(maintenant + 1.1);
}

// La musique douce de Savasana : de longs accords tenus, qui changent toutes les 8 s.
// Des ondes simples, filtrées pour rester rondes, avec une montée et une descente lentes.
const ACCORDS_SAVASANA = [
    [261.63, 329.63, 392.0, 493.88], // do majeur 7
    [220.0, 261.63, 329.63, 392.0],  // la mineur 7
    [174.61, 220.0, 261.63, 329.63], // fa majeur 7
    [196.0, 246.94, 293.66, 392.0],  // sol
];
let musiqueEnCours = null; // { minuterie, sortie, ctx }

function jouerAccord(ctx, sortie, frequences, debut, duree) {
    for (const frequence of frequences) {
        const onde = ctx.createOscillator();
        onde.type = "triangle";
        onde.frequency.value = frequence / 2; // une octave plus bas : plus doux
        const gain = ctx.createGain();
        gain.gain.setValueAtTime(0.0001, debut);
        gain.gain.linearRampToValueAtTime(0.05, debut + 3);
        gain.gain.linearRampToValueAtTime(0.0001, debut + duree + 2);
        onde.connect(gain).connect(sortie);
        onde.start(debut);
        onde.stop(debut + duree + 2.2);
    }
}

function demarrerMusiqueDouce() {
    if (musiqueEnCours) return;
    const ctx = contexte();
    if (!ctx) return;
    const filtre = ctx.createBiquadFilter();
    filtre.type = "lowpass";
    filtre.frequency.value = 900;
    const sortie = ctx.createGain();
    sortie.gain.value = 0.6;
    filtre.connect(ctx.destination);
    sortie.connect(filtre);
    let numero = 0;
    const suivant = () => {
        jouerAccord(ctx, sortie, ACCORDS_SAVASANA[numero % ACCORDS_SAVASANA.length], ctx.currentTime, 8);
        numero++;
    };
    suivant();
    musiqueEnCours = { minuterie: setInterval(suivant, 8000), sortie, ctx };
}

// On baisse la musique en 3 secondes, puis on la coupe.
function arreterMusiqueDouce() {
    if (!musiqueEnCours) return;
    const { minuterie, sortie, ctx } = musiqueEnCours;
    musiqueEnCours = null;
    clearInterval(minuterie);
    const maintenant = ctx.currentTime;
    sortie.gain.cancelScheduledValues(maintenant);
    sortie.gain.setValueAtTime(sortie.gain.value, maintenant);
    sortie.gain.linearRampToValueAtTime(0, maintenant + 3);
    setTimeout(() => sortie.disconnect(), 3500);
}

// --- Les boutons de la page Practice ---
// boutonCloche : « 🔔 Bell on / off » ; choixAmbiance : la liste des fonds sonores.
// estEnCours() dit si la séance tourne (pour lancer ou arrêter le fond tout de suite).
// choixSavasana : la liste « Savasana: soft music / guided + music / silence ».
function brancherReglagesSons(boutonCloche, choixAmbiance, estEnCours, choixSavasana) {
    let reglage = lireReglageSons();

    function afficher() {
        boutonCloche.textContent = reglage.cloche ? "🔔 Bell on" : "🔕 Bell off";
        boutonCloche.setAttribute("aria-pressed", String(reglage.cloche));
        choixAmbiance.value = reglage.ambiance;
        if (choixSavasana) choixSavasana.value = reglage.savasana;
    }

    if (choixSavasana) {
        choixSavasana.replaceChildren(...MODES_SAVASANA.map((mode) => {
            const option = document.createElement("option");
            option.value = mode.id;
            option.textContent = mode.texte;
            return option;
        }));
        choixSavasana.addEventListener("change", () => {
            reglage = { ...reglage, savasana: choixSavasana.value };
            ecrireReglageSons(reglage);
            if (reglage.savasana === "silence") arreterMusiqueDouce();
        });
    }

    choixAmbiance.replaceChildren(...AMBIANCES.map((ambiance) => {
        const option = document.createElement("option");
        option.value = ambiance.id;
        option.textContent = ambiance.texte;
        return option;
    }));

    boutonCloche.addEventListener("click", () => {
        reglage = { ...reglage, cloche: !reglage.cloche };
        ecrireReglageSons(reglage);
        afficher();
        if (reglage.cloche) jouerCloche(); // pour entendre le son tout de suite
    });
    choixAmbiance.addEventListener("change", () => {
        reglage = { ...reglage, ambiance: choixAmbiance.value };
        ecrireReglageSons(reglage);
        if (estEnCours()) demarrerAmbiance(reglage.ambiance);
    });
    afficher();

    return {
        // À appeler quand la séance démarre, se met en pause, ou change d'étape.
        demarrer() {
            demarrerAmbiance(reglage.ambiance);
        },
        arreter() {
            arreterAmbiance();
            arreterMusiqueDouce();
        },
        // Pendant Savasana : la musique douce (sauf « silence »).
        // « toujours » : pour la relaxation guidée, la musique joue même en « silence ».
        savasana(actif, toujours = false) {
            if (actif && (toujours || reglage.savasana !== "silence")) demarrerMusiqueDouce();
            else arreterMusiqueDouce();
        },
        // La relaxation guidée est-elle choisie ?
        savasanaGuidee() {
            return reglage.savasana === "guidee";
        },
        nouvelleEtape(etape) {
            if (reglage.cloche && doitSonnerCloche(etape)) jouerCloche();
        },
        fin() {
            if (reglage.cloche) jouerCloche(0.16);
        },
    };
}

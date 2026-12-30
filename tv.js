// La page de la télé (tv.html), 28 décembre 2026. Voir ecran-tele-regles.js pour le principe.
// 1. Un toucher (« Show my code ») autorise le son, puis la page montre un code à 4 chiffres ;
// 2. le téléphone envoie « bonjour » sur le canal du code ; la télé répond avec une séance
//    secrète et n'écoute plus le code ;
// 3. ensuite : l'état (une fois par seconde), le squelette (5 fois par seconde) et les phrases
//    à dire. La télé redessine le personnage et le squelette, et parle.
import { dessinerSquelette } from "./correcteur.js";

const trouver = (id) => document.getElementById(id);
const zones = ["tv-depart", "tv-code", "tv-seance"];
function montrer(zone) {
    for (const id of zones) trouver(id).hidden = id !== zone;
}

for (const logo of document.querySelectorAll(".tv-logo")) {
    if (typeof creerLogo === "function") logo.append(creerLogo());
}

let canalCode = null;
let canauxAuto = [];      // 30 décembre 2026 : les téléphones qui connaissent cet écran (compte, mémoire)
let canalSeance = null;
let presence = null;
let surveillance = null;
let derniereNouvelle = 0;
let dernierePosture = "";
let dernierSqueletteRecu = 0;
let voixDemandee = { personnage: "femme", ton: "doux" };

// La voix enregistrée suit le personnage et le ton choisis sur le téléphone.
// (voix.js lit ces deux fonctions au moment de parler.)
window.personnageVoix = () => voixDemandee.personnage;
window.tonVoixUtilise = () => voixDemandee.ton;

function fermerCanaux() {
    for (const canal of [canalCode, ...canauxAuto, canalSeance]) if (canal) clientSupabase.removeChannel(canal);
    canalCode = null;
    canauxAuto = [];
    canalSeance = null;
    clearInterval(presence);
    clearInterval(surveillance);
}

// Le QR code : l'adresse de Practice avec le code (seance.html?tele=1234), dessinée en SVG.
function dessinerQr(code) {
    const zone = trouver("tv-qr");
    zone.textContent = "";
    const modules = creerQr(adresseQrTele(window.location.origin + window.location.pathname.replace(/\/[^/]*$/, ""), code));
    if (!modules) return;
    const cote = modules.length + 8;
    const ns = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", "0 0 " + cote + " " + cote);
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("shape-rendering", "crispEdges");
    const fond = document.createElementNS(ns, "rect");
    fond.setAttribute("class", "qr-fond");
    fond.setAttribute("width", cote);
    fond.setAttribute("height", cote);
    const trait = document.createElementNS(ns, "path");
    trait.setAttribute("class", "qr-trait");
    trait.setAttribute("d", cheminSvgQr(modules));
    svg.append(fond, trait);
    zone.append(svg);
}

// Un téléphone dit « bonjour » (par le code ou par le compte) : on lui donne une séance
// secrète, et on n'écoute plus ni le code ni le compte (un seul téléphone à la fois).
let enTrainDAccepter = false;
function accepterTelephone(canal) {
    if (enTrainDAccepter) return;
    enTrainDAccepter = true;
    const seance = identifiantSeanceTele(crypto.getRandomValues(new Uint8Array(16)));
    // La clé de cet écran part avec : le téléphone s'en souviendra pour la prochaine fois.
    canal.send({ type: "broadcast", event: "accepte", payload: { seance, cle: cleDeCetEcran() } }).then(() => {
        // On garde les canaux une seconde et demie, le temps que le message parte.
        for (const ancien of [canalCode, ...canauxAuto]) if (ancien) setTimeout(() => clientSupabase.removeChannel(ancien), 1500);
        canalCode = null;
        canauxAuto = [];
        enTrainDAccepter = false;
        ouvrirSeance(seance);
    }).catch(() => { enTrainDAccepter = false; });
}

// La clé de cet écran (128 bits, gardée dans ce navigateur) : le téléphone qui s'est relié une
// fois s'en souvient, et la fois suivante il se relie tout seul, même sans compte.
const CLE_ECRAN_TELE = "iaYoga.teleCle";
function cleDeCetEcran() {
    try {
        const actuelle = localStorage.getItem(CLE_ECRAN_TELE);
        if (secretTeleValide(actuelle)) return actuelle;
        const nouvelle = identifiantSeanceTele(crypto.getRandomValues(new Uint8Array(16)));
        localStorage.setItem(CLE_ECRAN_TELE, nouvelle);
        return nouvelle;
    } catch (erreur) {
        return undefined; // navigation privée : pas de mémoire, le code et le QR code suffisent
    }
}

// Attendre un téléphone qui connaît cet écran : par sa clé, ou par le même compte.
function attendreSur(nom, quandPret) {
    const canalAuto = clientSupabase.channel(nom, { config: { broadcast: { self: false } } });
    canalAuto.on("broadcast", { event: "bonjour" }, () => { if (canauxAuto.includes(canalAuto)) accepterTelephone(canalAuto); });
    canalAuto.subscribe((statut) => {
        if (statut === "SUBSCRIBED" && canauxAuto.includes(canalAuto)) {
            canalAuto.send({ type: "broadcast", event: "prete", payload: {} }).catch(() => {});
            if (quandPret) quandPret();
        }
    });
    canauxAuto.push(canalAuto);
}

let attenteCompte = 0;   // un nouveau code annule l'attente précédente
async function ecouterTelephonesConnus() {
    const numero = ++attenteCompte;
    const memoire = canalMemoireTele(cleDeCetEcran());
    if (memoire) attendreSur(memoire);
    const zone = trouver("tv-compte");
    const profil = typeof utilisateurConnecte === "function" ? await utilisateurConnecte() : null;
    if (!profil) {
        zone.hidden = false;
        zone.textContent = "Once connected, your phone remembers this screen: next time, it connects by itself. Signed in with the same account on both, even a new phone does.";
        return;
    }
    const secret = await secretTeleDuCompte(true);
    const nom = canalCompteTele(secret);
    if (!nom || numero !== attenteCompte || canalSeance || trouver("tv-code").hidden) return;
    attendreSur(nom, () => {
        zone.hidden = false;
        zone.textContent = "Signed in as " + profil.nom + ": your phone connects by itself when you open Practice, Align or the Check-up with the same account.";
    });
}

function nouveauCode() {
    fermerCanaux();
    enTrainDAccepter = false;
    montrer("tv-code");
    const code = codeTeleAleatoire(crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
    trouver("tv-chiffres").textContent = code.split("").join(" ");
    trouver("tv-chiffres").setAttribute("aria-label", "Code " + code);
    dessinerQr(code);
    if (!clientSupabase) {
        trouver("tv-message-code").textContent = "No internet connection: this screen needs internet to connect to your phone.";
        return;
    }
    canalCode = clientSupabase.channel(canalCodeTele(code), { config: { broadcast: { self: false } } });
    canalCode.on("broadcast", { event: "bonjour" }, () => { if (canalCode) accepterTelephone(canalCode); });
    ecouterTelephonesConnus();
    canalCode.subscribe((statut) => {
        if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT") {
            trouver("tv-message-code").textContent = "The connection isn't available right now. Check the internet connection, then tap “New code”.";
        }
    });
}

function ouvrirSeance(seance) {
    canalSeance = clientSupabase.channel(canalSeanceTele(seance), { config: { broadcast: { self: false } } });
    const recevoir = (type, traiter) => canalSeance.on("broadcast", { event: type }, ({ payload }) => {
        if (!validerMessageTele(type, payload)) return;
        derniereNouvelle = Date.now();
        traiter(payload);
    });
    recevoir("etat", afficherEtat);
    recevoir("squelette", afficherSquelette);
    recevoir("voix", direTexte);
    recevoir("au-revoir", () => {
        arreterVoix();
        nouveauCode();
    });
    canalSeance.subscribe((statut) => {
        if (statut === "SUBSCRIBED") {
            const direPresent = () => canalSeance && canalSeance.send({ type: "broadcast", event: "present", payload: {} }).catch(() => {});
            direPresent();
            presence = setInterval(direPresent, PRESENCE_TELE);
        }
    });
    derniereNouvelle = Date.now();
    surveillance = setInterval(() => {
        if (Date.now() - derniereNouvelle > SILENCE_MAX_TELE) {
            arreterVoix();
            nouveauCode();
            trouver("tv-message-code").textContent = "The phone is no longer connected. Type this new code on your phone to continue.";
        }
    }, 2000);
    montrer("tv-seance");
    trouver("tv-titre").textContent = "Connected";
    trouver("tv-nom").textContent = "Start your session on your phone";
    trouver("tv-details").textContent = "";
}

// --- L'affichage de l'état ---
function texte(id, valeur) {
    const element = trouver(id);
    const propre = valeur || "";
    if (element.textContent !== propre) element.textContent = propre;
}

function afficherEtat(etat) {
    texte("tv-titre", etat.titre);
    texte("tv-compteur", etat.compteur || etat.temps || "");
    const posture = etat.posture ? trouverPosture(etat.posture) : null;
    texte("tv-nom", posture ? posture.nom : etat.attente ? "Choose your poses on your phone" : "");
    texte("tv-details", etat.details);
    texte("tv-respiration", etat.respiration);
    texte("tv-temps", etat.mode === "circuit" ? etat.temps : "");
    texte("tv-suivante", etat.suivante ? (etat.mode === "seance" ? "Next: " + etat.suivante : etat.suivante) : "");
    trouver("tv-pause").hidden = !(etat.mode === "seance" && etat.enPause && !etat.termine);
    trouver("tv-progression").style.width = Math.max(0, Math.min(100, Number(etat.progression) || 0)) + "%";
    if (etat.rythme) document.documentElement.style.setProperty("--duree-respiration", Number(etat.rythme) + "s");
    trouver("tv-seance").dataset.mode = etat.mode || "";
    trouver("tv-souffle").hidden = etat.mode !== "seance";
    trouver("tv-souffle").classList.toggle("respire", etat.mode === "seance" && !etat.enPause && !etat.termine);
    if (etat.termine) texte("tv-nom", etat.mode === "seance" ? "Well done!" : "Check-up done");

    // Le personnage : redessiné seulement quand la posture (ou sa forme) change.
    if (posture) {
        const cle = [posture.id, etat.cote, etat.vue, etat.phase].join("|");
        if (cle !== dernierePosture) {
            dernierePosture = cle;
            const cote = posturePourCote(posture, etat.cote);
            const dessin = posture.dynamique && etat.phase === 1 && cote.avatarB
                ? dessinerAvatar(cote.avatarB)
                : dessinerPosture(cote, etat.vue || vueParDefaut(posture));
            trouver("tv-scene").replaceChildren(dessin);
            marquerZonesTravaillees(trouver("tv-scene"), posture);
        }
    }

    // La caméra du téléphone : l'état et les conseils (le squelette arrive à part).
    trouver("tv-camera").hidden = !etat.camera && Date.now() - dernierSqueletteRecu > 2000;
    trouver("tv-camera").dataset.cadrage = etat.cadrage || "";
    texte("tv-statut", etat.statut);
    const liste = trouver("tv-conseils");
    const conseils = Array.isArray(etat.conseils) ? etat.conseils.slice(0, 3) : [];
    if (liste.dataset.textes !== conseils.join("\n")) {
        liste.dataset.textes = conseils.join("\n");
        liste.replaceChildren(...conseils.map((t) => {
            const li = document.createElement("li");
            li.textContent = t;
            return li;
        }));
    }
}

const calque = trouver("tv-squelette");
const contexte = calque.getContext("2d");
function afficherSquelette(message) {
    if (!message.points) {
        contexte.clearRect(0, 0, calque.width, calque.height);
        return;
    }
    trouver("tv-camera").hidden = false;
    dernierSqueletteRecu = Date.now();
    const largeur = Math.max(100, Math.min(2000, Number(message.l) || 480));
    const hauteur = Math.max(100, Math.min(2000, Number(message.h) || 640));
    if (calque.width !== largeur) calque.width = largeur;
    if (calque.height !== hauteur) calque.height = hauteur;
    calque.style.aspectRatio = largeur + " / " + hauteur;
    dessinerSquelette(contexte, decompacterPointsTele(message.points), message.resultats || []);
}

// --- La voix ---
function direTexte(message) {
    voixDemandee = {
        personnage: message.personnage === "homme" ? "homme" : "femme",
        ton: message.ton === "dynamique" ? "dynamique" : "doux",
    };
    parler(message.texte);
}

let verrouEcran = null;
async function garderEcranAllume() {
    if (!("wakeLock" in navigator) || verrouEcran) return;
    try {
        verrouEcran = await navigator.wakeLock.request("screen");
        verrouEcran.addEventListener("release", () => { verrouEcran = null; });
    } catch (erreur) { /* pas permis : l'écran suivra ses propres réglages */ }
}
// Le navigateur rend le verrou quand on change d'onglet : on le redemande au retour.
document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "visible" && trouver("tv-depart").hidden) garderEcranAllume();
});

trouver("tv-commencer").addEventListener("click", () => {
    // Le son doit être autorisé par un geste de la personne (navigateurs, télés).
    if (window.speechSynthesis) {
        const vide = new SpeechSynthesisUtterance(" ");
        vide.volume = 0;
        speechSynthesis.speak(vide);
    }
    if (typeof changerVoix === "function") changerVoix(true);
    // Plein écran et écran toujours allumé (ordinateur, télé), si le navigateur le permet.
    if (document.documentElement.requestFullscreen) document.documentElement.requestFullscreen().catch(() => {});
    garderEcranAllume();
    nouveauCode();
});
trouver("tv-nouveau-code").addEventListener("click", nouveauCode);
window.addEventListener("pagehide", () => {
    if (canalSeance) canalSeance.send({ type: "broadcast", event: "au-revoir", payload: {} }).catch(() => {});
});

// --- 30 décembre 2026 : le Chromecast (préparé, voir cast.js et LISEZ-MOI-CHROMECAST.md) ---
// Le Chromecast ouvre tv.html?cast=1. Pas de toucher possible : on montre tout de suite le
// code (et le QR code), et on attend la séance secrète envoyée par le téléphone qui caste.
const ESPACE_CAST_TV = "urn:x-cast:app.yogavela.tv";

function demarrerRecepteurCast() {
    const script = document.createElement("script");
    script.src = "https://www.gstatic.com/cast/sdk/libs/caf_receiver/v3/cast_receiver_framework.js";
    script.addEventListener("load", () => {
        if (!window.cast || !cast.framework) return;
        const contexte = cast.framework.CastReceiverContext.getInstance();
        contexte.addCustomMessageListener(ESPACE_CAST_TV, (evenement) => {
            const message = evenement.data;
            if (!message || message.type !== "relier" || !identifiantSeanceValide(message.seance)) return;
            arreterVoix();
            fermerCanaux();
            ouvrirSeance(message.seance);
        });
        const options = new cast.framework.CastReceiverOptions();
        options.disableIdleTimeout = true; // une séance de yoga dure plus que l'attente par défaut
        options.customNamespaces = { [ESPACE_CAST_TV]: cast.framework.system.MessageType.JSON };
        contexte.start(options);
    });
    document.head.append(script);
    if (typeof changerVoix === "function") changerVoix(true);
    nouveauCode();
}

if (new URLSearchParams(window.location.search).get("cast") === "1") demarrerRecepteurCast();

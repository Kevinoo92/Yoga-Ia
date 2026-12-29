// La page « Alignment Check-up » (version 35) : 3 ou 4 postures à la suite, 30 secondes
// chacune, puis un récapitulatif. Les règles sont dans circuit-regles.js, la caméra dans
// correcteur.js, le bilan par IA (compris dans le prix) dans ia-alignement.js.
import { demarrerCorrection, afficherConseils, verifierCreditsCamera, payerSeanceCamera, messageErreurCamera } from "./correcteur.js";

const trouver = (id) => document.getElementById(id);
const video = trouver("video");
const calque = trouver("calque");
const statut = trouver("statut");
const listeConseils = trouver("conseils");
const boutonDemarrer = trouver("bouton-demarrer");
const boutonAutres = trouver("bouton-autres");

const INTERVALLE = 250;        // on fait avancer le circuit 4 fois par seconde
const MESURE_PERIMEE = 2000;   // plus de mesure depuis 2 s (onglet caché…) : personne n'est vu

// --- 1. Le choix des postures ---

let nombre = REGLAGES_CIRCUIT.NOMBRE;
let circuit = null;

function profilCircuit() {
    const brut = lireQuiz();
    const reponses = brut && !brut.passe ? validerReponsesQuiz(brut) : null;
    return { niveau: niveauDePratique(), zones: reponses ? reponses.zones : [] };
}

function choisirCircuit() {
    const { niveau, zones } = profilCircuit();
    circuit = composerCircuit({ niveau, zones, nombre, tendances: toutesLesTendances(lireHistoriqueAlignement()) });
    afficherChoix(niveau, zones);
}

function afficherChoix(niveau, zones) {
    const vide = circuit.postures.length === 0;
    trouver("intro-circuit").textContent = vide
        ? "With the areas you want to look after, there aren't enough poses for a check-up. You can still check one pose at a time."
        : (niveau ? "Chosen for your level: " + niveau + "." : "No practice profile yet: we start with beginner poses.") +
            (circuit.habituelles.length > 0 ? " Your usual points are included." : "") +
            (zones.length > 0 ? " The areas you want to look after are respected." : "");
    trouver("choix-postures").replaceChildren(...circuit.postures.map((posture) => {
        const element = creerElement("li", "posture-circuit");
        const dessin = creerElement("div", "dessin-alignement");
        dessin.append(dessinerPosture(posture));
        const infos = creerElement("div", "infos-circuit");
        infos.append(creerElement("strong", "", posture.nom), creerElement("span", "compteur",
            posture.niveau + (posture.deuxCotes ? " · 15 s each side" : " · " + REGLAGES_CIRCUIT.TENUE + " s")));
        if (circuit.habituelles.includes(posture.id)) infos.append(creerElement("span", "badge badge-habituel", "Your usual point"));
        element.append(dessin, infos);
        return element;
    }));
    trouver("vue-circuit").textContent = vide ? "" : circuit.vue === "face"
        ? "📱 Put your phone in front of you, so it sees your whole body. You won't need to move it."
        : "📱 Put your phone to your side, so it sees your whole body in profile. You won't need to move it.";
    boutonDemarrer.disabled = vide;
    boutonAutres.hidden = vide;
    for (const bouton of document.querySelectorAll("#nombre-postures button")) {
        bouton.setAttribute("aria-pressed", Number(bouton.dataset.nombre) === nombre);
    }
}

trouver("nombre-postures").append(...REGLAGES_CIRCUIT.NOMBRES.map((n) => {
    const bouton = creerElement("button", "puce", n + " poses");
    bouton.type = "button";
    bouton.dataset.nombre = n;
    bouton.addEventListener("click", () => {
        nombre = n;
        choisirCircuit();
    });
    return bouton;
}));
boutonAutres.addEventListener("click", choisirCircuit);
// À la connexion, le profil et l'historique changent.
window.addEventListener("yogavela:compte", () => {
    if (!enCours && !trouver("zone-preparation").hidden) choisirCircuit();
});

// --- 2. Le déroulé ---

brancherBoutonsVoix(trouver("bouton-voix"), trouver("bouton-coaching"));
const coach = creerCoach(performance.now() / 1000);

let enCours = false;
let etat = null;
let controleCamera = null;
let minuterie = null;
let dernierTic = 0;
let derniereMesure = null;  // { temps, vu, bienPlace }
let mesures = {};           // par posture : les chiffres de la tenue
let avant = {};             // les notes et tendances d'avant ce circuit
let enPause = false;
// Payé mais aucune posture terminée (arrêt tout de suite, panne) : on peut recommencer
// sur cette page sans repayer.
let creditEnAttente = false;
let verrou = null;

async function garderEcranAllume(oui) {
    try {
        if (oui && !verrou && "wakeLock" in navigator && document.visibilityState === "visible") {
            verrou = await navigator.wakeLock.request("screen");
            verrou.addEventListener("release", () => { verrou = null; });
        } else if (!oui && verrou) {
            await verrou.release();
            verrou = null;
        }
    } catch (erreur) {
        verrou = null; // batterie faible ou navigateur trop ancien
    }
}
document.addEventListener("visibilitychange", () => {
    if (enCours && document.visibilityState === "visible") garderEcranAllume(true);
});

const postureDuMoment = () => circuit.postures[etat.index];

function montrer(zone) {
    for (const id of ["zone-preparation", "zone-circuit", "zone-recap"]) trouver(id).hidden = id !== zone;
    document.body.classList.toggle("seance-active", zone === "zone-circuit");
    window.scrollTo(0, 0);
}

// L'iPhone n'accepte la voix que si elle a commencé pendant un clic.
function preparerVoix() {
    if (voixActive && window.speechSynthesis) speechSynthesis.speak(new SpeechSynthesisUtterance(""));
}

boutonDemarrer.addEventListener("click", async () => {
    boutonDemarrer.disabled = boutonAutres.disabled = true;
    const note = trouver("message-depart");
    const liberer = () => { boutonDemarrer.disabled = boutonAutres.disabled = false; };
    if (typeof preparerAudio === "function") preparerAudio();
    preparerVoix();
    if (!creditEnAttente && !(await verifierCreditsCamera("circuit"))) {
        liberer();
        return;
    }
    note.textContent = "Please allow the camera. The first time, the AI model takes a moment to load…";
    // On prépare l'état avant la caméra : elle demande tout de suite la posture du moment.
    etat = creerEtatCircuit();
    mesures = {};
    derniereMesure = null;
    avant = {};
    for (const posture of circuit.postures) avant[posture.id] = reglagesCorrection(posture).tendances;
    montrer("zone-circuit"); // la vidéo doit être visible pour démarrer
    statut.textContent = note.textContent;
    afficherPosture();
    try {
        const controle = await demarrerCorrection({
            video, calque,
            obtenirPosture: postureDuMoment,
            surResultats: recevoirResultats,
            enregistrer: () => enCours && !enPause && mesureEnCoursCircuit(etat),
        });
        if (!creditEnAttente && !(await payerSeanceCamera(controle, note, "circuit"))) {
            montrer("zone-preparation");
            liberer();
            return;
        }
        creditEnAttente = true;
        controleCamera = controle;
    } catch (erreur) {
        console.error(erreur);
        montrer("zone-preparation");
        note.textContent = messageErreurCamera(erreur);
        liberer();
        return;
    }
    note.textContent = "";
    liberer();
    enCours = true;
    enPause = false;
    garderEcranAllume(true);
    dernierTic = performance.now();
    minuterie = setInterval(avancer, INTERVALLE);
    annoncerPreparation();
});

function recevoirResultats(resultats, angles, bilan) {
    derniereMesure = { temps: performance.now(), vu: resultats !== null, bienPlace: resultats !== null && !(bilan && bilan.placement) };
    if (!enCours || enPause) return;
    const mesure = mesureEnCoursCircuit(etat);
    if (mesure && voixActive && coachingActif) {
        const phrase = analyserPourCoach(coach, resultats, performance.now() / 1000, voixOccupee());
        if (phrase) parler(phrase);
    }
    if (resultats === null) {
        listeConseils.replaceChildren();
        statut.textContent = etat.phase === "tenue" ? "The timer is waiting for you: step back into the picture."
            : "Step back so your whole body is in the picture.";
        return;
    }
    afficherConseils(listeConseils, resultats);
    if (bilan && bilan.placement) statut.textContent = bilan.placement;
    else if (etat.phase === "preparation") statut.textContent = "I can see you. Get into the pose…";
    else if (!mesure) statut.textContent = "Switch sides…";
    else statut.textContent = bilan && bilan.note !== null ? "Alignment " + bilan.note + "%" : "Keep breathing.";
    // Seulement des chiffres, et seulement quand la personne est bien placée.
    if (mesure && !(bilan && bilan.placement) && resultats.some((r) => typeof r.angle === "number")) {
        const id = postureDuMoment().id;
        (mesures[id] = mesures[id] || []).push({
            angles,
            regles: resultats.map((r) => ({ mesure: r.regle.mesure, angle: r.angle, statut: r.statut })),
            note: bilan ? bilan.note : null,
        });
    }
}

function avancer() {
    const maintenant = performance.now();
    const secondes = Math.min(1, (maintenant - dernierTic) / 1000);
    dernierTic = maintenant;
    if (!enCours || enPause) return;
    const fraiche = derniereMesure && maintenant - derniereMesure.temps < MESURE_PERIMEE;
    const vu = Boolean(fraiche && derniereMesure.vu);
    const evenements = avancerCircuit(etat, circuit.postures, secondes, { vu, bienPlace: Boolean(fraiche && derniereMesure.bienPlace) });
    for (const evenement of evenements) traiter(evenement);
    if (enCours) afficherTemps();
}

function traiter(evenement) {
    if (evenement === "aide") {
        parler("I can't see your whole body from the right side yet. Step back a little, or tap Start now.");
    } else if (evenement === "tenue") {
        commencerLaTenue();
    } else if (evenement === "cote") {
        parler("Switch sides.");
        afficherPosture();
    } else if (evenement === "fin-posture") {
        creditEnAttente = false; // une posture est faite : le circuit est utilisé
        jouerSignalCadrage();
    } else if (evenement === "preparation") {
        annoncerPreparation();
    } else if (evenement === "fini") {
        finir();
    }
}

function annoncerPreparation() {
    const posture = postureDuMoment();
    listeConseils.replaceChildren();
    afficherPosture();
    const debut = etat.index === 0 ? "First pose: " : etat.index === circuit.postures.length - 1 ? "Last pose: " : "Next pose: ";
    parler(debut + posture.nom + ". " + (circuit.vue === "face" ? "Face the camera." : "Stay sideways to the camera."));
}

function commencerLaTenue() {
    const posture = postureDuMoment();
    coach.intervalle = reglagesCorrection(posture).intervalle;
    reinitialiserCoach(coach, performance.now() / 1000);
    parler(posture.deuxCotes ? "Hold. Fifteen seconds on each side." : "Hold for thirty seconds. Keep breathing.");
    afficherPosture();
}

// 28 décembre 2026 : ce que la télé reliée affiche (ecran-tele.js), du texte seulement.
window.etatPourTele = () => {
    const zoneRecap = !trouver("zone-recap").hidden;
    if (!circuit || !etat) return { mode: "circuit", titre: "Alignment Check-up", attente: true, ...etatCameraPourTele() };
    const posture = postureDuMoment();
    return {
        mode: "circuit",
        titre: "Alignment Check-up",
        posture: posture.id,
        cote: etat.cote || null,
        details: trouver("numero-posture").textContent + " · " + trouver("cote-circuit").textContent,
        temps: trouver("temps-circuit").textContent,
        progression: parseFloat(trouver("barre-circuit").style.width) || 0,
        suivante: trouver("suivante-posture").textContent,
        termine: zoneRecap,
        ...etatCameraPourTele(),
    };
};

function afficherPosture() {
    const posture = postureDuMoment();
    trouver("numero-posture").textContent = "Pose " + (etat.index + 1) + " of " + circuit.postures.length;
    trouver("nom-posture").textContent = posture.nom;
    trouver("sanskrit-posture").textContent = posture.nomSanskrit;
    trouver("modele").replaceChildren(dessinerPosture(posturePourCote(posture, etat.cote)));
    const suivante = circuit.postures[etat.index + 1];
    trouver("suivante-posture").textContent = suivante ? "Then: " + suivante.nom : "Last pose";
    trouver("points-circuit").replaceChildren(...circuit.postures.map((p, i) =>
        creerElement("span", i < etat.index ? "fait" : i === etat.index ? "actuel" : "")));
    afficherTemps();
    if (typeof liaisonTele !== "undefined") liaisonTele.signaler();
}

function afficherTemps() {
    const tenue = etat.phase === "tenue";
    const reste = Math.max(0, Math.ceil(REGLAGES_CIRCUIT.TENUE - etat.temps));
    trouver("temps-circuit").textContent = tenue ? reste + " s" : "Get ready";
    trouver("cote-circuit").textContent = !tenue ? "" : etat.cote === "R" ? "Right side" : etat.cote === "L" ? "Left side" : "Hold";
    trouver("barre-circuit").style.width = (tenue ? Math.min(100, (100 * etat.temps) / REGLAGES_CIRCUIT.TENUE) : 0) + "%";
    trouver("bouton-maintenant").hidden = tenue;
}

trouver("bouton-maintenant").addEventListener("click", () => {
    if (!enCours || etat.phase !== "preparation") return;
    commencerTenueCircuit(etat, postureDuMoment());
    commencerLaTenue();
});

trouver("bouton-passer").addEventListener("click", () => {
    if (enCours) traiter(postureSuivanteCircuit(etat, circuit.postures));
});

trouver("bouton-arreter").addEventListener("click", async () => {
    if (!enCours) return;
    enPause = true;
    arreterVoix();
    const oui = await demanderConfirmation({
        titre: "Stop the check-up?",
        texte: rienDeFait() ? "You haven't finished a pose yet: you can start again on this page without using more credits."
            : "You'll see the recap of the poses you've done. A new check-up will use credits again.",
        oui: "Stop",
        non: "Keep going",
    });
    enPause = false;
    if (oui && enCours) finir();
});

// Payé, mais aucune posture finie ni mesurée : recommencer sera gratuit sur cette page.
function rienDeFait() {
    return creditEnAttente && bilanCircuit(circuit.postures, mesures).lignes.every((l) => !l.mesuree);
}

function eteindre() {
    enCours = false;
    clearInterval(minuterie);
    garderEcranAllume(false);
    if (controleCamera) controleCamera.arreter(); // garde aussi la dernière trace dans l'historique
    controleCamera = null;
    listeConseils.replaceChildren();
}

function finir() {
    eteindre();
    const bilan = bilanCircuit(circuit.postures, mesures,
        Object.fromEntries(Object.entries(avant).map(([id, t]) => [id, t ? t.derniereNote : null])));
    if (rienDeFait()) {
        trouver("message-depart").textContent = "Check-up stopped. You can start again on this page without using more credits.";
        montrer("zone-preparation");
        return;
    }
    creditEnAttente = false;
    afficherRecap(bilan);
    montrer("zone-recap");
    parler("Check-up complete. Well done. " + (bilan.priorite
        ? "One thing to work on, in " + bilan.priorite.posture.nom + ": " + bilan.priorite.point.message : ""));
}

// --- 3. Le récapitulatif ---

function afficherRecap(bilan) {
    trouver("note-circuit").textContent = bilan.moyenne === null ? "" : "Average alignment: " + bilan.moyenne + "%";
    const priorite = trouver("priorite-circuit");
    priorite.replaceChildren();
    if (bilan.priorite) {
        priorite.append(creerElement("strong", "", "🎯 Work on this first: "),
            bilan.priorite.posture.nom + ". " + bilan.priorite.point.message);
    } else {
        priorite.textContent = bilan.moyenne === null
            ? "I couldn't measure your poses well enough this time. Try more light, and step back a little."
            : "🎉 All the points we checked were in the right range. Beautiful practice!";
    }
    trouver("lignes-recap").replaceChildren(...bilan.lignes.map((ligne) => {
        const element = creerElement("li", "posture-circuit");
        const dessin = creerElement("div", "dessin-alignement");
        dessin.append(dessinerPosture(ligne.posture));
        const infos = creerElement("div", "infos-circuit");
        infos.append(creerElement("strong", "", ligne.posture.nom));
        if (!ligne.mesuree) {
            infos.append(creerElement("span", "compteur", "Not measured (skipped, or not seen well enough)"));
        } else {
            infos.append(creerElement("span", "", ligne.point ? ligne.point.message : "✓ Nicely aligned"));
            if (ligne.avant !== null) infos.append(creerElement("span", "compteur", "Last time: " + ligne.avant + "%"));
        }
        element.append(dessin, infos);
        if (ligne.note !== null) element.append(creerElement("span", "note-posture-circuit", ligne.note + "%"));
        return element;
    }));
    const pourIA = circuit.postures.filter((p) => (mesures[p.id] || []).length >= LIMITES_ALIGNEMENT_IA.ECHANTILLONS_MIN)
        .map((posture) => ({ posture, resume: resumerEchantillons(mesures[posture.id]), tendances: avant[posture.id] }));
    creerBilanCircuitIA(trouver("bilan-ia"), pourIA);
}

trouver("bouton-nouveau").addEventListener("click", () => {
    arreterVoix();
    choisirCircuit();
    montrer("zone-preparation");
});

choisirCircuit();

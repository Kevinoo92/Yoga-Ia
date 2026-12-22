// « 📺 TV view » (version 41, idée du comparatif) : la page Practice en grand, pour la télé.
//
// Le téléphone (ou l'ordinateur) partage son écran avec la télé : « Recopie de l'écran »
// (AirPlay) sur iPhone, « Caster l'onglet » dans Chrome, « Smart View » ou « Cast » sur Android.
// Cette vue range alors la séance pour un écran couché et lointain : le personnage en très grand
// à gauche, le nom de la posture, la respiration et les conseils en gros à droite ; plus de
// bannière, ni de carrousel, ni de réglages. Les commandes restent (en petit) pour le téléphone.
// Pas de nouvelle connexion ni d'appli à installer : tout passe par le partage d'écran du système.

const CLE_AIDE_TELE = "iaYoga.teleAide";

// Comment partager l'écran selon l'appareil (fonction pure, testée).
function conseilPartageEcran(agent = "") {
    if (/iPhone|iPad|iPod/i.test(agent)) {
        return "On your iPhone: open Control Center, tap Screen Mirroring, then choose your TV (AirPlay). Turn your phone sideways.";
    }
    if (/Android/i.test(agent)) {
        return "On Android: swipe down twice, then tap Cast, Smart View or Screen Cast and choose your TV. Turn your phone sideways.";
    }
    if (/Macintosh/i.test(agent) && !/Chrome/i.test(agent)) {
        return "On a Mac: click Control Center, then Screen Mirroring, and choose your TV (AirPlay).";
    }
    return "In Chrome: menu ⋮, then Cast…, and choose your TV (Chromecast). Or connect your computer to the TV with an HDMI cable.";
}

function teleActive() {
    return document.body.classList.contains("mode-tele");
}

function changerVueTele(oui) {
    document.body.classList.toggle("mode-tele", oui);
    const bouton = document.getElementById("bouton-tele");
    if (bouton) {
        bouton.setAttribute("aria-pressed", String(oui));
        bouton.textContent = oui ? "📺 TV view on" : "📺 TV view";
    }
    // Le plein écran, là où le navigateur le permet (pas sur iPhone : la vue marche quand même).
    const racine = document.documentElement;
    if (oui && !document.fullscreenElement && racine.requestFullscreen) {
        racine.requestFullscreen().catch(() => { /* refusé : la vue reste en grand dans la page */ });
    }
    if (!oui && document.fullscreenElement && document.exitFullscreen) {
        document.exitFullscreen().catch(() => {});
    }
    window.dispatchEvent(new Event("resize")); // le personnage reprend sa taille
}

// La première fois : comment envoyer l'image sur la télé.
function montrerAideTele() {
    const fenetre = creerFenetre("📺 Practise on your TV", "fenetre-tele");
    const bouton = creerElement("button", "bouton-principal", "Got it");
    bouton.type = "button";
    bouton.addEventListener("click", () => fenetre.close());
    const boutons = creerElement("div", "boutons-fenetre");
    boutons.append(bouton);
    fenetre.append(
        creerElement("p", "", "The TV view shows the figure and the pose in large. To see it on your TV, share your screen:"),
        creerElement("p", "conseil-tele", conseilPartageEcran(navigator.userAgent)),
        creerElement("p", "compteur", "The voice and the sounds play on the TV too. To leave the TV view: “✕ Exit TV view” or the Esc key."),
        boutons,
    );
    document.body.append(fenetre);
    fenetre.showModal();
    bouton.focus();
}

function brancherVueTele() {
    const bouton = document.getElementById("bouton-tele");
    if (!bouton) return;
    // Le bouton pour sortir, toujours visible en vue télé.
    const sortir = creerElement("button", "sortir-tele", "✕ Exit TV view");
    sortir.type = "button";
    sortir.addEventListener("click", () => changerVueTele(false));
    document.body.append(sortir);

    bouton.addEventListener("click", () => {
        const oui = !teleActive();
        changerVueTele(oui);
        if (oui && !lireStockage(CLE_AIDE_TELE, false)) {
            ecrireStockage(CLE_AIDE_TELE, true);
            montrerAideTele();
        }
    });
    document.addEventListener("keydown", (evenement) => {
        if (evenement.key === "Escape" && teleActive() && !document.querySelector("dialog[open]")) changerVueTele(false);
    });
}

if (typeof document !== "undefined" && document.getElementById("bouton-tele")) brancherVueTele();

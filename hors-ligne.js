// Le mode hors-ligne côté page : enregistrer le service worker (sw.js),
// proposer les nouvelles versions, afficher « Offline » quand il n'y a pas
// de réseau, et renvoyer la file d'attente à Supabase au retour d'internet.

// --- 1. Le service worker : seulement sur la version mise en ligne ---
// En développement (npx serve, localhost), un service worker garderait
// d'anciens fichiers et on ne verrait plus ses changements : on ne l'utilise
// donc pas, sauf si on ajoute « ?sw=on » à l'adresse pour le tester.
function serviceWorkerVoulu() {
    const enLocal = ["localhost", "127.0.0.1"].includes(window.location.hostname);
    const parametre = new URLSearchParams(window.location.search).get("sw");
    try {
        if (parametre === "on") sessionStorage.setItem("iaYoga.swLocal", "on");
        if (parametre === "off") sessionStorage.removeItem("iaYoga.swLocal");
    } catch (erreur) { /* navigation privée : tant pis */ }
    const demandeEnLocal = (() => { try { return sessionStorage.getItem("iaYoga.swLocal") === "on"; } catch (e) { return false; } })();
    if (dansAppli()) return false; // l'appli contient déjà tous ses fichiers
    return VERSION_APPLI !== "dev" && (!enLocal || demandeEnLocal);
}

async function demarrerServiceWorker() {
    if (!("serviceWorker" in navigator)) return;
    if (!serviceWorkerVoulu()) {
        // On retire un éventuel ancien service worker resté d'un essai.
        const anciens = await navigator.serviceWorker.getRegistrations();
        for (const ancien of anciens) await ancien.unregister();
        return;
    }
    const enregistrement = await navigator.serviceWorker.register("sw.js");

    // Une nouvelle version est déjà prête (téléchargée lors d'une visite précédente).
    if (enregistrement.waiting && navigator.serviceWorker.controller) proposerMiseAJour(enregistrement.waiting);

    // Une nouvelle version arrive pendant qu'on utilise l'appli.
    enregistrement.addEventListener("updatefound", () => {
        const nouveau = enregistrement.installing;
        nouveau.addEventListener("statechange", () => {
            if (nouveau.state === "installed" && navigator.serviceWorker.controller) proposerMiseAJour(nouveau);
        });
    });

    // On vérifie s'il y a du nouveau à chaque ouverture de page.
    enregistrement.update().catch(() => { /* pas de réseau : on réessaiera */ });
}

// Une séance Practice est-elle en cours ? (seanceEnCours vient de seance.js)
function seanceEnCoursSurLaPage() {
    return typeof seanceEnCours === "function" && seanceEnCours();
}

// Quand la nouvelle version prend la main, on recharge la page une seule fois,
// mais jamais au milieu d'une séance : on attend qu'elle soit finie.
let rechargementFait = false;
if ("serviceWorker" in navigator) {
    navigator.serviceWorker.addEventListener("controllerchange", function recharger() {
        if (rechargementFait) return;
        if (seanceEnCoursSurLaPage()) {
            setTimeout(recharger, 2000);
            return;
        }
        rechargementFait = true;
        window.location.reload();
    });
}

// --- 2. Le bandeau « New version available » ---
// Le bandeau doit rester visible et cliquable même quand une fenêtre (dialog)
// est ouverte par-dessus la page. Deux outils pour ça :
// - « popover » : le bandeau passe dans la « couche du dessus » du navigateur,
//   au-dessus de tout le reste ;
// - une fenêtre « modale » rend le reste de la page inactif : quand une fenêtre
//   s'ouvre, on range donc le bandeau DANS cette fenêtre, et on le ressort à sa fermeture.

let bandeauMiseAJour = null;

function placerBandeauMiseAJour() {
    const bandeau = bandeauMiseAJour;
    if (!bandeau) return;
    const fenetresOuvertes = document.querySelectorAll("dialog[open]");
    const parent = fenetresOuvertes.length > 0 ? fenetresOuvertes[fenetresOuvertes.length - 1] : document.body;
    const avecPopover = typeof bandeau.showPopover === "function";
    if (bandeau.parentElement === parent && (!avecPopover || bandeau.matches(":popover-open"))) return;
    if (avecPopover && bandeau.isConnected && bandeau.matches(":popover-open")) bandeau.hidePopover();
    parent.append(bandeau);
    // On le remontre après la fenêtre : il passe ainsi au-dessus d'elle.
    if (avecPopover) bandeau.showPopover();
}

// On surveille l'ouverture et la fermeture des fenêtres de la page.
const surveillantFenetres = new MutationObserver(() => placerBandeauMiseAJour());

function proposerMiseAJour(nouveauServiceWorker) {
    if (bandeauMiseAJour) return;
    const bandeau = document.createElement("div");
    bandeau.id = "bandeau-mise-a-jour";
    bandeau.className = "bandeau-mise-a-jour";
    bandeau.setAttribute("role", "status");
    if (typeof bandeau.showPopover === "function") bandeau.popover = "manual";
    const texte = document.createElement("span");
    texte.textContent = "A new version of YogaVela is available.";
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal petit";
    bouton.textContent = "Reload";
    bouton.addEventListener("click", () => {
        if (seanceEnCoursSurLaPage()) {
            texte.textContent = "YogaVela will update at the end of your session.";
            bouton.hidden = true;
        }
        nouveauServiceWorker.postMessage({ type: "ACTIVER" });
    });
    const plusTard = document.createElement("button");
    plusTard.type = "button";
    plusTard.className = "lien-bouton";
    plusTard.textContent = "Later";
    plusTard.addEventListener("click", () => {
        surveillantFenetres.disconnect();
        bandeau.remove();
        bandeauMiseAJour = null;
    });
    bandeau.append(texte, bouton, plusTard);
    bandeauMiseAJour = bandeau;
    placerBandeauMiseAJour();
    surveillantFenetres.observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ["open"] });
}

// --- 3. L'indicateur « Offline » dans la bannière ---

function afficherEtatReseau() {
    let pastille = document.getElementById("pastille-hors-ligne");
    if (!pastille) {
        const banniere = document.querySelector(".banniere");
        if (!banniere) return;
        pastille = document.createElement("span");
        pastille.id = "pastille-hors-ligne";
        pastille.className = "pastille-hors-ligne";
        pastille.textContent = "Offline";
        pastille.title = "No internet: YogaVela works with what is saved on this device. Your sessions will be sent when you're back online.";
        banniere.querySelector(".marque").after(pastille);
    }
    pastille.hidden = navigator.onLine;
}

window.addEventListener("offline", afficherEtatReseau);
window.addEventListener("online", async () => {
    afficherEtatReseau();
    // Retour d'internet : on envoie ce qui attendait (voir profils.js).
    const resultat = await synchroniserFileAttente();
    if (resultat.envoyes > 0) window.dispatchEvent(new CustomEvent("yogavela:synchronise"));
});

// --- 4. Le numéro de version, pour savoir quelle version tourne ---

function texteVersion() {
    return VERSION_APPLI === "dev" ? "Development version" : "Version " + VERSION_APPLI;
}

// Les emplacements prévus pour le numéro (menu du compte, bas du Dashboard).
for (const element of document.querySelectorAll(".version-appli")) element.textContent = texteVersion();

afficherEtatReseau();
demarrerServiceWorker().catch((erreur) => console.warn("Service worker:", erreur));
synchroniserFileAttente().then((resultat) => {
    if (resultat.envoyes > 0) window.dispatchEvent(new CustomEvent("yogavela:synchronise"));
});

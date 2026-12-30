// Installer YogaVela comme une appli sur l'ordinateur (30 décembre 2026, demande de Kevin).
// Chrome et Edge (ordinateur, Android) proposent d'installer un site qui a un manifeste et un
// service worker : ils envoient l'événement « beforeinstallprompt ». On le garde, et on montre
// alors les boutons [data-installer] (pied de page, page télé). Un clic ouvre la fenêtre
// d'installation du navigateur : rien ne s'installe sans l'accord de la personne.
// Safari et Firefox n'envoient pas cet événement : les boutons restent cachés (l'aide explique
// « Fichier → Ajouter au Dock » sur Safari). Jamais dans l'appli iPhone / Android, ni quand
// YogaVela est déjà ouvert comme une appli.

let invitationInstallation = null;

function dejaInstalle() {
    const enAppli = typeof dansAppli === "function" && dansAppli();
    const fenetreAppli = window.matchMedia && window.matchMedia("(display-mode: standalone)").matches;
    return enAppli || fenetreAppli || window.navigator.standalone === true;
}

function mettreAJourBoutonsInstallation() {
    const visible = Boolean(invitationInstallation) && !dejaInstalle();
    for (const bouton of document.querySelectorAll("[data-installer]")) bouton.hidden = !visible;
}

async function installerYogaVela() {
    if (!invitationInstallation) return;
    const invitation = invitationInstallation;
    invitationInstallation = null; // le navigateur ne la montre qu'une fois
    invitation.prompt();
    try {
        await invitation.userChoice;
    } catch (erreur) { /* fenêtre fermée */ }
    mettreAJourBoutonsInstallation();
}

window.addEventListener("beforeinstallprompt", (evenement) => {
    evenement.preventDefault(); // pas de bandeau du navigateur : notre bouton, au bon endroit
    invitationInstallation = evenement;
    mettreAJourBoutonsInstallation();
});

window.addEventListener("appinstalled", () => {
    invitationInstallation = null;
    mettreAJourBoutonsInstallation();
});

// Les boutons (même ceux ajoutés plus tard, comme le pied de page) : un seul écouteur.
document.addEventListener("click", (evenement) => {
    const bouton = evenement.target.closest && evenement.target.closest("[data-installer]");
    if (bouton) installerYogaVela();
});

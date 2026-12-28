// L'adresse du site (« / ») : la page Poses (index.html) pour qui utilise l'appli, la page
// publique (presentation.html) pour un nouveau visiteur. Chargé dans le <head> : rien ne clignote.
//
// 28 décembre 2026 : avant, Netlify affichait presentation.html à « / » (règle forcée dans
// netlify.toml). Mais Netlify transforme « index.html?pour=alignement » en « /?pour=… » :
// « Change pose » d'Align et l'onglet Poses menaient sur Today. Maintenant « / » est la
// page Poses, et ce script envoie ailleurs SEULEMENT une personne qui arrive de l'extérieur
// (lien, favori, adresse tapée) sur « / » tout court.

// Une personne qui connaît déjà YogaVela (profil de pratique rempli ou passé, ou compte connecté).
function connaitDejaYogaVela(cles) {
    return cles.some((cle) => cle.startsWith("iaYoga.quiz") || /^sb-.+-auth-token$/.test(cle));
}

// Où envoyer la personne (fonction pure, testée) : null = rester sur Poses.
// On reste toujours si l'adresse a un « ?… » (choix d'une posture, retour de paiement, connexion)
// ou un « #… » (jetons de connexion d'un email), ou si on vient d'une autre page de YogaVela.
function destinationAdresseSite({ chemin, recherche, ancre, referent, origine, cles }) {
    if (chemin !== "/") return null;
    if (recherche || ancre) return null;
    if (referent && origine && referent.startsWith(origine + "/")) return null;
    return connaitDejaYogaVela(cles) ? "accueil.html" : "presentation.html";
}

(function () {
    let destination = null;
    try {
        destination = destinationAdresseSite({
            chemin: window.location.pathname,
            recherche: window.location.search,
            ancre: window.location.hash,
            referent: document.referrer,
            origine: window.location.origin,
            cles: Object.keys(localStorage),
        });
    } catch (erreur) { /* stockage bloqué par le navigateur : on reste sur la page */ }
    if (destination) window.location.replace(destination);
})();

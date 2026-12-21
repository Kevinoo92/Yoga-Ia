// La page publique (presentation.html) est à l'adresse du site (« / »), pour les visiteurs.
// Une personne qui connaît déjà YogaVela (profil de pratique rempli ou passé, ou compte
// connecté) va directement sur Today. Chargé dans le <head> : rien ne clignote.
// presentation.html, demandée par son nom, s'affiche toujours.
function connaitDejaYogaVela(cles) {
    return cles.some((cle) => cle.startsWith("iaYoga.quiz") || /^sb-.+-auth-token$/.test(cle));
}

if (/\/$/.test(window.location.pathname)) {
    try {
        if (connaitDejaYogaVela(Object.keys(localStorage))) window.location.replace("accueil.html");
    } catch (erreur) { /* stockage bloqué par le navigateur : on montre la page publique */ }
}

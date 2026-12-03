// Le « service worker » de Yogia : un petit programme que le navigateur garde
// en arrière-plan. Il se place entre l'appli et internet : il garde une copie
// des fichiers de Yogia, et les sert quand il n'y a pas de réseau.
//
// VERSION et FICHIERS_APPLI sont remplis automatiquement par
// scripts/construire.js au moment de la mise en ligne. Ici (dans le dossier),
// ils restent vides : en développement, on n'utilise pas le service worker.

const VERSION = "dev";
const FICHIERS_APPLI = [];

// Les règles (stratégies, noms des caches) sont dans un fichier partagé.
importScripts("hors-ligne-regles.js");

// 1. Installation : on garde tous les fichiers de l'appli d'un coup.
// On n'active PAS tout de suite la nouvelle version : l'appli affiche
// « New version available » et c'est la personne qui choisit de recharger.
self.addEventListener("install", (evenement) => {
    evenement.waitUntil(caches.open(nomDuCache(VERSION)).then((cache) => cache.addAll(FICHIERS_APPLI)));
});

// 2. Activation : on efface les caches des anciennes versions,
// puis on prend en main les pages déjà ouvertes.
self.addEventListener("activate", (evenement) => {
    evenement.waitUntil(
        caches.keys()
            .then((noms) => Promise.all(cachesAEffacer(noms, VERSION).map((nom) => caches.delete(nom))))
            .then(() => self.clients.claim()));
});

// 3. L'appli demande d'activer la nouvelle version (bouton « Reload »).
self.addEventListener("message", (evenement) => {
    if (evenement.data && evenement.data.type === "ACTIVER") self.skipWaiting();
});

// 4. Chaque fichier demandé passe par ici.
self.addEventListener("fetch", (evenement) => {
    const requete = evenement.request;
    if (requete.method !== "GET") return; // on ne garde jamais un envoi de données
    const strategie = strategiePour(requete.url, self.location.origin);
    if (strategie === "reseau-d-abord") evenement.respondWith(reseauDAbord(requete));
    else if (strategie === "cache-d-abord") evenement.respondWith(cacheDAbord(requete));
    else if (strategie === "au-premier-usage") evenement.respondWith(auPremierUsage(requete));
    // « reseau-seulement » : on ne fait rien, le navigateur va sur internet.
});

// Les pages : internet d'abord (pour la dernière version), la copie sinon.
async function reseauDAbord(requete) {
    const cache = await caches.open(nomDuCache(VERSION));
    try {
        const reponse = await fetch(requete);
        if (reponse.ok) cache.put(requete, reponse.clone());
        return reponse;
    } catch (erreur) {
        // « ignoreSearch » : seance.html?flow=sun-a utilise la copie de seance.html.
        return (await cache.match(requete, { ignoreSearch: true })) ||
            (await cache.match("index.html")) ||
            new Response("Yogia is offline and this page wasn't saved yet.", { status: 503 });
    }
}

// Le JS, le CSS, les icônes : la copie d'abord (rapide), internet sinon.
async function cacheDAbord(requete) {
    const cache = await caches.open(nomDuCache(VERSION));
    const copie = await cache.match(requete, { ignoreSearch: true });
    if (copie) return copie;
    const reponse = await fetch(requete);
    if (reponse.ok) cache.put(requete, reponse.clone());
    return reponse;
}

// MediaPipe, son modèle et Supabase-js : gardés la première fois qu'on s'en sert.
async function auPremierUsage(requete) {
    const cache = await caches.open(CACHE_EXTERNE);
    const copie = await cache.match(requete);
    if (copie) return copie;
    const reponse = await fetch(requete);
    // On ne garde que les réponses complètes et lisibles (CORS « cors » ou même site).
    if (reponse.ok && (reponse.type === "cors" || reponse.type === "basic")) cache.put(requete, reponse.clone());
    return reponse;
}

// Les profils (la « connexion ») et les données propres à chaque utilisateur.
// Pour l'instant, tout est enregistré dans le navigateur (localStorage) :
// pas de mot de passe, et les données restent sur cet appareil.
// Plus tard, on pourra remplacer ce fichier par un vrai service de comptes
// en ligne, sans toucher au reste de l'appli : c'est l'intérêt de tout
// regrouper ici.

const CLE_PROFILS = "iaYoga.profils";
const CLE_PROFIL_ACTUEL = "iaYoga.profilActuel";

// Petites fonctions sûres pour lire et écrire dans localStorage.
function lireStockage(cle, valeurParDefaut) {
    try {
        const texte = localStorage.getItem(cle);
        return texte === null ? valeurParDefaut : JSON.parse(texte);
    } catch (erreur) {
        return valeurParDefaut;
    }
}

function ecrireStockage(cle, valeur) {
    try {
        localStorage.setItem(cle, JSON.stringify(valeur));
        return true;
    } catch (erreur) {
        return false;
    }
}

// --- Les profils ---

function lireProfils() {
    return lireStockage(CLE_PROFILS, []);
}

function profilActuel() {
    const id = lireStockage(CLE_PROFIL_ACTUEL, null);
    return lireProfils().find((profil) => profil.id === id) || null;
}

function seConnecter(nom) {
    const nomPropre = nom.trim();
    const profils = lireProfils();
    // Si le profil existe déjà (même nom, sans tenir compte des majuscules), on le reprend.
    let profil = profils.find((p) => p.nom.toLowerCase() === nomPropre.toLowerCase());
    if (!profil) {
        profil = { id: "user-" + Date.now(), nom: nomPropre, creeLe: new Date().toISOString() };
        ecrireStockage(CLE_PROFILS, [...profils, profil]);
    }
    ecrireStockage(CLE_PROFIL_ACTUEL, profil.id);
    return profil;
}

function seDeconnecter() {
    ecrireStockage(CLE_PROFIL_ACTUEL, null);
}

// Chaque utilisateur a ses propres données : on ajoute son id au nom de la clé.
// Sans connexion, on utilise la clé « invité » (celle de la version 2,
// pour garder les flows que tu avais déjà créés).
function cleUtilisateur(base) {
    const profil = profilActuel();
    return profil ? base + "." + profil.id : base;
}

// --- L'historique des séances (pour le Dashboard) ---

const CLE_SEANCES = "iaYoga.seances";

function lireSeances() {
    return lireStockage(cleUtilisateur(CLE_SEANCES), []);
}

function enregistrerSeance(seance) {
    const seances = lireSeances();
    seances.push({ date: new Date().toISOString(), ...seance });
    ecrireStockage(cleUtilisateur(CLE_SEANCES), seances);
}

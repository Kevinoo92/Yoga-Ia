// Les comptes (la « connexion ») et les données propres à chaque utilisateur.
//
// ATTENTION : c'est une connexion de démonstration. Il n'y a pas de serveur :
// tout est enregistré dans ce navigateur (localStorage), sur cet appareil.
// Le mot de passe n'est jamais enregistré en clair : on garde seulement son
// « empreinte » (voir plus bas). Mais quelqu'un qui a accès à cet ordinateur
// peut quand même lire ou effacer ces données : ce n'est pas une vraie sécurité.
// Plus tard, on remplacera ce fichier par un vrai service de comptes en ligne
// (Supabase Auth ou Firebase Auth), sans toucher au reste de l'appli.

const CLE_PROFILS = "iaYoga.profils";
const CLE_PROFIL_ACTUEL = "iaYoga.profilActuel";
const LONGUEUR_MINIMUM_MOT_DE_PASSE = 8;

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

// --- Les vérifications ---

// On range les adresses sans espaces et en minuscules : « Kevin@Mail.com »
// et « kevin@mail.com » sont la même adresse.
function normaliserEmail(email) {
    return email.trim().toLowerCase();
}

// Une vérification simple : quelque chose, un @, quelque chose, un point, quelque chose.
function emailValide(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliserEmail(email));
}

// --- Le mot de passe ---
// On ne garde jamais le mot de passe lui-même. On garde son « empreinte » :
// un code calculé avec SHA-256, impossible à retransformer en mot de passe.
// Pour vérifier un mot de passe, on recalcule l'empreinte et on compare.
// Le « sel » est un texte au hasard, différent pour chaque compte, ajouté
// avant le calcul : deux comptes avec le même mot de passe n'ont donc pas
// la même empreinte.

// Transforme des octets en texte hexadécimal (0-9 et a-f).
function versHexadecimal(octets) {
    return Array.from(new Uint8Array(octets), (o) => o.toString(16).padStart(2, "0")).join("");
}

function genererSel() {
    return versHexadecimal(crypto.getRandomValues(new Uint8Array(16)));
}

// « async » : le calcul prend un petit moment, on attend son résultat avec « await ».
async function empreinteMotDePasse(motDePasse, sel) {
    const octets = new TextEncoder().encode(sel + motDePasse);
    return versHexadecimal(await crypto.subtle.digest("SHA-256", octets));
}

// --- Les profils ---

function lireProfils() {
    return lireStockage(CLE_PROFILS, []);
}

function profilActuel() {
    const id = lireStockage(CLE_PROFIL_ACTUEL, null);
    return lireProfils().find((profil) => profil.id === id) || null;
}

// Les profils de la version 3 n'avaient qu'un nom, sans email ni mot de passe.
function profilsSansMotDePasse() {
    return lireProfils().filter((profil) => !profil.email);
}

function seDeconnecter() {
    ecrireStockage(CLE_PROFIL_ACTUEL, null);
}

// Crée un compte. Renvoie { ok: true, profil } ou { ok: false, erreur }.
// Si un ancien profil (sans email) porte ce nom, on lui ajoute l'email et le
// mot de passe : il garde son id, donc ses flows et ses statistiques.
async function creerCompte(nom, email, motDePasse) {
    const nomPropre = nom.trim();
    const emailPropre = normaliserEmail(email);
    if (nomPropre === "") return { ok: false, erreur: "Enter your name." };
    if (!emailValide(emailPropre)) return { ok: false, erreur: "Enter a valid email address." };
    if (motDePasse.length < LONGUEUR_MINIMUM_MOT_DE_PASSE) {
        return { ok: false, erreur: "Your password needs at least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters." };
    }

    const profils = lireProfils();
    if (profils.some((p) => p.email === emailPropre)) {
        return { ok: false, erreur: "An account already uses this email: log in instead." };
    }

    const sel = genererSel();
    const empreinte = await empreinteMotDePasse(motDePasse, sel);
    let profil = profils.find((p) => !p.email && p.nom.toLowerCase() === nomPropre.toLowerCase());
    if (profil) {
        Object.assign(profil, { nom: nomPropre, email: emailPropre, sel, empreinte });
    } else {
        profil = { id: "user-" + Date.now(), nom: nomPropre, email: emailPropre, sel, empreinte, creeLe: new Date().toISOString() };
        profils.push(profil);
    }
    ecrireStockage(CLE_PROFILS, profils);
    ecrireStockage(CLE_PROFIL_ACTUEL, profil.id);
    return { ok: true, profil };
}

// Se connecte avec un email et un mot de passe. Renvoie { ok, erreur }.
async function connecterAvecEmail(email, motDePasse) {
    const profil = lireProfils().find((p) => p.email === normaliserEmail(email));
    // Même message dans les deux cas : on ne dit pas si l'email existe.
    const refus = { ok: false, erreur: "Wrong email or password." };
    if (!profil) return refus;
    if (await empreinteMotDePasse(motDePasse, profil.sel) !== profil.empreinte) return refus;
    ecrireStockage(CLE_PROFIL_ACTUEL, profil.id);
    return { ok: true, profil };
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

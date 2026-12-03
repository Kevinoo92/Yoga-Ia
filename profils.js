// Les comptes et les données de chaque utilisateur.
//
// Depuis la version 11, les comptes sont de vrais comptes en ligne, gérés par
// Supabase (https://supabase.com) : inscription avec un email de confirmation,
// connexion, mot de passe oublié. Les mots de passe sont gardés par Supabase,
// jamais par nous.
// - Connecté : les flows et les séances sont enregistrés en ligne (base Supabase).
// - Invité (pas connecté) : ils restent dans ce navigateur (localStorage), comme avant.
//
// La bibliothèque Supabase (supabase-js) est chargée par chaque page, avant ce
// fichier, et les réglages sont dans config.js.

// --- Petites fonctions sûres pour lire et écrire dans localStorage ---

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

function effacerStockage(cle) {
    try {
        localStorage.removeItem(cle);
    } catch (erreur) {
        // rien à faire
    }
}

// --- Les vérifications ---

const LONGUEUR_MINIMUM_MOT_DE_PASSE = 8;

// « Kevin@Mail.com » et « kevin@mail.com » sont la même adresse.
function normaliserEmail(email) {
    return email.trim().toLowerCase();
}

// Une vérification simple : quelque chose, un @, quelque chose, un point, quelque chose.
function emailValide(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normaliserEmail(email));
}

// --- Le client Supabase ---

// « window.supabase » vient de la bibliothèque chargée depuis jsDelivr. Si elle
// n'a pas pu se charger (pas d'internet), Yogia marche quand même, en invité.
let clientSupabase = null;
if (window.supabase && typeof SUPABASE_URL === "string") {
    clientSupabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, {
        auth: {
            persistSession: true,       // rester connecté d'une visite à l'autre
            autoRefreshToken: true,
            detectSessionInUrl: true,   // lire la connexion au retour d'un email de Supabase
        },
    });
}

// --- Le compte connecté ---
// On garde une copie du compte (id, nom, email) dans localStorage : la page peut
// ainsi afficher « Kevin » tout de suite, avant même la réponse de Supabase.

const CLE_COMPTE = "iaYoga.compte";

function profilDepuisUtilisateur(utilisateur) {
    if (!utilisateur) return null;
    const nom = (utilisateur.user_metadata && utilisateur.user_metadata.nom) || utilisateur.email.split("@")[0];
    return { id: utilisateur.id, email: utilisateur.email, nom: nom };
}

// Le compte connecté, tel qu'on le connaît maintenant (ou null pour un invité).
function profilActuel() {
    return lireStockage(CLE_COMPTE, null);
}

// Quand le compte change (connexion, déconnexion), on prévient la page.
function memoriserCompte(profil) {
    const avant = profilActuel();
    if (profil) ecrireStockage(CLE_COMPTE, profil); else effacerStockage(CLE_COMPTE);
    const change = (avant && avant.id) !== (profil && profil.id) || (avant && avant.nom) !== (profil && profil.nom);
    if (change) window.dispatchEvent(new CustomEvent("yogia:compte", { detail: profil }));
}

// La vérification auprès de Supabase, faite une fois au chargement de la page.
// Les fonctions de données attendent cette promesse avant de choisir entre
// « en ligne » et « dans ce navigateur ».
async function verifierCompte() {
    if (!clientSupabase) return null;
    try {
        const { data } = await clientSupabase.auth.getSession();
        const profil = profilDepuisUtilisateur(data.session && data.session.user);
        memoriserCompte(profil);
        return profil;
    } catch (erreur) {
        return profilActuel(); // pas de réponse (hors-ligne) : on garde ce qu'on savait
    }
}

let promesseCompte = verifierCompte();

function utilisateurConnecte() {
    return promesseCompte;
}

if (clientSupabase) {
    clientSupabase.auth.onAuthStateChange((evenement, session) => {
        if (evenement === "PASSWORD_RECOVERY") {
            // La personne revient du lien « mot de passe oublié » : entete.js ouvre la fenêtre.
            window.dispatchEvent(new CustomEvent("yogia:nouveau-mot-de-passe"));
        }
        const profil = profilDepuisUtilisateur(session && session.user);
        promesseCompte = Promise.resolve(profil);
        memoriserCompte(profil);
    });
}

// Pour les tests : on remplace Supabase par un faux client, sans toucher à localStorage.
function definirClientPourTests(client, profil) {
    clientSupabase = client;
    promesseCompte = Promise.resolve(profil);
}

// --- Les messages d'erreur de Supabase, en phrases simples ---

function traduireErreur(erreur) {
    const texte = (erreur && erreur.message) || String(erreur);
    if (/invalid login credentials/i.test(texte)) return "Wrong email or password.";
    if (/email not confirmed/i.test(texte)) return "Confirm your email first: click the link we sent you, then log in.";
    if (/already registered|already been registered/i.test(texte)) return "An account already uses this email: log in instead.";
    if (/rate limit|too many|security purposes/i.test(texte)) return "Too many attempts. Please wait a few minutes and try again.";
    if (/password/i.test(texte) && /(short|weak|characters)/i.test(texte)) return "Choose a longer password (at least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters).";
    if (/fetch|network|failed to/i.test(texte)) return "Can't reach Yogia's servers. Check your internet connection.";
    return "Something went wrong: " + texte;
}

const SANS_SERVICE = { ok: false, erreur: "Can't reach Yogia's servers. Check your internet connection." };

// --- Inscription, connexion, mot de passe ---
// Chaque fonction renvoie { ok: true, ... } ou { ok: false, erreur }.

async function creerCompte(nom, email, motDePasse) {
    const nomPropre = nom.trim();
    if (nomPropre === "") return { ok: false, erreur: "Enter your name." };
    if (!emailValide(email)) return { ok: false, erreur: "Enter a valid email address." };
    if (motDePasse.length < LONGUEUR_MINIMUM_MOT_DE_PASSE) {
        return { ok: false, erreur: "Your password needs at least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters." };
    }
    if (!clientSupabase) return SANS_SERVICE;
    const { data, error } = await clientSupabase.auth.signUp({
        email: normaliserEmail(email),
        password: motDePasse,
        options: {
            data: { nom: nomPropre.slice(0, 30) },     // devient le nom du profil (voir 001_init.sql)
            emailRedirectTo: ADRESSE_RETOUR + "index.html",
        },
    });
    if (error) return { ok: false, erreur: traduireErreur(error) };
    // Sans « session », Supabase attend que la personne clique sur le lien de l'email.
    return { ok: true, confirmation: !data.session };
}

async function connecterAvecEmail(email, motDePasse) {
    if (!clientSupabase) return SANS_SERVICE;
    const { error } = await clientSupabase.auth.signInWithPassword({ email: normaliserEmail(email), password: motDePasse });
    if (error) return { ok: false, erreur: traduireErreur(error) };
    return { ok: true };
}

async function envoyerLienMotDePasse(email) {
    if (!emailValide(email)) return { ok: false, erreur: "Enter a valid email address." };
    if (!clientSupabase) return SANS_SERVICE;
    const { error } = await clientSupabase.auth.resetPasswordForEmail(normaliserEmail(email), {
        redirectTo: ADRESSE_RETOUR + "index.html",
    });
    if (error) return { ok: false, erreur: traduireErreur(error) };
    return { ok: true };
}

async function changerMotDePasse(motDePasse) {
    if (motDePasse.length < LONGUEUR_MINIMUM_MOT_DE_PASSE) {
        return { ok: false, erreur: "Your password needs at least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters." };
    }
    if (!clientSupabase) return SANS_SERVICE;
    const { error } = await clientSupabase.auth.updateUser({ password: motDePasse });
    if (error) return { ok: false, erreur: traduireErreur(error) };
    return { ok: true };
}

async function seDeconnecter() {
    if (clientSupabase) await clientSupabase.auth.signOut();
    memoriserCompte(null);
}

// Pour un invité, les données restent sous les clés de base (celles des
// versions précédentes : on retrouve ainsi les flows déjà créés).
function cleUtilisateur(base) {
    const profil = profilActuel();
    return profil ? base + "." + profil.id : base;
}

// --- L'historique des séances (pour le Dashboard) ---

const CLE_SEANCES = "iaYoga.seances";

// Une ligne de la table « seances » ↔ une séance dans l'appli.
function ligneVersSeance(ligne) {
    return {
        id: ligne.id,
        date: ligne.date,
        flowId: ligne.flow_id,
        titre: ligne.titre,
        secondes: ligne.secondes,
        postures: ligne.postures || [],
    };
}

function seanceVersLigne(seance) {
    return {
        flow_id: seance.flowId || null,
        titre: seance.titre || "",
        secondes: Math.max(0, Math.round(seance.secondes || 0)),
        postures: seance.postures || [],
        date: seance.date || new Date().toISOString(),
    };
}

// Renvoie une promesse : la liste des séances, de la plus ancienne à la plus récente.
async function lireSeances() {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        const { data, error } = await clientSupabase.from("seances").select("*").order("date", { ascending: true });
        if (error) throw new Error(traduireErreur(error));
        return data.map(ligneVersSeance);
    }
    return lireStockage(cleUtilisateur(CLE_SEANCES), []);
}

async function enregistrerSeance(seance) {
    const complete = { date: new Date().toISOString(), ...seance };
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        const { error } = await clientSupabase.from("seances").insert(seanceVersLigne(complete));
        if (error) throw new Error(traduireErreur(error));
        return;
    }
    const seances = lireStockage(cleUtilisateur(CLE_SEANCES), []);
    seances.push(complete);
    ecrireStockage(cleUtilisateur(CLE_SEANCES), seances);
}

// --- Les données d'avant les vrais comptes ---
// Avant la version 11, tout était dans ce navigateur : les données de l'invité,
// et celles des comptes de démonstration (versions 3 à 10).

const CLE_ANCIENS_PROFILS = "iaYoga.profils";
const CLE_MES_FLOWS_LOCAUX = "iaYoga.mesFlows";

// Toutes les données de ce navigateur qu'on peut importer dans un compte.
function donneesLocalesAImporter() {
    const cles = [""];   // "" : l'invité (clés de base)
    for (const ancien of lireStockage(CLE_ANCIENS_PROFILS, [])) cles.push("." + ancien.id);
    const flows = [], seances = [], clesTrouvees = [];
    for (const suffixe of cles) {
        const f = lireStockage(CLE_MES_FLOWS_LOCAUX + suffixe, []);
        const s = lireStockage(CLE_SEANCES + suffixe, []);
        if (f.length) clesTrouvees.push(CLE_MES_FLOWS_LOCAUX + suffixe);
        if (s.length) clesTrouvees.push(CLE_SEANCES + suffixe);
        flows.push(...f);
        seances.push(...s);
    }
    return { flows, seances, cles: clesTrouvees };
}

// Les anciens comptes de démonstration gardaient un mot de passe haché dans
// ce navigateur. Avec Supabase, ils ne servent plus : on les efface.
function effacerAnciensMotsDePasse() {
    const anciens = lireStockage(CLE_ANCIENS_PROFILS, null);
    if (anciens === null) return;
    ecrireStockage(CLE_ANCIENS_PROFILS, anciens.map(({ id, nom }) => ({ id, nom })));
    effacerStockage("iaYoga.profilActuel");
}

// Envoie les données locales dans le compte, puis les retire de ce navigateur.
async function importerDonneesLocales() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in first." };
    const { flows, seances, cles } = donneesLocalesAImporter();
    if (flows.length) {
        const { error } = await clientSupabase.from("flows").insert(flows.map(flowVersLigne));
        if (error) return { ok: false, erreur: traduireErreur(error) };
    }
    if (seances.length) {
        const { error } = await clientSupabase.from("seances").insert(seances.map(seanceVersLigne));
        if (error) return { ok: false, erreur: traduireErreur(error) };
    }
    for (const cle of cles) effacerStockage(cle);
    effacerStockage(CLE_ANCIENS_PROFILS);
    return { ok: true, flows: flows.length, seances: seances.length };
}

// « Not now » : on ne repose pas la question à ce compte.
function cleImportRefuse(profil) {
    return "iaYoga.importRefuse." + profil.id;
}

// --- « Export my data » : toutes ses données dans un fichier ---

async function exporterMesDonnees() {
    const profil = await utilisateurConnecte();
    return {
        application: "Yogia",
        exportedAt: new Date().toISOString(),
        account: profil ? { email: profil.email, name: profil.nom } : null,
        flows: await lireMesFlows(),
        sessions: await lireSeances(),
    };
}

function telechargerJson(nomFichier, donnees) {
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = nomFichier;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

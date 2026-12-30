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
// n'a pas pu se charger (pas d'internet), YogaVela marche quand même, en invité.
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
    // « nom » vient de notre inscription par email ; « full_name » et « name » viennent de Google.
    const meta = utilisateur.user_metadata || {};
    const nom = meta.nom || meta.full_name || meta.name || (utilisateur.email || "").split("@")[0] || "Yogi";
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
    if (change) window.dispatchEvent(new CustomEvent("yogavela:compte", { detail: profil }));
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
            window.dispatchEvent(new CustomEvent("yogavela:nouveau-mot-de-passe"));
        }
        const profil = profilDepuisUtilisateur(session && session.user);
        promesseCompte = Promise.resolve(profil);
        memoriserCompte(profil);
    });
}

// --- Le secret de la télé (30 décembre 2026) ---
// Pour que la télé et le téléphone connectés au même compte se relient tout seuls, sans code :
// un secret de 128 bits gardé avec le compte (user_metadata.tele de Supabase Auth, que seul
// ce compte peut lire). Voir ecran-tele-regles.js. « creer » : le fabriquer s'il n'existe pas
// encore (la télé le fait ; le téléphone se contente de le lire). Renvoie le secret ou null.
async function secretTeleDuCompte(creer = false) {
    if (!clientSupabase || !(await utilisateurConnecte())) return null;
    try {
        // getUser (et pas la copie de la session) : le secret a pu être créé par l'autre appareil.
        const { data, error } = await clientSupabase.auth.getUser();
        if (error || !data || !data.user) return null;
        const actuel = (data.user.user_metadata || {}).tele;
        if (typeof secretTeleValide === "function" ? secretTeleValide(actuel) : /^[0-9a-f]{32}$/.test(actuel || "")) {
            return actuel;
        }
        if (!creer) return null;
        const octets = crypto.getRandomValues(new Uint8Array(16));
        const nouveau = Array.from(octets, (o) => o.toString(16).padStart(2, "0")).join("");
        const reponse = await clientSupabase.auth.updateUser({ data: { tele: nouveau } });
        return reponse.error ? null : nouveau;
    } catch (erreur) {
        return null; // hors-ligne : la connexion par code reste possible
    }
}

// Pour les tests : on remplace Supabase par un faux client, sans toucher à localStorage.
function definirClientPourTests(client, profil) {
    clientSupabase = client;
    promesseCompte = Promise.resolve(profil);
}

// --- Les messages d'erreur de Supabase, en phrases simples ---

function traduireErreur(erreur) {
    if (erreur && erreur.claire) return erreur.message; // déjà une phrase simple
    const texte = (erreur && erreur.message) || String(erreur);
    if (/invalid login credentials/i.test(texte)) return "Wrong email or password.";
    if (/email not confirmed/i.test(texte)) return "Confirm your email first: click the link we sent you, then log in.";
    if (/already registered|already been registered/i.test(texte)) return "An account already uses this email: log in instead.";
    if (/rate limit|too many|security purposes/i.test(texte)) return "Too many attempts. Please wait a few minutes and try again.";
    if (/password/i.test(texte) && /(short|weak|characters)/i.test(texte)) return "Choose a longer password (at least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters).";
    if (/fetch|network|failed to/i.test(texte)) return "Can't reach YogaVela's servers. Check your internet connection.";
    // Un message technique n'aide personne : on le note pour nous (erreurs.js).
    if (typeof noterErreur === "function") noterErreur(erreur);
    return "Something went wrong on our side. Please try again in a moment.";
}

// Une erreur dont le message est déjà écrit pour la personne.
function erreurClaire(texte) {
    return Object.assign(new Error(texte), { claire: true });
}

const SANS_SERVICE = { ok: false, erreur: "Can't reach YogaVela's servers. Check your internet connection." };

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

// --- Connexion avec Google ---
// La personne part sur la page de Google, choisit son compte, puis revient sur
// YogaVela : supabase-js lit alors la connexion dans l'adresse (detectSessionInUrl).
// Le « Client Secret » de Google n'est jamais ici : il est rangé dans Supabase.

// Les connexions par un autre service : « google », et depuis la version 40 « apple »
// (« Sign in with Apple », demandé par Apple dans une appli qui propose Google).
const NOMS_SERVICES = { google: "Google", apple: "Apple" };

// Le service est-il activé dans Supabase ? (Sinon, Supabase afficherait une page d'erreur brute.)
// Renvoie true, false, ou null quand on ne sait pas (pas de réponse).
async function serviceEstActive(service) {
    try {
        const reponse = await fetch(SUPABASE_URL + "/auth/v1/settings", { headers: { apikey: SUPABASE_CLE_PUBLIQUE } });
        const reglages = await reponse.json();
        return Boolean(reglages.external && reglages.external[service]);
    } catch (erreur) {
        return null;
    }
}

function googleEstActive() {
    return serviceEstActive("google");
}

async function connecterAvecService(service) {
    if (!NOMS_SERVICES[service]) return { ok: false, erreur: "Unknown sign-in service." };
    if (!clientSupabase) return SANS_SERVICE;
    const active = await serviceEstActive(service);
    if (active === null) return SANS_SERVICE;
    if (!active) return { ok: false, erreur: NOMS_SERVICES[service] + " sign-in isn't set up yet. Use your email for now." };
    if (dansAppli()) return window.pontAppli.connecterAvecService(service); // par le navigateur du téléphone
    const { error } = await clientSupabase.auth.signInWithOAuth({
        provider: service,
        options: { redirectTo: ADRESSE_RETOUR + "index.html" },
    });
    if (error) return { ok: false, erreur: traduireErreur(error) };
    return { ok: true, redirection: true }; // le navigateur part vers Google ou Apple
}

function connecterAvecGoogle() {
    return connecterAvecService("google");
}

function connecterAvecApple() {
    return connecterAvecService("apple");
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

// Cet appareil ne doit plus recevoir les rappels du compte (déconnexion,
// suppression du compte) : on oublie son abonnement aux notifications.
// « avecBase » : faut-il aussi retirer la ligne dans Supabase ?
async function oublierRappelsDeCetAppareil(avecBase) {
    try {
        let abonnement = null;
        if (dansAppli()) {
            abonnement = window.pontAppli.notifications.abonnement();
        } else {
            if (!("serviceWorker" in navigator)) return;
            const enregistrement = await navigator.serviceWorker.getRegistration();
            abonnement = enregistrement && await enregistrement.pushManager.getSubscription();
        }
        if (!abonnement) return;
        if (avecBase && clientSupabase) {
            await clientSupabase.from("push_abonnements").delete().eq("endpoint", abonnement.endpoint);
        }
        await abonnement.unsubscribe();
    } catch (erreur) {
        // pas de réseau : la fonction des rappels retirera l'adresse quand elle ne marchera plus
    }
}

async function seDeconnecter() {
    await oublierRappelsDeCetAppareil(true);
    // Version 40 : dans l'appli, RevenueCat oublie aussi ce compte (sinon un achat fait ensuite
    // par une autre personne sur ce téléphone irait au compte précédent).
    if (dansAppli() && window.pontAppli.achats.deconnecter) await window.pontAppli.achats.deconnecter();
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
        ...(seance.id ? { id: seance.id } : {}),
        flow_id: seance.flowId || null,
        titre: seance.titre || "",
        secondes: Math.max(0, Math.round(seance.secondes || 0)),
        postures: seance.postures || [],
        date: seance.date || new Date().toISOString(),
    };
}

// --- Hors-ligne : une copie locale et une file d'attente (voir hors-ligne-regles.js) ---
// Connecté, on garde une copie de ses flows et séances dans ce navigateur :
// sans réseau, on affiche cette copie. Ce qui est créé sans réseau attend
// dans une file, envoyée à Supabase au retour d'internet.

function cleCopie(type, profil) {
    return "iaYoga.copie." + type + "." + profil.id;
}

function cleFileAttente(profil) {
    return "iaYoga.fileAttente." + profil.id;
}

function lireFileAttente(profil) {
    return lireStockage(cleFileAttente(profil), []);
}

function mettreEnAttente(profil, element) {
    ecrireStockage(cleFileAttente(profil), ajouterALaFile(lireFileAttente(profil), element));
}

// Un identifiant unique, créé dans l'appli (pas par Supabase) : si un envoi
// est refait après une coupure, Supabase reconnaît l'id et n'en fait pas deux.
function nouvelId() {
    if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
    return "10000000-1000-4000-8000-100000000000".replace(/[018]/g, (c) =>
        (c ^ crypto.getRandomValues(new Uint8Array(1))[0] & 15 >> c / 4).toString(16));
}

// « upsert … ignoreDuplicates » : ajoute la ligne, sauf si son id existe déjà.
function envoyerLigne(table, ligne) {
    return clientSupabase.from(table).upsert(ligne, { onConflict: "id", ignoreDuplicates: true });
}

// Lit une table en ligne ; sans réseau, renvoie la copie locale. Dans les deux
// cas, on ajoute ce qui attend encore dans la file.
async function lireEnLigneOuCopie(profil, table, type, colonneTri, versApp) {
    try {
        const { data, error } = await clientSupabase.from(table).select("*").order(colonneTri, { ascending: true });
        if (error) throw error;
        const liste = data.map(versApp);
        ecrireStockage(cleCopie(table, profil), liste);
        return fusionnerAvecLaFile(liste, lireFileAttente(profil), type);
    } catch (erreur) {
        if (!estErreurReseau(erreur, navigator.onLine)) throw erreurClaire(traduireErreur(erreur));
        return fusionnerAvecLaFile(lireStockage(cleCopie(table, profil), []), lireFileAttente(profil), type);
    }
}

// Envoie ce qui attendait dans la file. Renvoie { envoyes, restants }.
async function synchroniserFileAttente() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { envoyes: 0, restants: 0 };
    let file = lireFileAttente(profil);
    let envoyes = 0;
    for (const element of file) {
        const table = element.type === "flow" ? "flows" : "seances";
        const ligne = element.type === "flow" ? flowVersLigne(element.donnees) : seanceVersLigne(element.donnees);
        const { error } = await envoyerLigne(table, ligne);
        if (error && estErreurReseau(error, navigator.onLine)) break; // toujours pas de réseau : on réessaiera
        // Envoyé (ou refusé pour de bon par Supabase : on ne bloque pas toute la file pour ça).
        file = retirerDeLaFile(file, [element.id]);
        ecrireStockage(cleFileAttente(profil), file);
        if (!error) envoyes++;
    }
    return { envoyes, restants: file.length };
}

// Renvoie une promesse : la liste des séances, de la plus ancienne à la plus récente.
async function lireSeances() {
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        return lireEnLigneOuCopie(profil, "seances", "seance", "date", ligneVersSeance);
    }
    return lireStockage(cleUtilisateur(CLE_SEANCES), []);
}

// Renvoie { enAttente: true } si la séance attend le retour d'internet.
async function enregistrerSeance(seance) {
    const complete = { date: new Date().toISOString(), ...seance };
    const profil = await utilisateurConnecte();
    if (profil && clientSupabase) {
        complete.id = complete.id || nouvelId();
        try {
            const { error } = await envoyerLigne("seances", seanceVersLigne(complete));
            if (error) throw error;
            return { enAttente: false };
        } catch (erreur) {
            if (!estErreurReseau(erreur, navigator.onLine)) throw erreurClaire(traduireErreur(erreur));
            mettreEnAttente(profil, { type: "seance", id: complete.id, donnees: complete });
            return { enAttente: true };
        }
    }
    const seances = lireStockage(cleUtilisateur(CLE_SEANCES), []);
    seances.push(complete);
    ecrireStockage(cleUtilisateur(CLE_SEANCES), seances);
    return { enAttente: false };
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

// --- « Delete my account » ---
// La suppression elle-même se fait sur le serveur, dans l'Edge Function
// « supprimer-compte » (supabase/functions/supprimer-compte/index.ts) : seule
// elle a le droit de supprimer un compte. Ici, on l'appelle, puis on nettoie
// ce que ce compte avait laissé dans ce navigateur.

const PREFIXES_DONNEES_DU_COMPTE = ["iaYoga.copie.flows.", "iaYoga.copie.seances.", "iaYoga.fileAttente.",
    "iaYoga.importRefuse.", "iaYoga.mesFlows.", "iaYoga.seances.", "iaYoga.rappels.", "iaYoga.rappels.refus.",
    // Version 30 : le profil de pratique (zones à ménager : une donnée de santé), les programmes,
    // les ressentis, l'objectif et la séance en cours restaient sur l'appareil.
    "iaYoga.quiz.", "iaYoga.programmes.", "iaYoga.humeurs.", "iaYoga.objectifMois.", "iaYoga.seanceEnCours.",
    // Version 33 : l'historique d'alignement (des chiffres sur le corps) et son réglage.
    "iaYoga.alignement.", "iaYoga.alignementSync.",
    // Version 41 : le réglage Apple Santé / Health Connect.
    "iaYoga.sante."];

function effacerDonneesLocalesDuCompte(profil) {
    for (const prefixe of PREFIXES_DONNEES_DU_COMPTE) effacerStockage(prefixe + profil.id);
}

async function supprimerMonCompte() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in first." };
    if (!navigator.onLine) return { ok: false, erreur: "You're offline: you can delete your account when you're back online." };
    const { error } = await clientSupabase.functions.invoke("supprimer-compte", { method: "POST" });
    if (error) {
        let message = traduireErreur(error);
        // La fonction renvoie un message précis dans { erreur: "…" } : on l'affiche s'il existe.
        try {
            const corps = await error.context.json();
            if (corps && corps.erreur) message = corps.erreur;
        } catch (erreurLecture) {
            // pas de corps lisible : on garde le message général
        }
        if (error.context && error.context.status === 404) {
            message = "Account deletion isn't set up yet on the server (the 'supprimer-compte' function is missing).";
        }
        return { ok: false, erreur: message };
    }
    effacerDonneesLocalesDuCompte(profil);
    await oublierRappelsDeCetAppareil(false); // les lignes sont déjà parties avec le compte
    try {
        await clientSupabase.auth.signOut({ scope: "local" }); // le compte n'existe plus : on oublie juste la session
    } catch (erreur) {
        // rien à faire
    }
    memoriserCompte(null);
    return { ok: true };
}

// --- « Export my data » : toutes ses données dans un fichier ---

async function exporterMesDonnees() {
    const profil = await utilisateurConnecte();
    return {
        application: "YogaVela",
        exportedAt: new Date().toISOString(),
        account: profil ? { email: profil.email, name: profil.nom } : null,
        flows: await lireMesFlows(),
        sessions: await lireSeances(),
        reminders: await lireMesRappels(profil),
        // Version 30 : ce qui n'est gardé que sur cet appareil (la page Privacy promet « everything »).
        onThisDevice: {
            practiceProfile: lireStockage(cleUtilisateur("iaYoga.quiz"), null),
            programs: lireStockage(cleUtilisateur("iaYoga.programmes"), null),
            feelings: lireStockage(cleUtilisateur("iaYoga.humeurs"), []),
            monthlyGoal: lireStockage(cleUtilisateur("iaYoga.objectifMois"), null),
            // Version 33 : l'historique d'alignement (scores et angles typiques, jamais d'image).
            alignmentHistory: lireStockage(cleUtilisateur("iaYoga.alignement"), []),
        },
    };
}

// Les rappels de pratique : les réglages de chaque appareil abonné et
// l'historique des rappels envoyés (null si on n'est pas connecté ou sans réseau).
async function lireMesRappels(profil) {
    if (!profil || !clientSupabase) return null;
    try {
        const [appareils, envois] = await Promise.all([
            clientSupabase.from("push_abonnements").select("fuseau, preferences, created_at, updated_at"),
            clientSupabase.from("rappels_envois").select("type, envoye_le"),
        ]);
        if (appareils.error || envois.error) return null;
        return {
            devices: appareils.data.map((a) => ({ timeZone: a.fuseau, settings: a.preferences, since: a.created_at, updated: a.updated_at })),
            sent: envois.data.map((e) => ({ type: e.type, date: e.envoye_le })),
        };
    } catch (erreur) {
        return null;
    }
}

async function telechargerJson(nomFichier, donnees) {
    // Dans l'appli : la feuille de partage du téléphone (Enregistrer, envoyer par email…).
    if (dansAppli()) return window.pontAppli.partagerFichier(nomFichier, JSON.stringify(donnees, null, 2));
    const blob = new Blob([JSON.stringify(donnees, null, 2)], { type: "application/json" });
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = nomFichier;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 1000);
}

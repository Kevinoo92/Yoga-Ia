// Les crédits et l'abonnement Premium (version 22, décidé avec Kevin le 10 décembre 2026).
//
// - 20 crédits offerts à l'inscription (migration 007_credits.sql), pour essayer ;
// - une séance avec la caméra (Practice ou Alignment) : 3 crédits ; un bilan par IA
//   (« AI feedback ») : 3 crédits ; un flow créé par IA : 2 crédits ;
// - un « Alignment Check-up » (3 ou 4 postures à la suite, version 35) : 5 crédits,
//   bilan par IA compris ;
// - Premium : tout est illimité ;
// - quand il n'y a plus assez de crédits : l'écran « Unlock YogaVela » propose Premium
//   (mis en avant) et des packs de crédits, volontairement moins avantageux.
//
// Les crédits vivent sur le serveur (Supabase), jamais dans le navigateur : on ne peut
// ni les modifier soi-même, ni les perdre en changeant de téléphone.
// Les achats : sur le site, par Stripe (fonction « paiement-stripe », la carte est tapée
// sur la page de Stripe) ; dans l'appli iPhone / Android, par Apple / Google (RevenueCat,
// voir appli/pont). Tant que Stripe n'est pas branché sur le serveur, les boutons
// affichent « test mode » et ne débitent rien.
// La bibliothèque, les séances et Practice sans caméra restent gratuits.

// La même grille que la fonction SQL cout_credits (migrations 007 et 012).
const COUTS_CREDITS = { camera: 3, circuit: 5, "bilan-ia": 3, "flow-ia": 2 };
const CREDITS_BIENVENUE = 20;
// Version 41 : 7 jours de Premium offerts à l'inscription, sans carte (migration 014, un test le vérifie).
const JOURS_ESSAI = 7;

const NOMS_ACTIONS_CREDITS = {
    camera: "A session with the camera coach",
    circuit: "An Alignment Check-up",
    "bilan-ia": "AI feedback on your pose",
    "flow-ia": "A flow created by AI",
};

// Les offres affichées (les prix définitifs se règlent dans App Store Connect et Google Play).
const OFFRES_YOGAVELA = {
    premium: [
        { id: "premium-annuel", titre: "Premium · yearly", prix: "€69.99 / year", periode: " / year", detail: "About €5.83 a month.", meilleure: true },
        { id: "premium-mensuel", titre: "Premium · monthly", prix: "€9.99 / month", periode: " / month", detail: "Cancel anytime." },
    ],
    packs: [
        { id: "credits-10", credits: 10, prix: "€4.99" },
        { id: "credits-30", credits: 30, prix: "€11.99" },
    ],
};

// --- Les règles, en fonctions pures (testées) ---

function estPremium(etat, maintenant = new Date()) {
    return Boolean(etat && etat.premiumJusquAu && new Date(etat.premiumJusquAu) > maintenant);
}

// L'essai gratuit (version 41) : Premium, mais ni payé ni à résilier.
function estEssai(etat, maintenant = new Date()) {
    return estPremium(etat, maintenant) && etat.essai === true;
}

// Les jours qui restent, le jour en cours compris (1 = dernier jour).
function joursEssaiRestants(etat, maintenant = new Date()) {
    if (!estEssai(etat, maintenant)) return 0;
    return Math.max(1, Math.ceil((new Date(etat.premiumJusquAu) - maintenant) / (24 * 60 * 60 * 1000)));
}

function texteJoursEssai(jours) {
    return jours <= 1 ? "last day" : jours + " days left";
}

function soldeCredits(etat) {
    return etat && Number.isFinite(Number(etat.solde)) ? Number(etat.solde) : 0;
}

function peutPayer(etat, action, maintenant = new Date()) {
    return estPremium(etat, maintenant) || soldeCredits(etat) >= COUTS_CREDITS[action];
}

// Combien de fois on peut encore faire cette action (Infinity pour Premium).
function utilisationsRestantes(etat, action, maintenant = new Date()) {
    if (estPremium(etat, maintenant)) return Infinity;
    return Math.floor(soldeCredits(etat) / COUTS_CREDITS[action]);
}

function texteCredits(etat, maintenant = new Date()) {
    if (estEssai(etat, maintenant)) return "✦ Free trial · " + texteJoursEssai(joursEssaiRestants(etat, maintenant));
    if (estPremium(etat, maintenant)) return "✦ Premium";
    const solde = soldeCredits(etat);
    return "✦ " + solde + (solde === 1 ? " credit" : " credits");
}

// Version 23 (revue mobile) : ce que coûte la caméra, dit AVANT d'appuyer sur le bouton.
// connecte : la personne a un compte ; etat : ses crédits (ou null si on ne les connaît pas encore).
// action : "camera" ou "circuit".
// Audit du 27 décembre 2026 : un invité peut essayer le coach caméra une fois par appareil,
// 60 secondes, sans compte (Align et Practice ; pas le Check-up ni l'IA, qui restent avec un compte).
const SECONDES_ESSAI_CAMERA_INVITE = 60;
const CLE_ESSAI_CAMERA_INVITE = "iaYoga.essaiCameraInvite";
const MESSAGE_FIN_ESSAI_CAMERA = "That was your free camera try. Create a free account to keep going: " + JOURS_ESSAI + " days of Premium on us.";

// valeur = ce qui est gardé sous CLE_ESSAI_CAMERA_INVITE (null : jamais essayé)
function essaiCameraInviteDisponible(valeur, action = "camera") {
    return action === "camera" && !valeur;
}

function lireEssaiCameraInvite() {
    try {
        return localStorage.getItem(CLE_ESSAI_CAMERA_INVITE);
    } catch {
        return "inconnu"; // sans stockage, pas d'essai (on ne pourrait pas s'en souvenir)
    }
}

function noterEssaiCameraInvite(maintenant = new Date()) {
    try {
        localStorage.setItem(CLE_ESSAI_CAMERA_INVITE, maintenant.toISOString().slice(0, 10));
    } catch {
        // rien : l'essai s'arrête quand même au bout de 60 s
    }
}

function noteCoutCamera(connecte, etat, maintenant = new Date(), action = "camera", essaiInvite = false) {
    if (!connecte && essaiInvite) return "📷 Try the camera coach free for " + SECONDES_ESSAI_CAMERA_INVITE + " seconds, no account needed.";
    if (!connecte) return "📷 The camera coach needs a free account: " + JOURS_ESSAI + " days of Premium on us.";
    if (estEssai(etat, maintenant)) return "📷 Camera coach included in your free trial (" + texteJoursEssai(joursEssaiRestants(etat, maintenant)) + ").";
    if (estPremium(etat, maintenant)) return "📷 Camera coach included in Premium.";
    const cout = COUTS_CREDITS[action];
    const quoi = action === "circuit" ? " credits per check-up, AI summary included" : " credits per camera session";
    if (!etat) return "📷 " + cout + quoi + ".";
    return "📷 " + cout + quoi + " · you have " + soldeCredits(etat) + ".";
}

function messageManqueCredits(action, etat) {
    const cout = COUTS_CREDITS[action];
    const solde = soldeCredits(etat);
    return NOMS_ACTIONS_CREDITS[action] + " costs " + cout + " credits, and you have " + solde + ".";
}

// --- Le serveur ---

let etatCredits = null; // le dernier état connu : { solde, premiumJusquAu }

function annoncerCredits(etat) {
    etatCredits = etat;
    window.dispatchEvent(new CustomEvent("yogavela:credits", { detail: etat }));
}

// La fonction SQL n'existe pas encore (migration 007 pas lancée) : on ne bloque pas l'appli.
function fonctionAbsente(erreur) {
    return Boolean(erreur) && (erreur.code === "PGRST202" || /could not find the function/i.test(erreur.message || ""));
}

// Les fonctions d'IA renvoient le nouveau solde après une réponse réussie.
function noterSoldeRecu(solde) {
    if (typeof solde === "number") {
        annoncerCredits({ solde, premiumJusquAu: (etatCredits && etatCredits.premiumJusquAu) || null, essai: Boolean(etatCredits && etatCredits.essai) });
    }
}

// L'état de la personne connectée, ou null (invité, ou serveur injoignable).
async function lireEtatCredits() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return null;
    try {
        const { data, error } = await clientSupabase.rpc("etat_credits");
        if (error || !data) return etatCredits;
        annoncerCredits(data);
        return data;
    } catch (erreur) {
        return etatCredits;
    }
}

// Payer une séance avec la caméra. Renvoie { ok: true, … } ou { ok: false, raison, message }.
// raison : « compte » (invité), « credits » (pas assez), « reseau », « absent » (pas encore
// ouvert sur le serveur). action : "camera", ou "circuit" (version 35, migration 012).
async function payerCamera(action = "camera") {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) {
        return { ok: false, raison: "compte", message: "Create a free account to try the camera coach: " + JOURS_ESSAI + " days of Premium are on us." };
    }
    try {
        const { data, error } = await clientSupabase.rpc("depenser_credits", { action });
        if (fonctionAbsente(error)) {
            console.warn("Credits aren't set up on the server yet (run 007_credits.sql).");
            return { ok: true, nonConfigure: true };
        }
        // Migration 012 pas encore lancée : le serveur refuse cette action (rien n'est dépensé).
        if (error && action !== "camera" && /paid on the server|unknown action/i.test(error.message || "")) {
            return { ok: false, raison: "absent", message: "The Alignment Check-up isn't open yet. No credits were used." };
        }
        if (error || !data) return { ok: false, raison: "reseau", message: "Can't reach YogaVela's servers. Check your internet connection." };
        if (!data.ok) {
            annoncerCredits({ solde: data.solde, premiumJusquAu: null });
            return { ok: false, raison: "credits", message: messageManqueCredits(action, data) };
        }
        annoncerCredits({ solde: data.solde, premiumJusquAu: data.premiumJusquAu,
            essai: Boolean(data.premiumJusquAu && etatCredits && etatCredits.essai) });
        return { ok: true, solde: data.solde, premium: Boolean(data.premiumJusquAu) };
    } catch (erreur) {
        return { ok: false, raison: "reseau", message: "Can't reach YogaVela's servers. Check your internet connection." };
    }
}

// --- Les paiements par Stripe ---
// La page actuelle (pour y revenir après Stripe ; le serveur ne garde que des pages connues).
function pageActuellePaiement() {
    const page = location.pathname.split("/").pop() || "accueil.html";
    return page === "circuit.html" ? "camera.html" : page; // le serveur ne connaît pas (encore) cette page
}

// action : "payer" (avec offre) ou "gerer" (l'abonnement). Renvoie { ok, url } ou
// { ok: false, erreur, nonConfigure }. Un test l'appelle avec le faux client.
async function demanderPaiement(action, offre) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in to buy credits or Premium." };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, erreur: "You're offline. Payments need an internet connection." };
    const corps = { action, page: pageActuellePaiement() };
    if (offre) corps.offre = offre;
    const { data, error } = await clientSupabase.functions.invoke("paiement-stripe", { body: corps });
    if (!error && data && typeof data.url === "string" && data.url.startsWith("https://")) return { ok: true, url: data.url };
    let message = "The payment page couldn't open. Please try again.";
    let statut = error && error.context && error.context.status;
    try {
        const detail = await error.context.json();
        if (detail && detail.erreur) message = detail.erreur;
    } catch (_erreur) {
        // pas de détail
    }
    // Fonction pas encore déployée, ou Stripe pas encore réglé : on reste en « mode test ».
    const nonConfigure = statut === 404 && action === "payer" || /aren't set up/.test(message);
    return { ok: false, erreur: message, nonConfigure };
}

// « Cancel my subscription » (version 40). Sur le site : la page de Stripe qui ouvre directement la
// résiliation. Dans l'appli : la page des abonnements d'Apple ou de Google (seuls eux peuvent arrêter
// un abonnement acheté dans l'appli). Renvoie { ok } ou { ok: false, erreur }.
async function ouvrirResiliation() {
    const profil = await utilisateurConnecte();
    if (!profil) return { ok: false, erreur: "Log in to cancel your subscription." };
    if (dansAppli()) {
        const gestion = await window.pontAppli.achats.adresseGestion(profil.id);
        const adresse = gestion.ok && gestion.url ? gestion.url : adresseAbonnementsMagasin(window.pontAppli.plateforme);
        window.pontAppli.ouvrir(adresse);
        return { ok: true };
    }
    const resultat = await demanderPaiement("resilier");
    if (resultat.ok) {
        location.assign(resultat.url);
        return { ok: true };
    }
    return { ok: false, erreur: resultat.erreur };
}

// La page « Abonnements » du magasin du téléphone (quand RevenueCat ne donne pas d'adresse).
function adresseAbonnementsMagasin(plateforme) {
    return plateforme === "android" ? "https://play.google.com/store/account/subscriptions" : "https://apps.apple.com/account/subscriptions";
}

// Dans le menu du compte (entete.js), une ligne « Cancel my subscription » pour qui est Premium.
function suivreLigneResiliation() {
    window.addEventListener("yogavela:credits", (evenement) => {
        const menu = document.querySelector(".menu-profil");
        if (!menu) return;
        let ligne = menu.querySelector(".ligne-resiliation");
        if (!estPremium(evenement.detail) || estEssai(evenement.detail)) { // l'essai gratuit : rien à résilier
            if (ligne) ligne.remove();
            return;
        }
        if (ligne) return;
        ligne = creerElement("button", "ligne-resiliation", "Cancel my subscription");
        ligne.type = "button";
        ligne.addEventListener("click", async () => {
            menu.hidden = true;
            const resultat = await ouvrirResiliation();
            if (!resultat.ok) {
                const fenetre = creerFenetre("Your subscription");
                fenetre.append(creerElement("p", "", resultat.erreur));
                document.body.append(fenetre);
                fenetre.showModal();
            }
        });
        const avant = menu.querySelector(".action-danger");
        menu.insertBefore(ligne, avant);
    });
}
if (typeof window !== "undefined") suivreLigneResiliation();

// --- Les achats dans l'appli iPhone / Android (Apple, Google, par RevenueCat) ---
// Apple et Google interdisent d'y vendre avec Stripe : dans l'appli, on n'appelle jamais
// « paiement-stripe ». Mêmes réponses que demanderPaiement, sans adresse à ouvrir.
async function acheterDansAppli(offre) {
    const profil = await utilisateurConnecte();
    if (!profil) return { ok: false, erreur: "Log in to buy credits or Premium." };
    return window.pontAppli.achats.acheter(profil.id, offre);
}

// Après un achat, le magasin prévient le serveur en quelques secondes : on relit le solde
// plusieurs fois. « pause » : pour les tests.
async function relireCreditsApresAchat(afficher, essais = 6, pause = 2500) {
    for (let i = 0; i < essais; i++) {
        const etat = await lireEtatCredits();
        if (etat) afficher(etat);
        await new Promise((suite) => setTimeout(suite, pause));
    }
}

// Sur le site : la politique de remboursement, en une ligne, avant de payer. Pas de case à
// cocher : on rembourse pendant 14 jours, donc on ne demande à personne d'y renoncer.
const TEXTE_REMBOURSEMENT = "Premium renews automatically; cancel anytime. 14-day refunds (for packs: unused credits). ";

function creerPiedOffresSite() {
    const pied = creerElement("p", "compteur", TEXTE_REMBOURSEMENT);
    const lien = creerElement("a", "", "Terms and refunds");
    lien.href = "terms.html#refunds";
    pied.append(lien);
    return pied;
}

// Ce que l'appli ajoute en bas de « Unlock YogaVela » : retrouver un achat (obligatoire chez
// Apple) et les conditions de l'abonnement.
function creerPiedOffresAppli(profil, afficherNote, montrerSolde) {
    const pied = creerElement("div", "pied-offres-appli");
    const restaurer = creerElement("button", "lien-bouton", "Restore purchases");
    restaurer.type = "button";
    restaurer.addEventListener("click", async () => {
        restaurer.disabled = true;
        afficherNote("Looking for your purchases…");
        const resultat = await window.pontAppli.achats.restaurer(profil.id);
        restaurer.disabled = false;
        afficherNote(resultat.ok ? "Done. If you have an active subscription, it will appear in a few seconds." : resultat.erreur,
            resultat.ok || resultat.nonConfigure ? "info" : "erreur");
        if (resultat.ok) relireCreditsApresAchat(montrerSolde);
    });
    const conditions = creerElement("p", "compteur", "Premium renews automatically until you cancel it, at least 24 hours before the end " +
        "of the period, in your phone's store settings. ");
    const lien = (texte, page) => {
        const a = creerElement("a", "", texte);
        a.href = page;
        return a;
    };
    conditions.append(lien("Terms", "terms.html"), " · ", lien("Privacy", "privacy.html"));
    pied.append(restaurer, conditions);
    return pied;
}

// Au retour de Stripe (?paiement=ok ou ?paiement=annule) : un message, puis le nouveau solde
// (Stripe prévient le serveur en quelques secondes, d'où plusieurs lectures).
function accueillirRetourPaiement() {
    const parametres = new URLSearchParams(location.search);
    const retour = parametres.get("paiement");
    if (!retour) return;
    parametres.delete("paiement");
    const reste = parametres.toString();
    history.replaceState(null, "", location.pathname + (reste ? "?" + reste : "") + location.hash);
    const fenetre = creerFenetre(retour === "ok" ? "Thank you!" : "Payment cancelled", "fenetre-offres");
    document.body.append(fenetre);
    const message = creerElement("p", "", retour === "ok"
        ? "Your payment went through. Your credits or Premium will appear in a few seconds."
        : "No problem: nothing was charged.");
    const solde = creerElement("p", "solde-offres", texteCredits(etatCredits));
    solde.hidden = retour !== "ok";
    const bouton = creerElement("button", "bouton-principal bouton-large", "Continue");
    bouton.type = "button";
    bouton.addEventListener("click", () => fenetre.close());
    fenetre.append(message, solde, bouton);
    fenetre.showModal();
    if (retour === "ok") {
        let essais = 0;
        const relire = async () => {
            const etat = await lireEtatCredits();
            if (etat) solde.textContent = texteCredits(etat);
            if (++essais < 6) setTimeout(relire, 2500);
        };
        relire();
    }
}

// --- L'écran « Unlock YogaVela » ---
// options : { action, message } (pourquoi il s'ouvre, facultatif).
function ouvrirOffres(options = {}) {
    const fenetre = creerFenetre("Unlock YogaVela", "fenetre-offres");
    document.body.append(fenetre);
    const profil = profilActuel();
    const intro = creerElement("p", "intro-offres", options.message ||
        "The library and the sessions stay free. Credits unlock the camera coach and the AI.");
    fenetre.append(intro);

    if (!profil) {
        const bouton = creerElement("button", "bouton-principal bouton-large", "Create my free account");
        bouton.type = "button";
        bouton.addEventListener("click", () => {
            fenetre.close();
            ouvrirConnexion("inscription");
        });
        intro.textContent = "Create a free account: " + JOURS_ESSAI + " days of Premium are on us, no card needed: the camera coach and the AI, unlimited.";
        fenetre.append(creerElement("p", "compteur", "Then " + CREDITS_BIENVENUE + " credits to keep going (about " +
            Math.floor(CREDITS_BIENVENUE / COUTS_CREDITS.camera) + " camera sessions). The library and the sessions stay free."), bouton);
        fenetre.showModal();
        return fenetre;
    }

    const solde = creerElement("p", "solde-offres", texteCredits(etatCredits));
    const note = creerElement("p", "message-connexion info", "");
    note.hidden = true;
    const afficherNote = (texte, type = "info") => {
        note.hidden = false;
        note.className = "message-connexion " + type;
        note.textContent = texte;
        note.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };
    const montrerSolde = (etat) => { solde.textContent = texteCredits(etat); };
    // Un clic sur une offre : dans l'appli, l'achat d'Apple ou de Google ; sur le site, la page de paiement Stripe (ou « test mode » si Stripe
    // n'est pas encore branché sur le serveur).
    const choisir = async (evenement, idOffre) => {
        const carte = evenement.currentTarget;
        carte.disabled = true;
        if (dansAppli()) {
            afficherNote("Opening the store…");
            const achat = await acheterDansAppli(idOffre);
            carte.disabled = false;
            afficherNote(achat.ok ? "Thank you! Your credits or Premium will appear in a few seconds." : achat.erreur,
                achat.ok || achat.annule || achat.nonConfigure ? "info" : "erreur");
            if (achat.ok) relireCreditsApresAchat(montrerSolde);
            return;
        }
        afficherNote("Opening the secure payment page…");
        const resultat = await demanderPaiement("payer", idOffre);
        if (resultat.ok) {
            location.assign(resultat.url);
            return;
        }
        carte.disabled = false;
        if (resultat.nonConfigure) {
            afficherNote("Payments aren't open yet. YogaVela is in test mode: nothing is charged.");
        } else {
            afficherNote(resultat.erreur, "erreur");
        }
    };

    // Version 41 : pendant l'essai gratuit, on dit ce qu'il reste, puis les offres (rien à résilier).
    if (estEssai(etatCredits)) {
        const fin = new Date(etatCredits.premiumJusquAu).toLocaleDateString("en-GB", { day: "numeric", month: "long" });
        if (!options.message) intro.textContent = "You're on your free Premium trial: " + texteJoursEssai(joursEssaiRestants(etatCredits)) + ".";
        intro.after(creerElement("p", "note-essai", "Everything is unlimited until " + fin + ". Nothing is charged when it ends: " +
            "you simply go back to credits. To keep everything unlimited:"));
    }

    // Déjà Premium : on montre jusqu'à quand, et où gérer l'abonnement.
    if (estPremium(etatCredits) && !estEssai(etatCredits)) {
        if (!options.message) intro.textContent = "Thank you for being Premium!";
        const fin = new Date(etatCredits.premiumJusquAu).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
        const gerer = creerElement("button", "bouton-secondaire bouton-large", "Manage my subscription");
        gerer.type = "button";
        gerer.addEventListener("click", async () => {
            gerer.disabled = true;
            if (dansAppli()) {
                const gestion = await window.pontAppli.achats.adresseGestion(profil.id);
                gerer.disabled = false;
                if (gestion.ok && gestion.url) window.pontAppli.ouvrir(gestion.url);
                else afficherNote("This subscription wasn't started in this app: you can manage it where you subscribed.");
                return;
            }
            const resultat = await demanderPaiement("gerer");
            if (resultat.ok) {
                location.assign(resultat.url);
                return;
            }
            gerer.disabled = false;
            afficherNote(resultat.erreur, "erreur");
        });
        // Version 40 : la résiliation, visible et en un clic (loi française : « résilier en 3 clics »).
        const resilier = creerElement("button", "bouton-secondaire bouton-large bouton-resilier", "Cancel my subscription");
        resilier.type = "button";
        resilier.addEventListener("click", async () => {
            resilier.disabled = true;
            const resultat = await ouvrirResiliation();
            resilier.disabled = false;
            if (!resultat.ok) afficherNote(resultat.erreur, "erreur");
        });
        fenetre.append(solde, creerElement("p", "", "You're Premium until " + fin + ": the camera coach and the AI are unlimited."),
            gerer, resilier,
            creerElement("p", "note-resiliation", "Cancelling stops the renewal: Premium stays active until " + fin + "."), note);
        fenetre.showModal();
        return fenetre;
    }

    // Les prix affichés : les nôtres sur le site, ceux du magasin dans l'appli.
    const prixAffiches = {};
    const prixOffre = (offre) => (prixAffiches[offre.id] = creerElement("span", "prix-offre", offre.prix));

    const titrePremium = creerElement("h3", "", "Premium: everything, unlimited");
    const listePremium = creerElement("ul", "liste-avantages");
    for (const avantage of ["The camera coach in every session", "AI feedback on your poses", "Flows designed for you by AI"]) {
        listePremium.append(creerElement("li", "", avantage));
    }
    const cartesPremium = creerElement("div", "cartes-offres");
    for (const offre of OFFRES_YOGAVELA.premium) {
        const carte = creerElement("button", "carte-offre" + (offre.meilleure ? " meilleure" : ""));
        carte.type = "button";
        if (offre.meilleure) carte.append(creerElement("span", "badge-offre", "Best value"));
        carte.append(creerElement("strong", "", offre.titre), prixOffre(offre),
            // Dans l'appli, le prix dépend du pays : on n'affiche pas notre calcul en euros.
            creerElement("span", "compteur", dansAppli() && offre.meilleure ? "One payment a year." : offre.detail));
        carte.addEventListener("click", (evenement) => choisir(evenement, offre.id));
        cartesPremium.append(carte);
    }

    const titrePacks = creerElement("h3", "", "Or a pack of credits");
    const cartesPacks = creerElement("div", "cartes-offres cartes-packs");
    for (const pack of OFFRES_YOGAVELA.packs) {
        const carte = creerElement("button", "carte-offre");
        carte.type = "button";
        carte.append(creerElement("strong", "", pack.credits + " credits"), prixOffre(pack),
            creerElement("span", "compteur", "About " + Math.floor(pack.credits / COUTS_CREDITS.camera) + " camera sessions"));
        carte.addEventListener("click", (evenement) => choisir(evenement, pack.id));
        cartesPacks.append(carte);
    }

    const grille = creerElement("p", "compteur grille-couts", "Camera session: " + COUTS_CREDITS.camera +
        " credits · Alignment Check-up: " + COUTS_CREDITS.circuit + " credits · AI feedback: " + COUTS_CREDITS["bilan-ia"] + " credits · AI flow: " + COUTS_CREDITS["flow-ia"] + " credits");

    fenetre.append(solde, titrePremium, listePremium, cartesPremium, titrePacks, cartesPacks, note, grille);
    if (dansAppli()) {
        fenetre.append(creerPiedOffresAppli(profil, afficherNote, montrerSolde));
        window.pontAppli.achats.prix(profil.id).then((resultat) => {
            for (const offre of [...OFFRES_YOGAVELA.premium, ...OFFRES_YOGAVELA.packs]) {
                const prix = (resultat.prix || {})[offre.id];
                if (prix) prixAffiches[offre.id].textContent = prix + (offre.periode || "");
            }
        });
    } else {
        fenetre.append(creerPiedOffresSite());
    }
    fenetre.showModal();
    lireEtatCredits().then((etat) => { if (etat) solde.textContent = texteCredits(etat); });
    return fenetre;
}

// --- La pastille « ✦ 17 credits » dans la bannière (personnes connectées) ---
function installerPastilleCredits() {
    const zone = document.querySelector(".banniere .zone-compte");
    if (!zone || !profilActuel() || zone.querySelector(".pastille-credits")) return;
    const pastille = creerElement("button", "pastille-credits", etatCredits ? texteCredits(etatCredits) : "✦ …");
    pastille.type = "button";
    pastille.setAttribute("aria-label", "My credits");
    pastille.addEventListener("click", () => ouvrirOffres());
    zone.prepend(pastille);
    lireEtatCredits();
}

// La petite phrase au-dessus de « Turn on camera » (Align et Practice).
function afficherNoteCamera() {
    const notes = document.querySelectorAll(".note-cout-camera");
    if (!notes.length) return;
    notes.forEach((note) => {
        const action = note.dataset.action || "camera";
        note.textContent = noteCoutCamera(Boolean(profilActuel()), etatCredits, new Date(), action,
            essaiCameraInviteDisponible(lireEssaiCameraInvite(), action));
        note.hidden = false;
    });
}

window.addEventListener("yogavela:credits", (evenement) => {
    const pastille = document.querySelector(".pastille-credits");
    if (pastille && evenement.detail) pastille.textContent = texteCredits(evenement.detail);
    afficherNoteCamera();
});
// entete.js refait la zone du compte à la connexion : on remet la pastille ensuite.
window.addEventListener("yogavela:compte", () => {
    etatCredits = null;
    installerPastilleCredits();
    afficherNoteCamera();
});
if (typeof document !== "undefined" && document.querySelector) {
    installerPastilleCredits();
    afficherNoteCamera();
    if (document.body && !document.getElementById("resume")) accueillirRetourPaiement(); // pas dans tests.html
}

// Les crédits et l'abonnement Premium (version 22, décidé avec Kevin le 10 décembre 2026).
//
// - 20 crédits offerts à l'inscription (migration 007_credits.sql), pour essayer ;
// - une séance avec la caméra (Practice ou Alignment) : 3 crédits ; un bilan par IA
//   (« AI feedback ») : 3 crédits ; un flow créé par IA : 2 crédits ;
// - Premium : tout est illimité ;
// - quand il n'y a plus assez de crédits : l'écran « Unlock Yogia » propose Premium
//   (mis en avant) et des packs de crédits, volontairement moins avantageux.
//
// Les crédits vivent sur le serveur (Supabase), jamais dans le navigateur : on ne peut
// ni les modifier soi-même, ni les perdre en changeant de téléphone. Les achats se
// feront dans l'appli iPhone / Android (Apple, Google, par RevenueCat) : pour l'instant,
// les boutons d'achat ne débitent rien (« mode test »).
// La bibliothèque, les séances et Practice sans caméra restent gratuits.

// La même grille que la fonction SQL cout_credits (migration 007).
const COUTS_CREDITS = { camera: 3, "bilan-ia": 3, "flow-ia": 2 };
const CREDITS_BIENVENUE = 20;

const NOMS_ACTIONS_CREDITS = {
    camera: "A session with the camera coach",
    "bilan-ia": "AI feedback on your pose",
    "flow-ia": "A flow created by AI",
};

// Les offres affichées (les prix définitifs se règlent dans App Store Connect et Google Play).
const OFFRES_YOGIA = {
    premium: [
        { id: "premium-annuel", titre: "Premium · yearly", prix: "€59.99 / year", detail: "About €5 a month.", meilleure: true },
        { id: "premium-mensuel", titre: "Premium · monthly", prix: "€9.99 / month", detail: "Cancel anytime." },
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
    if (estPremium(etat, maintenant)) return "✦ Premium";
    const solde = soldeCredits(etat);
    return "✦ " + solde + (solde === 1 ? " credit" : " credits");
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
    window.dispatchEvent(new CustomEvent("yogia:credits", { detail: etat }));
}

// La fonction SQL n'existe pas encore (migration 007 pas lancée) : on ne bloque pas l'appli.
function fonctionAbsente(erreur) {
    return Boolean(erreur) && (erreur.code === "PGRST202" || /could not find the function/i.test(erreur.message || ""));
}

// Les fonctions d'IA renvoient le nouveau solde après une réponse réussie.
function noterSoldeRecu(solde) {
    if (typeof solde === "number") annoncerCredits({ solde, premiumJusquAu: (etatCredits && etatCredits.premiumJusquAu) || null });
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
// raison : « compte » (invité), « credits » (pas assez), « reseau ».
async function payerCamera() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) {
        return { ok: false, raison: "compte", message: "Create a free account to try the camera coach: " + CREDITS_BIENVENUE + " credits are on us." };
    }
    try {
        const { data, error } = await clientSupabase.rpc("depenser_credits", { action: "camera" });
        if (fonctionAbsente(error)) {
            console.warn("Credits aren't set up on the server yet (run 007_credits.sql).");
            return { ok: true, nonConfigure: true };
        }
        if (error || !data) return { ok: false, raison: "reseau", message: "Can't reach Yogia's servers. Check your internet connection." };
        if (!data.ok) {
            annoncerCredits({ solde: data.solde, premiumJusquAu: null });
            return { ok: false, raison: "credits", message: messageManqueCredits("camera", data) };
        }
        annoncerCredits({ solde: data.solde, premiumJusquAu: data.premiumJusquAu });
        return { ok: true, solde: data.solde, premium: Boolean(data.premiumJusquAu) };
    } catch (erreur) {
        return { ok: false, raison: "reseau", message: "Can't reach Yogia's servers. Check your internet connection." };
    }
}

// --- L'écran « Unlock Yogia » ---
// options : { action, message } (pourquoi il s'ouvre, facultatif).
function ouvrirOffres(options = {}) {
    const fenetre = creerFenetre("Unlock Yogia", "fenetre-offres");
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
        intro.textContent = "Create a free account: " + CREDITS_BIENVENUE + " credits are on us, to try the camera coach and the AI.";
        fenetre.append(creerElement("p", "compteur", "That's about " + Math.floor(CREDITS_BIENVENUE / COUTS_CREDITS.camera) +
            " sessions with the camera coach. The library and the sessions stay free."), bouton);
        fenetre.showModal();
        return fenetre;
    }

    const solde = creerElement("p", "solde-offres", texteCredits(etatCredits));
    const note = creerElement("p", "message-connexion info", "");
    note.hidden = true;
    const choisir = () => {
        note.hidden = false;
        note.textContent = "Purchases will open with the Yogia app for iPhone and Android. Yogia is in test mode: nothing is charged.";
        note.scrollIntoView({ block: "nearest", behavior: "smooth" });
    };

    const titrePremium = creerElement("h3", "", "Premium: everything, unlimited");
    const listePremium = creerElement("ul", "liste-avantages");
    for (const avantage of ["The camera coach in every session", "AI feedback on your poses", "Flows designed for you by AI"]) {
        listePremium.append(creerElement("li", "", avantage));
    }
    const cartesPremium = creerElement("div", "cartes-offres");
    for (const offre of OFFRES_YOGIA.premium) {
        const carte = creerElement("button", "carte-offre" + (offre.meilleure ? " meilleure" : ""));
        carte.type = "button";
        if (offre.meilleure) carte.append(creerElement("span", "badge-offre", "Best value"));
        carte.append(creerElement("strong", "", offre.titre), creerElement("span", "prix-offre", offre.prix),
            creerElement("span", "compteur", offre.detail));
        carte.addEventListener("click", choisir);
        cartesPremium.append(carte);
    }

    const titrePacks = creerElement("h3", "", "Or a pack of credits");
    const cartesPacks = creerElement("div", "cartes-offres cartes-packs");
    for (const pack of OFFRES_YOGIA.packs) {
        const carte = creerElement("button", "carte-offre");
        carte.type = "button";
        carte.append(creerElement("strong", "", pack.credits + " credits"), creerElement("span", "prix-offre", pack.prix),
            creerElement("span", "compteur", "About " + Math.floor(pack.credits / COUTS_CREDITS.camera) + " camera sessions"));
        carte.addEventListener("click", choisir);
        cartesPacks.append(carte);
    }

    const grille = creerElement("p", "compteur grille-couts", "Camera session: " + COUTS_CREDITS.camera +
        " credits · AI feedback: " + COUTS_CREDITS["bilan-ia"] + " credits · AI flow: " + COUTS_CREDITS["flow-ia"] + " credits");

    fenetre.append(solde, titrePremium, listePremium, cartesPremium, titrePacks, cartesPacks, note, grille);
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

window.addEventListener("yogia:credits", (evenement) => {
    const pastille = document.querySelector(".pastille-credits");
    if (pastille && evenement.detail) pastille.textContent = texteCredits(evenement.detail);
});
// entete.js refait la zone du compte à la connexion : on remet la pastille ensuite.
window.addEventListener("yogia:compte", () => {
    etatCredits = null;
    installerPastilleCredits();
});
if (typeof document !== "undefined" && document.querySelector) installerPastilleCredits();

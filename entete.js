// La bannière en haut de chaque page : le nom YogaVela à gauche, le menu,
// et la connexion à droite. Elle est fabriquée ici une seule fois,
// au lieu d'être recopiée dans chaque fichier HTML.

const LIENS_MENU = [
    { href: "accueil.html", texte: "Today" },
    { href: "index.html", texte: "Poses" },
    { href: "flow.html", texte: "Flows" },
    { href: "seance.html", texte: "Practice" },
    { href: "camera.html", texte: "Alignment" },
    { href: "dashboard.html", texte: "Progress" },
];

// La barre d'onglets en bas de l'écran, sur téléphone (comme une vraie appli).
// Chaque onglet : l'adresse, un libellé court et une petite icône dessinée en SVG
// (des traits dans un carré de 24 × 24).
const ONGLETS_MOBILE = [
    // « Today » (version 19) remplace « Practice » : on lance une séance depuis Today ou Flows.
    { href: "accueil.html", texte: "Today", icone: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>' },
    { href: "index.html", texte: "Poses", icone: '<rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/>' },
    { href: "flow.html", texte: "Flows", icone: '<path d="M3 8c3-3 6 3 9 0s6 3 9 0M3 13c3-3 6 3 9 0s6 3 9 0M3 18c3-3 6 3 9 0s6 3 9 0"/>' },
    { href: "camera.html", texte: "Align", icone: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5" class="plein"/>' },
    { href: "dashboard.html", texte: "Progress", icone: '<path d="M4 20h16"/><rect x="5" y="12" width="3" height="5" rx="1"/><rect x="10.5" y="8" width="3" height="9" rx="1"/><rect x="16" y="4" width="3" height="13" rx="1"/>' },
];

function construireOngletsMobile(pageActuelle) {
    const barre = document.createElement("nav");
    barre.className = "barre-onglets";
    barre.setAttribute("aria-label", "Main");
    for (const onglet of ONGLETS_MOBILE) {
        const lien = document.createElement("a");
        lien.href = onglet.href;
        lien.className = "onglet-mobile";
        if (onglet.href === pageActuelle) lien.setAttribute("aria-current", "page");
        // Ces icônes sont écrites par nous (pas par un visiteur) : innerHTML ne présente pas de risque ici.
        lien.innerHTML = '<svg viewBox="0 0 24 24" aria-hidden="true">' + onglet.icone + "</svg>";
        const libelle = document.createElement("span");
        libelle.textContent = onglet.texte;
        lien.append(libelle);
        barre.append(lien);
    }
    return barre;
}

function creerElement(type, classe, texte) {
    const element = document.createElement(type);
    if (classe) element.className = classe;
    if (texte) element.textContent = texte;
    return element;
}

// « Skip to content » (version 38) : au clavier ou au lecteur d'écran, on saute le menu.
// Invisible tant qu'il n'a pas le focus.
function creerLienEvitement() {
    const lien = creerElement("a", "lien-evitement", "Skip to content");
    lien.href = "#contenu";
    lien.addEventListener("click", (evenement) => {
        const contenu = document.querySelector("main");
        if (!contenu) return;
        evenement.preventDefault();
        contenu.tabIndex = -1;
        contenu.focus();
    });
    return lien;
}

function construireEntete() {
    const entete = creerElement("header", "banniere");

    // À gauche : le logo et le nom
    const marque = creerElement("a", "marque");
    marque.href = "accueil.html";
    marque.append(creerLogo(), document.createTextNode("YogaVela"));

    // Au milieu : le menu. On repère la page actuelle grâce à l'adresse.
    let pageActuelle = window.location.pathname.split("/").pop() || "accueil.html";
    // Quand on choisit une posture pour la page Alignment (ou pour un flow),
    // le menu reste sur « Alignment » (ou « Flows »).
    const pour = new URLSearchParams(window.location.search).get("pour");
    // À l'adresse du site (« / »), c'est la page publique : aucun onglet n'est choisi.
    if (document.querySelector(".page-presentation")) pageActuelle = "";
    if (pageActuelle === "circuit.html") pageActuelle = "camera.html"; // le circuit fait partie d'Alignment
    if (pour === "alignement") pageActuelle = "camera.html";
    if (pour === "flow") pageActuelle = "flow.html";
    const menu = creerElement("nav", "menu");
    menu.setAttribute("aria-label", "Main menu");
    for (const lien of LIENS_MENU) {
        const a = creerElement("a", lien.href === pageActuelle ? "actif" : "", lien.texte);
        a.href = lien.href;
        if (lien.href === pageActuelle) a.setAttribute("aria-current", "page");
        menu.append(a);
    }

    entete.append(marque, menu, creerZoneCompte());
    document.body.prepend(creerLienEvitement(), entete);
    // La barre d'onglets du bas : le CSS ne l'affiche que sur les petits écrans.
    document.body.append(construireOngletsMobile(pageActuelle));
    // Le pied de page : confidentialité, conditions et numéro de version.
    document.body.append(construirePiedDePage());
    if (typeof mettreAJourBoutonsInstallation === "function") mettreAJourBoutonsInstallation();
    // Le lotus des en-têtes, les chakras et le Om des marges : decor.js.
    decorerEntetes();
    decorerPage();
}

// --- Le pied de page, commun à toutes les pages ---

// Écrire à YogaVela (version 37) : ouvre l'appli d'emails de la personne, avec la version et
// la page dans l'objet, pour retrouver vite un problème. Rien n'est envoyé tout seul.
const EMAIL_CONTACT = "karmaandco@gmail.com";

function adresseContact() {
    const version = typeof VERSION_APPLI === "string" ? VERSION_APPLI : "?";
    const page = window.location.pathname.split("/").pop() || "accueil.html";
    return "mailto:" + EMAIL_CONTACT + "?subject=" + encodeURIComponent("YogaVela: question or problem (" + version + ", " + page + ")");
}

function construirePiedDePage() {
    const pied = creerElement("footer", "pied-page");
    const confidentialite = creerElement("a", "", "Privacy");
    confidentialite.href = "privacy.html";
    const conditions = creerElement("a", "", "Terms");
    conditions.href = "terms.html";
    // Les mentions légales (version 40), obligatoires pour un site professionnel en France.
    const mentions = creerElement("a", "", "Legal notice");
    mentions.href = "mentions-legales.html";
    const aide = creerElement("a", "", "Help");
    aide.href = "help.html";
    // Le numéro est écrit par hors-ligne.js (voir texteVersion).
    const contact = creerElement("a", "", "Contact us");
    contact.href = adresseContact();
    // L'écran de la télé ou de l'ordinateur (tv.html), facile à trouver depuis un ordinateur ;
    // pas dans l'appli du téléphone : c'est l'autre appareil qui l'ouvre.
    const tele = [];
    if (!(typeof dansAppli === "function" && dansAppli()) && !document.body.classList.contains("page-tv")) {
        const lienTele = creerElement("a", "", "📺 TV screen");
        lienTele.href = "tv.html";
        tele.push(lienTele);
    }
    // 30 décembre 2026 : installer YogaVela sur l'ordinateur (installation.js montre le bouton
    // seulement quand le navigateur le propose).
    const installer = creerElement("button", "bouton-installer", "⬇️ Install YogaVela");
    installer.type = "button";
    installer.dataset.installer = "";
    installer.hidden = true;
    tele.push(installer);
    // Les sept chakras, en petit, ferment la page (decor.js).
    // Version 41 : la langue (traduction.js).
    const langue = typeof creerChoixLangue === "function" ? [creerChoixLangue()] : [];
    pied.append(creerLigneChakras("ligne-chakras"), aide, confidentialite, conditions, mentions, contact, ...tele, ...langue, creerElement("span", "version-appli"));
    return pied;
}

// --- À droite de la bannière : le compte ---

function creerZoneCompte() {
    const zoneCompte = creerElement("div", "zone-compte");
    const profil = profilActuel();
    if (!profil) {
        const boutonConnexion = creerElement("button", "bouton-secondaire", "Log in");
        boutonConnexion.addEventListener("click", () => ouvrirConnexion("connexion"));
        const boutonInscription = creerElement("button", "bouton-principal bouton-inscription", "Sign up");
        boutonInscription.addEventListener("click", () => ouvrirConnexion("inscription"));
        zoneCompte.append(boutonConnexion, boutonInscription);
        return zoneCompte;
    }

    const boutonProfil = creerElement("button", "bouton-profil");
    boutonProfil.setAttribute("aria-label", "Account menu");
    boutonProfil.append(creerElement("span", "pastille", profil.nom.charAt(0).toUpperCase()),
        creerElement("span", "nom-profil", profil.nom));
    const menuProfil = creerElement("div", "menu-profil");
    menuProfil.hidden = true;

    const email = creerElement("p", "email-profil", profil.email);
    const lienDashboard = creerElement("a", "", "My progress");
    lienDashboard.href = "dashboard.html";

    // « Export my data » : un fichier avec tous tes flows et tes séances (RGPD).
    const boutonExport = creerElement("button", "", "Export my data");
    boutonExport.addEventListener("click", async () => {
        boutonExport.disabled = true;
        try {
            await telechargerJson("yogavela-my-data.json", await exporterMesDonnees());
        } catch (erreur) {
            const fenetre = creerFenetre("Your data couldn't be downloaded");
            fenetre.append(creerElement("p", "", traduireErreur(erreur)));
            document.body.append(fenetre);
            fenetre.showModal();
        }
        boutonExport.disabled = false;
    });

    const boutonDeconnexion = creerElement("button", "", "Log out");
    boutonDeconnexion.addEventListener("click", async () => {
        await seDeconnecter();
        window.location.reload();
    });

    // Le numéro de version (version.js), pour savoir quelle version tourne.
    const version = creerElement("p", "version-appli", typeof texteVersion === "function" ? texteVersion() : "");
    const lienConfidentialite = creerElement("a", "", "Privacy & terms");
    lienConfidentialite.href = "privacy.html";
    const lienAide = creerElement("a", "", "Help");
    lienAide.href = "help.html";
    const lienContact = creerElement("a", "", "Contact us");
    lienContact.href = adresseContact();
    // « Delete my account » : rangé tout en bas, en rouge, avec une fenêtre de confirmation.
    const boutonSuppression = creerElement("button", "action-danger", "Delete my account");
    boutonSuppression.addEventListener("click", () => {
        menuProfil.hidden = true;
        ouvrirSuppressionCompte();
    });
    menuProfil.append(email, lienDashboard, boutonExport, lienAide, lienConfidentialite, lienContact, boutonDeconnexion, boutonSuppression, version);
    boutonProfil.addEventListener("click", () => {
        menuProfil.hidden = !menuProfil.hidden;
    });
    // Version 30 : un clic ailleurs, ou Échap, referme le menu.
    boutonProfil.setAttribute("aria-expanded", "false");
    new MutationObserver(() => boutonProfil.setAttribute("aria-expanded", String(!menuProfil.hidden)))
        .observe(menuProfil, { attributes: true, attributeFilter: ["hidden"] });
    document.addEventListener("click", (evenement) => {
        if (!zoneCompte.contains(evenement.target)) menuProfil.hidden = true;
    });
    document.addEventListener("keydown", (evenement) => {
        if (evenement.key !== "Escape" || menuProfil.hidden) return;
        menuProfil.hidden = true;
        boutonProfil.focus();
    });
    zoneCompte.append(boutonProfil, menuProfil);
    return zoneCompte;
}

// Quand on se connecte ou se déconnecte (même dans un autre onglet), on refait la zone du compte.
window.addEventListener("yogavela:compte", () => {
    const ancienne = document.querySelector(".banniere .zone-compte");
    if (ancienne) ancienne.replaceWith(creerZoneCompte());
});

// --- Les petites fenêtres ---

// Fabrique un champ avec son étiquette : <label> + <input>.
function creerChamp(id, texte, type, autocomplete) {
    const etiquette = creerElement("label", "", texte);
    etiquette.htmlFor = id;
    const champ = creerElement("input", "recherche");
    champ.id = id;
    champ.type = type;
    champ.required = true;
    champ.autocomplete = autocomplete;
    return [etiquette, champ];
}

// Un champ mot de passe avec un petit bouton « Show ».
function creerChampMotDePasse(id, texte, autocomplete) {
    const [etiquette, champ] = creerChamp(id, texte, "password", autocomplete);
    const zone = creerElement("div", "zone-mot-de-passe");
    const boutonVoir = creerElement("button", "lien-bouton", "Show");
    boutonVoir.type = "button";
    boutonVoir.addEventListener("click", () => {
        const cache = champ.type === "password";
        champ.type = cache ? "text" : "password";
        boutonVoir.textContent = cache ? "Hide" : "Show";
    });
    zone.append(champ, boutonVoir);
    return [etiquette, champ, zone];
}

// Une fenêtre vide avec un titre et un bouton ✕. Elle se retire de la page en se fermant.
function creerFenetre(titreTexte, classe) {
    const fenetre = creerElement("dialog", "fenetre fenetre-connexion " + (classe || ""));
    const fermer = creerElement("button", "bouton-fermer", "✕");
    fermer.type = "button";
    fermer.setAttribute("aria-label", "Close");
    fermer.addEventListener("click", () => fenetre.close());
    fenetre.append(fermer, creerElement("h2", "", titreTexte));
    fenetre.addEventListener("close", () => fenetre.remove());
    return fenetre;
}

// Une question avant une action qu'on ne peut pas annuler (version 30). Renvoie une
// promesse : true si la personne confirme ; false avec l'autre bouton, ✕ ou Échap.
function demanderConfirmation({ titre, texte, oui, non = "Cancel" }) {
    return new Promise((resoudre) => {
        const fenetre = creerFenetre(titre, "fenetre-confirmation");
        const boutonNon = creerElement("button", "bouton-secondaire", non);
        const boutonOui = creerElement("button", "bouton-danger", oui);
        boutonNon.type = boutonOui.type = "button";
        let reponse = false;
        boutonNon.addEventListener("click", () => fenetre.close());
        boutonOui.addEventListener("click", () => { reponse = true; fenetre.close(); });
        fenetre.addEventListener("close", () => resoudre(reponse));
        const boutons = creerElement("div", "boutons-fenetre");
        boutons.append(boutonNon, boutonOui);
        fenetre.append(creerElement("p", "", texte), boutons);
        document.body.append(fenetre);
        fenetre.showModal();
        boutonNon.focus(); // le choix sans risque d'abord
    });
}

function afficherMessage(message, type, texte) {
    message.className = "message-connexion " + type;
    message.textContent = texte;
}

// Les boutons de connexion externes. Version 40 : « Sign in with Apple » est prêt dans le code,
// mais son bouton reste caché tant qu'Apple n'est pas activé dans Supabase (il demande le compte
// Apple Developer). Un bouton qui répond « bientôt » inquiète plus qu'il n'aide.
// Apple d'abord : Apple demande que son bouton soit au moins aussi visible que les autres.
const SERVICES_EXTERNES = ["Apple", "Google"];

function creerBoutonsExternes(message) {
    const zone = creerElement("div", "connexions-externes");
    for (const service of SERVICES_EXTERNES) {
        const bouton = creerElement("button", "bouton-externe");
        bouton.type = "button";
        bouton.append(creerElement("span", "icone-externe " + service.toLowerCase(), service === "Google" ? "G" : ""),
            document.createTextNode("Continue with " + service));
        if (service === "Apple") {
            bouton.hidden = true;
            serviceEstActive("apple").then((active) => { bouton.hidden = active !== true; });
        }
        bouton.addEventListener("click", async () => {
            bouton.disabled = true;
            afficherMessage(message, "info", "Opening " + service + "…");
            const resultat = await connecterAvecService(service.toLowerCase());
            if (!resultat.ok) {
                bouton.disabled = false;
                afficherMessage(message, "erreur", resultat.erreur);
            } else if (dansAppli()) {
                window.location.reload(); // on est déjà revenu dans l'appli, connecté
            }
            // Sinon, le navigateur part vers Google ou Apple, puis revient connecté.
        });
        zone.append(bouton);
    }
    return zone;
}

// --- La fenêtre de connexion ---
// Trois modes : « Log in », « Create account », et « Forgot password ».

function ouvrirConnexion(modeDeDepart = "connexion") {
    const fenetre = creerFenetre("Welcome to YogaVela");

    const onglets = creerElement("div", "onglets");
    const ongletConnexion = creerElement("button", "onglet", "Log in");
    const ongletInscription = creerElement("button", "onglet", "Create account");
    ongletConnexion.type = ongletInscription.type = "button";
    onglets.append(ongletConnexion, ongletInscription);

    const message = creerElement("p", "message-connexion");
    message.setAttribute("role", "status"); // lu à voix haute par les lecteurs d'écran

    const formulaire = creerElement("form", "formulaire-connexion");
    const [etiquetteNom, champNom] = creerChamp("champ-nom", "Your name", "text", "name");
    champNom.maxLength = 30;
    champNom.placeholder = "Your first name";
    const [etiquetteEmail, champEmail] = creerChamp("champ-email", "Email", "email", "email");
    champEmail.placeholder = "you@example.com";
    const [etiquetteMdp, champMdp, zoneMdp] = creerChampMotDePasse("champ-mdp", "Password", "current-password");
    const aideMdp = creerElement("p", "compteur aide-champ", "At least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters.");

    const lienOubli = creerElement("button", "lien-bouton lien-oubli", "Forgot password?");
    lienOubli.type = "button";
    const valider = creerElement("button", "bouton-principal bouton-large");
    valider.type = "submit";
    const retour = creerElement("button", "lien-bouton lien-oubli", "← Back to log in");
    retour.type = "button";

    formulaire.append(etiquetteNom, champNom, etiquetteEmail, champEmail, etiquetteMdp, zoneMdp, aideMdp,
        lienOubli, valider, retour);

    const separateur = creerElement("p", "separateur", "or");
    const boutonsExternes = creerBoutonsExternes(message);
    // La mention sous le formulaire, avec les liens vers les conditions et la confidentialité.
    const mention = creerElement("p", "compteur avertissement-demo");
    const lienConditions = creerElement("a", "", "Terms");
    lienConditions.href = "terms.html";
    const lienConfidentialite = creerElement("a", "", "Privacy Policy");
    lienConfidentialite.href = "privacy.html";
    mention.append("By creating an account, you agree to the ", lienConditions, " and the ", lienConfidentialite,
        ". Your camera video never leaves your device.");

    let mode = modeDeDepart;
    function afficherMode(nouveauMode) {
        mode = nouveauMode;
        const inscription = mode === "inscription";
        const oubli = mode === "oubli";
        ongletConnexion.classList.toggle("actif", mode === "connexion");
        ongletInscription.classList.toggle("actif", inscription);
        onglets.hidden = separateur.hidden = boutonsExternes.hidden = oubli;
        etiquetteNom.hidden = champNom.hidden = !inscription;
        champNom.required = inscription;
        etiquetteMdp.hidden = zoneMdp.hidden = oubli;
        champMdp.required = !oubli;
        aideMdp.hidden = !inscription;
        lienOubli.hidden = mode !== "connexion";
        retour.hidden = !oubli;
        champMdp.autocomplete = inscription ? "new-password" : "current-password";
        valider.textContent = inscription ? "Create my account" : oubli ? "Send me a reset link" : "Log in";
        message.textContent = "";
        message.className = "message-connexion";
    }
    ongletConnexion.addEventListener("click", () => afficherMode("connexion"));
    ongletInscription.addEventListener("click", () => afficherMode("inscription"));
    lienOubli.addEventListener("click", () => afficherMode("oubli"));
    retour.addEventListener("click", () => afficherMode("connexion"));

    formulaire.addEventListener("submit", async (evenement) => {
        evenement.preventDefault(); // empêche le navigateur de recharger la page tout seul
        valider.disabled = true;
        afficherMessage(message, "info", "One moment…");
        let resultat;
        if (mode === "inscription") {
            resultat = await creerCompte(champNom.value, champEmail.value, champMdp.value);
        } else if (mode === "oubli") {
            resultat = await envoyerLienMotDePasse(champEmail.value);
        } else {
            resultat = await connecterAvecEmail(champEmail.value, champMdp.value);
        }
        valider.disabled = false;
        if (!resultat.ok) {
            afficherMessage(message, "erreur", resultat.erreur);
            return;
        }
        if (mode === "oubli") {
            afficherMessage(message, "info", "If an account uses this email, we sent it a link to choose a new password.");
        } else if (resultat.confirmation) {
            // Supabase attend la confirmation par email : on repasse sur « Log in ».
            afficherMode("connexion");
            afficherMessage(message, "info", "Almost done! We sent a confirmation link to " + champEmail.value.trim() +
                ". Click it, then log in here.");
        } else {
            fenetre.close();
            window.location.reload(); // la page se recharge avec ton compte
        }
    });

    fenetre.append(onglets, boutonsExternes, separateur, message, formulaire, mention);
    afficherMode(mode);
    document.body.append(fenetre);
    fenetre.showModal();
}

// --- Choisir un nouveau mot de passe (au retour du lien reçu par email) ---

function ouvrirNouveauMotDePasse() {
    const fenetre = creerFenetre("Choose a new password");
    const message = creerElement("p", "message-connexion");
    message.setAttribute("role", "status");
    const formulaire = creerElement("form", "formulaire-connexion");
    const [etiquette, champ, zone] = creerChampMotDePasse("champ-nouveau-mdp", "New password", "new-password");
    const aide = creerElement("p", "compteur aide-champ", "At least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters.");
    const valider = creerElement("button", "bouton-principal bouton-large", "Save my new password");
    valider.type = "submit";
    formulaire.append(etiquette, zone, aide, valider);
    formulaire.addEventListener("submit", async (evenement) => {
        evenement.preventDefault();
        valider.disabled = true;
        const resultat = await changerMotDePasse(champ.value);
        valider.disabled = false;
        if (resultat.ok) {
            afficherMessage(message, "info", "Done! Your password has been changed.");
            setTimeout(() => fenetre.close(), 1500);
        } else {
            afficherMessage(message, "erreur", resultat.erreur);
        }
    });
    fenetre.append(message, formulaire);
    document.body.append(fenetre);
    fenetre.showModal();
}

window.addEventListener("yogavela:nouveau-mot-de-passe", ouvrirNouveauMotDePasse);

// --- « Delete my account » : la fenêtre de confirmation ---
// Une confirmation forte : on propose d'abord d'exporter ses données, puis il
// faut taper DELETE. C'est définitif : les flows et les séances sont effacés.

function ouvrirSuppressionCompte() {
    const fenetre = creerFenetre("Delete my account", "fenetre-suppression");
    const explication = creerElement("p", "",
        "This permanently deletes your YogaVela account, your flows and your session history. It can't be undone.");
    const message = creerElement("p", "message-connexion");
    message.setAttribute("role", "status");

    const exporter = creerElement("button", "bouton-secondaire bouton-large", "1. Export my data first (recommended)");
    exporter.type = "button";
    exporter.addEventListener("click", async () => {
        try {
            await telechargerJson("yogavela-my-data.json", await exporterMesDonnees());
            afficherMessage(message, "info", dansAppli() ? "Your data file is ready." : "Your data file has been downloaded.");
        } catch (erreur) {
            afficherMessage(message, "erreur", traduireErreur(erreur));
        }
    });

    const formulaire = creerElement("form", "formulaire-connexion");
    const [etiquette, champ] = creerChamp("champ-confirmation", "2. Type DELETE to confirm", "text", "off");
    champ.autocapitalize = "characters";
    champ.spellcheck = false;
    const supprimer = creerElement("button", "bouton-danger bouton-large", "Delete my account forever");
    supprimer.type = "submit";
    supprimer.disabled = true;
    champ.addEventListener("input", () => {
        supprimer.disabled = champ.value.trim() !== "DELETE";
    });
    formulaire.append(etiquette, champ, supprimer);
    formulaire.addEventListener("submit", async (evenement) => {
        evenement.preventDefault();
        if (champ.value.trim() !== "DELETE") return;
        supprimer.disabled = exporter.disabled = true;
        afficherMessage(message, "info", "Deleting your account…");
        const resultat = await supprimerMonCompte();
        if (resultat.ok) {
            afficherMessage(message, "info", "Your account has been deleted. Take care!");
            setTimeout(() => { window.location.href = "index.html"; }, 1800);
        } else {
            supprimer.disabled = exporter.disabled = false;
            afficherMessage(message, "erreur", resultat.erreur);
        }
    });

    fenetre.append(explication, exporter, message, formulaire);
    document.body.append(fenetre);
    fenetre.showModal();
}

// --- Importer les données de ce navigateur dans le compte ---
// À la première connexion, s'il reste des flows ou des séances d'avant
// (invité, ou anciens comptes de démonstration), on propose de les garder.

async function proposerImport() {
    const profil = await utilisateurConnecte();
    if (!profil) return;
    effacerAnciensMotsDePasse();
    const { flows, seances } = donneesLocalesAImporter();
    if ((flows.length === 0 && seances.length === 0) || lireStockage(cleImportRefuse(profil), false)) return;

    const fenetre = creerFenetre("Keep your progress?");
    const texte = creerElement("p", "", "We found " + flows.length + (flows.length === 1 ? " flow" : " flows") +
        " and " + seances.length + (seances.length === 1 ? " session" : " sessions") +
        " saved on this device, from before you had an account. Add them to your account?");
    const message = creerElement("p", "message-connexion");
    message.setAttribute("role", "status");
    const commandes = creerElement("div", "commandes");
    const plusTard = creerElement("button", "bouton-secondaire", "Not now");
    plusTard.type = "button";
    plusTard.addEventListener("click", () => {
        ecrireStockage(cleImportRefuse(profil), true);
        fenetre.close();
    });
    const importer = creerElement("button", "bouton-principal", "Import");
    importer.type = "button";
    importer.addEventListener("click", async () => {
        importer.disabled = plusTard.disabled = true;
        afficherMessage(message, "info", "Importing…");
        const resultat = await importerDonneesLocales();
        if (resultat.ok) {
            afficherMessage(message, "info", "Done! Your flows and sessions are now in your account.");
            setTimeout(() => window.location.reload(), 1200);
        } else {
            importer.disabled = plusTard.disabled = false;
            afficherMessage(message, "erreur", resultat.erreur);
        }
    });
    commandes.append(plusTard, importer);
    fenetre.append(texte, message, commandes);
    document.body.append(fenetre);
    fenetre.showModal();
}

construireEntete();
proposerImport();

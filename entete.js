// La bannière en haut de chaque page : le nom Yogia à gauche, le menu,
// et la connexion à droite. Elle est fabriquée ici une seule fois,
// au lieu d'être recopiée dans chaque fichier HTML.

const LIENS_MENU = [
    { href: "index.html", texte: "Poses" },
    { href: "flow.html", texte: "Flows" },
    { href: "seance.html", texte: "Practice" },
    { href: "camera.html", texte: "Alignment" },
    { href: "dashboard.html", texte: "Dashboard" },
];

function creerElement(type, classe, texte) {
    const element = document.createElement(type);
    if (classe) element.className = classe;
    if (texte) element.textContent = texte;
    return element;
}

function construireEntete() {
    const entete = creerElement("header", "banniere");

    // À gauche : le logo et le nom
    const marque = creerElement("a", "marque");
    marque.href = "index.html";
    const logo = creerElement("span", "logo", "◎");
    logo.setAttribute("aria-hidden", "true");
    marque.append(logo, document.createTextNode("Yogia"));

    // Au milieu : le menu. On repère la page actuelle grâce à l'adresse.
    let pageActuelle = window.location.pathname.split("/").pop() || "index.html";
    // Quand on choisit une posture pour la page Alignment (ou pour un flow),
    // le menu reste sur « Alignment » (ou « Flows »).
    const pour = new URLSearchParams(window.location.search).get("pour");
    if (pour === "alignement") pageActuelle = "camera.html";
    if (pour === "flow") pageActuelle = "flow.html";
    const menu = creerElement("nav", "menu");
    for (const lien of LIENS_MENU) {
        const a = creerElement("a", lien.href === pageActuelle ? "actif" : "", lien.texte);
        a.href = lien.href;
        menu.append(a);
    }

    // À droite : la connexion
    const zoneCompte = creerElement("div", "zone-compte");
    const profil = profilActuel();
    if (profil) {
        const boutonProfil = creerElement("button", "bouton-profil");
        boutonProfil.append(creerElement("span", "pastille", profil.nom.charAt(0).toUpperCase()),
            creerElement("span", "nom-profil", profil.nom));
        const menuProfil = creerElement("div", "menu-profil");
        menuProfil.hidden = true;
        const email = creerElement("p", "email-profil", profil.email || "No email yet");
        const lienDashboard = creerElement("a", "", "My dashboard");
        lienDashboard.href = "dashboard.html";
        const boutonDeconnexion = creerElement("button", "", "Log out");
        boutonDeconnexion.addEventListener("click", () => {
            seDeconnecter();
            window.location.reload();
        });
        menuProfil.append(email, lienDashboard, boutonDeconnexion);
        boutonProfil.addEventListener("click", () => {
            menuProfil.hidden = !menuProfil.hidden;
        });
        zoneCompte.append(boutonProfil, menuProfil);
    } else {
        const boutonConnexion = creerElement("button", "bouton-secondaire", "Log in");
        boutonConnexion.addEventListener("click", () => ouvrirConnexion("connexion"));
        const boutonInscription = creerElement("button", "bouton-principal bouton-inscription", "Sign up");
        boutonInscription.addEventListener("click", () => ouvrirConnexion("inscription"));
        zoneCompte.append(boutonConnexion, boutonInscription);
    }

    entete.append(marque, menu, zoneCompte);
    document.body.prepend(entete);
}

// --- La fenêtre de connexion ---
// Deux onglets : « Log in » (j'ai déjà un compte) et « Create account ».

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

// Les boutons Google et Apple : ils ne simulent rien. Une vraie connexion
// avec Google demande un service en ligne (voir les explications dans profils.js).
function creerBoutonsExternes(message) {
    const zone = creerElement("div", "connexions-externes");
    for (const service of ["Google", "Apple"]) {
        const bouton = creerElement("button", "bouton-externe");
        bouton.type = "button";
        bouton.append(creerElement("span", "icone-externe " + service.toLowerCase(), service === "Google" ? "G" : ""),
            document.createTextNode("Continue with " + service));
        bouton.addEventListener("click", () => {
            message.className = "message-connexion info";
            message.textContent = "Coming soon: signing in with " + service +
                " needs Yogia to be online with a real account service. Use your email for now.";
        });
        zone.append(bouton);
    }
    return zone;
}

function ouvrirConnexion(ongletDeDepart = "connexion", nomPrerempli = "") {
    const fenetre = creerElement("dialog", "fenetre fenetre-connexion");
    const titre = creerElement("h2", "", "Welcome to Yogia");

    const onglets = creerElement("div", "onglets");
    const ongletConnexion = creerElement("button", "onglet", "Log in");
    const ongletInscription = creerElement("button", "onglet", "Create account");
    ongletConnexion.type = ongletInscription.type = "button";
    onglets.append(ongletConnexion, ongletInscription);

    const message = creerElement("p", "message-connexion");
    message.setAttribute("role", "status"); // lu à voix haute par les lecteurs d'écran

    // Le formulaire : le champ « nom » ne sert qu'à la création de compte.
    const formulaire = creerElement("form", "formulaire-connexion");
    const [etiquetteNom, champNom] = creerChamp("champ-nom", "Your name", "text", "name");
    champNom.maxLength = 30;
    champNom.placeholder = "Kevin";
    champNom.value = nomPrerempli;
    const [etiquetteEmail, champEmail] = creerChamp("champ-email", "Email", "email", "email");
    champEmail.placeholder = "you@example.com";
    const [etiquetteMdp, champMdp] = creerChamp("champ-mdp", "Password", "password", "current-password");
    const aideMdp = creerElement("p", "compteur aide-champ",
        "At least " + LONGUEUR_MINIMUM_MOT_DE_PASSE + " characters.");

    // Un petit bouton pour afficher ou cacher le mot de passe.
    const zoneMdp = creerElement("div", "zone-mot-de-passe");
    const boutonVoir = creerElement("button", "lien-bouton", "Show");
    boutonVoir.type = "button";
    boutonVoir.addEventListener("click", () => {
        const cache = champMdp.type === "password";
        champMdp.type = cache ? "text" : "password";
        boutonVoir.textContent = cache ? "Hide" : "Show";
    });
    zoneMdp.append(champMdp, boutonVoir);

    const valider = creerElement("button", "bouton-principal bouton-large");
    valider.type = "submit";
    formulaire.append(etiquetteNom, champNom, etiquetteEmail, champEmail, etiquetteMdp, zoneMdp, aideMdp, valider);

    const separateur = creerElement("p", "separateur", "or");
    const avertissement = creerElement("p", "compteur avertissement-demo",
        "Demo login: your account and data are saved only in this browser, on this device. " +
        "Don't reuse a real password.");

    let mode = ongletDeDepart;
    function afficherMode(nouveauMode) {
        mode = nouveauMode;
        const inscription = mode === "inscription";
        ongletConnexion.classList.toggle("actif", !inscription);
        ongletInscription.classList.toggle("actif", inscription);
        etiquetteNom.hidden = champNom.hidden = aideMdp.hidden = !inscription;
        champNom.required = inscription;
        champMdp.autocomplete = inscription ? "new-password" : "current-password";
        valider.textContent = inscription ? "Create my account" : "Log in";
        message.textContent = "";
    }
    ongletConnexion.addEventListener("click", () => afficherMode("connexion"));
    ongletInscription.addEventListener("click", () => afficherMode("inscription"));

    formulaire.addEventListener("submit", async (evenement) => {
        evenement.preventDefault(); // empêche le navigateur de recharger la page tout seul
        valider.disabled = true;
        const resultat = mode === "inscription"
            ? await creerCompte(champNom.value, champEmail.value, champMdp.value)
            : await connecterAvecEmail(champEmail.value, champMdp.value);
        valider.disabled = false;
        if (resultat.ok) {
            window.location.reload();
        } else {
            message.className = "message-connexion erreur";
            message.textContent = resultat.erreur;
        }
    });

    const fermer = creerElement("button", "bouton-fermer", "✕");
    fermer.type = "button";
    fermer.setAttribute("aria-label", "Close");
    fermer.addEventListener("click", () => fenetre.close());

    fenetre.append(fermer, titre, onglets, creerBoutonsExternes(message), separateur, message, formulaire);

    // Les profils de la version 3 (un nom, sans mot de passe) : on propose
    // de leur ajouter un email et un mot de passe, sans perdre leurs données.
    const anciens = profilsSansMotDePasse();
    if (anciens.length > 0) {
        const zone = creerElement("div", "profils-existants");
        zone.append(creerElement("p", "compteur", "Profiles from before: add an email and a password to keep their data."));
        for (const profil of anciens) {
            const bouton = creerElement("button", "puce", profil.nom);
            bouton.type = "button";
            bouton.addEventListener("click", () => {
                afficherMode("inscription");
                champNom.value = profil.nom;
                champEmail.focus();
            });
            zone.append(bouton);
        }
        fenetre.append(zone);
    }

    fenetre.append(avertissement);
    afficherMode(mode);
    fenetre.addEventListener("close", () => fenetre.remove());
    document.body.append(fenetre);
    fenetre.showModal();
}

construireEntete();

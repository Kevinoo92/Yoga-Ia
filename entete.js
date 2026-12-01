// La bannière en haut de chaque page : le nom Yogia à gauche, le menu,
// et la connexion à droite. Elle est fabriquée ici une seule fois,
// au lieu d'être recopiée dans chaque fichier HTML.

const LIENS_MENU = [
    { href: "index.html", texte: "Poses" },
    { href: "flow.html", texte: "Flows" },
    { href: "seance.html", texte: "Practice" },
    { href: "camera.html", texte: "Camera" },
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
    const pageActuelle = window.location.pathname.split("/").pop() || "index.html";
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
        const lienDashboard = creerElement("a", "", "My dashboard");
        lienDashboard.href = "dashboard.html";
        const boutonDeconnexion = creerElement("button", "", "Log out");
        boutonDeconnexion.addEventListener("click", () => {
            seDeconnecter();
            window.location.reload();
        });
        menuProfil.append(lienDashboard, boutonDeconnexion);
        boutonProfil.addEventListener("click", () => {
            menuProfil.hidden = !menuProfil.hidden;
        });
        zoneCompte.append(boutonProfil, menuProfil);
    } else {
        const boutonConnexion = creerElement("button", "bouton-secondaire", "Log in");
        boutonConnexion.addEventListener("click", ouvrirConnexion);
        zoneCompte.append(boutonConnexion);
    }

    entete.append(marque, menu, zoneCompte);
    document.body.prepend(entete);
}

// --- La fenêtre de connexion ---

function ouvrirConnexion() {
    const fenetre = creerElement("dialog", "fenetre fenetre-connexion");
    const titre = creerElement("h2", "", "Log in to Yogia");
    const explication = creerElement("p", "compteur",
        "Enter your name to get your own flows and statistics. For now, your data stays on this device.");

    const formulaire = creerElement("form", "");
    const etiquette = creerElement("label", "", "Your name");
    etiquette.htmlFor = "champ-nom";
    const champ = creerElement("input", "recherche");
    champ.id = "champ-nom";
    champ.required = true;
    champ.maxLength = 30;
    champ.autocomplete = "name";
    champ.placeholder = "Kevin";

    // Les profils déjà créés sur cet appareil, pour se reconnecter d'un clic.
    const existants = creerElement("div", "profils-existants");
    for (const profil of lireProfils()) {
        const bouton = creerElement("button", "puce", profil.nom);
        bouton.type = "button";
        bouton.addEventListener("click", () => {
            seConnecter(profil.nom);
            window.location.reload();
        });
        existants.append(bouton);
    }

    const commandes = creerElement("div", "commandes");
    const annuler = creerElement("button", "bouton-secondaire", "Cancel");
    annuler.type = "button";
    annuler.addEventListener("click", () => fenetre.close());
    const valider = creerElement("button", "bouton-principal", "Log in");
    commandes.append(annuler, valider);

    formulaire.append(etiquette, champ, commandes);
    formulaire.addEventListener("submit", (evenement) => {
        evenement.preventDefault(); // empêche le navigateur de recharger la page tout seul
        seConnecter(champ.value);
        window.location.reload();
    });

    fenetre.append(titre, explication);
    if (existants.children.length > 0) {
        fenetre.append(creerElement("p", "titre-groupe", "Already here?"), existants);
    }
    fenetre.append(formulaire);
    fenetre.addEventListener("close", () => fenetre.remove());
    document.body.append(fenetre);
    fenetre.showModal();
}

construireEntete();

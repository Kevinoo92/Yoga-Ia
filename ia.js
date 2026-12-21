// L'IA côté appli : l'onglet « ✨ Ask AI » de la fenêtre de création d'un flow.
//
// La personne écrit ce qu'elle veut (« 20 min to relax my lower back »), choisit
// un niveau et une durée, et la fonction « creer-flow-ia » (sur Supabase) demande
// le flow à Claude. La clé de l'IA reste sur le serveur : l'appli n'envoie que la
// demande. Le flow reçu remplit le brouillon : on peut encore le modifier, puis
// l'enregistrer comme n'importe quel flow.

// --- L'échange avec Supabase (testé avec le faux client) ---

const ATTENTE_MAX_IA = 90 * 1000; // 90 secondes au plus (Supabase coupe à 150 s)

async function demanderFlowIA(entree) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in to create flows with AI." };
    const demande = validerDemandeIA(entree);
    if (!demande.ok) return demande;
    if (!navigator.onLine) return { ok: false, erreur: "You're offline: the AI needs an internet connection." };

    // Si l'IA ne répond pas à temps, on arrête d'attendre (au lieu de rester bloqué).
    let minuterie;
    const tropLong = new Promise((resoudre) => {
        minuterie = setTimeout(() => resoudre({ tropLong: true }), ATTENTE_MAX_IA);
    });
    const appel = clientSupabase.functions.invoke("creer-flow-ia", {
        body: { demande: demande.demande, niveau: demande.niveau, minutes: demande.minutes },
    });
    const resultat = await Promise.race([appel, tropLong]);
    clearTimeout(minuterie);
    if (resultat.tropLong) {
        return { ok: false, erreur: "The AI is taking too long to answer. Please try again in a moment." };
    }
    const { data, error } = resultat;
    if (!error) {
        // On revérifie aussi côté appli : on n'utilise jamais une réponse sans contrôle.
        const verifie = validerFlowIA(data && data.flow, POSTURES.filter((p) => !jamaisProposee(p)), demande.niveau);
        if (!verifie.ok) return verifie;
        if (typeof noterSoldeRecu === "function") noterSoldeRecu(data && data.solde);
        return { ok: true, flow: verifie.flow, conseils: (data.conseils || []).slice(0, LIMITES_IA.CONSEILS_MAX), restants: data.restants };
    }
    let message = traduireErreur(error);
    let manqueCredits = false;
    try {
        const corps = await error.context.json();
        if (corps && corps.erreur) message = corps.erreur;
        // Version 22 : pas assez de crédits (réponse 402 de la fonction).
        if (corps && corps.credits) manqueCredits = true;
    } catch (erreurLecture) {
        // pas de corps lisible : on garde le message général
    }
    if (error.context && error.context.status === 404) {
        message = "The AI isn't set up yet on the server (the 'creer-flow-ia' function is missing).";
    }
    return { ok: false, erreur: message, credits: manqueCredits };
}

// --- L'onglet « ✨ Ask AI » ---
// « remplirBrouillon(flow) » est fourni par flow.js : il met le flow dans la fenêtre.

const IDEES_IA = [
    "Gentle 15 min to relax my lower back",
    "Energizing morning flow",
    "Hips and hamstrings after running",
    "Calm evening flow to sleep better",
];

function construirePanneauIA(panneau, remplirBrouillon) {
    panneau.replaceChildren();

    const intro = document.createElement("p");
    intro.className = "compteur";
    intro.textContent = "Describe the flow you'd like. The AI builds it from YogaVela's poses, with tips. You can still edit it before saving.";

    const etiquette = document.createElement("label");
    etiquette.htmlFor = "demande-ia";
    etiquette.textContent = "Your wish";
    const zone = document.createElement("textarea");
    zone.id = "demande-ia";
    zone.className = "recherche demande-ia";
    zone.rows = 3;
    zone.maxLength = LIMITES_IA.LONGUEUR_DEMANDE;
    zone.placeholder = IDEES_IA[0];

    // Quelques idées en un clic.
    const idees = document.createElement("div");
    idees.className = "idees-ia";
    for (const idee of IDEES_IA) {
        const bouton = document.createElement("button");
        bouton.type = "button";
        bouton.className = "pastille-idee";
        bouton.textContent = idee;
        bouton.addEventListener("click", () => { zone.value = idee; zone.focus(); });
        idees.append(bouton);
    }

    const ligne = document.createElement("div");
    ligne.className = "ligne-reglages";
    const niveau = choixIA("Level", "niveau-ia", NIVEAUX_IA.map((n) => [n, n]), "Beginner");
    const duree = choixIA("Duration", "duree-ia", LIMITES_IA.MINUTES.map((m) => [String(m), m + " min"]), "15");
    ligne.append(niveau.zone, duree.zone);

    const prudence = document.createElement("p");
    prudence.className = "compteur";
    prudence.textContent = "Please don't share medical details. The AI isn't a doctor: if something hurts, stop and ask a health professional.";

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal";
    bouton.textContent = "✨ Create my flow";

    const message = document.createElement("p");
    message.className = "message-connexion";
    message.setAttribute("aria-live", "polite");

    const boiteConseils = document.createElement("section");
    boiteConseils.className = "boite-conseils conseils-ia";
    boiteConseils.hidden = true;
    const titreConseils = document.createElement("h3");
    titreConseils.textContent = "✨ Tips from the AI";
    const listeConseils = document.createElement("ul");
    boiteConseils.append(titreConseils, listeConseils);

    panneau.append(intro, etiquette, zone, idees, ligne, prudence, bouton, message, boiteConseils);

    bouton.addEventListener("click", async () => {
        // Version 22 : un flow par IA coûte des crédits (Premium : illimité).
        if (typeof lireEtatCredits === "function") {
            const etat = await lireEtatCredits();
            if (etat && !peutPayer(etat, "flow-ia")) {
                message.textContent = ""; // l'ancien message ne parle plus de cette demande
                ouvrirOffres({ action: "flow-ia", message: messageManqueCredits("flow-ia", etat) });
                return;
            }
        }
        bouton.disabled = true;
        message.className = "message-connexion info";
        // Un compteur de secondes : on voit que l'IA travaille, l'appli n'est pas bloquée.
        const debut = Date.now();
        const afficherAttente = () => {
            const secondes = Math.round((Date.now() - debut) / 1000);
            message.textContent = "The AI is designing your flow… " + secondes + " s";
        };
        afficherAttente();
        const compteur = setInterval(afficherAttente, 1000);
        let resultat;
        try {
            resultat = await demanderFlowIA({ demande: zone.value, niveau: niveau.select.value, minutes: duree.select.value });
        } catch (erreur) {
            resultat = { ok: false, erreur: traduireErreur(erreur) };
        }
        clearInterval(compteur);
        bouton.disabled = false;
        if (!resultat.ok) {
            message.className = "message-connexion erreur";
            message.textContent = resultat.erreur;
            if (resultat.credits && typeof ouvrirOffres === "function") ouvrirOffres({ action: "flow-ia", message: resultat.erreur });
            return;
        }
        remplirBrouillon(resultat.flow, niveau.select.value);
        message.className = "message-connexion info";
        message.textContent = "Your flow is ready below: check it, edit it if you like, then save it." +
            (typeof resultat.restants === "number" ? " (" + resultat.restants + " AI flows left today)" : "");
        listeConseils.replaceChildren(...resultat.conseils.map((texte) => {
            const element = document.createElement("li");
            element.textContent = texte;
            return element;
        }));
        boiteConseils.hidden = resultat.conseils.length === 0;
    });
}

function choixIA(texte, id, valeurs, valeurActuelle) {
    const zone = document.createElement("label");
    zone.className = "reglage-rappel";
    zone.htmlFor = id;
    zone.append(document.createTextNode(texte));
    const select = document.createElement("select");
    select.id = id;
    for (const [valeur, libelle] of valeurs) {
        const option = new Option(libelle, valeur);
        option.selected = valeur === valeurActuelle;
        select.append(option);
    }
    zone.append(select);
    return { zone, select };
}

// Pour un invité : l'onglet explique comment accéder à l'IA.
// Version 23 (revue mobile) : des exemples de demandes, pour donner envie, et un bouton.
function construirePanneauIAInvite(panneau) {
    const texte = document.createElement("p");
    texte.textContent = "Describe the session you'd like, and get a flow made for you, with tips. For example:";
    const exemples = document.createElement("ul");
    exemples.className = "exemples-ia";
    for (const exemple of [
        "“15 minutes to loosen my back after work”",
        "“A gentle morning flow for stiff hips”",
        "“Something calm before sleep, no standing poses”",
    ]) {
        const element = document.createElement("li");
        element.textContent = exemple;
        exemples.append(element);
    }
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-principal";
    bouton.textContent = "Create a free account";
    bouton.addEventListener("click", () => ouvrirConnexion("inscription"));
    const note = document.createElement("p");
    note.className = "compteur";
    // Version 39 : un vrai bouton (« en haut à droite » est caché derrière cette fenêtre).
    const connexion = document.createElement("button");
    connexion.type = "button";
    connexion.className = "lien-bouton";
    connexion.textContent = "Log in";
    connexion.addEventListener("click", () => ouvrirConnexion("connexion"));
    note.append("Already have one? ", connexion);
    panneau.replaceChildren(texte, exemples, bouton, note);
}

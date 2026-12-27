// « 🎲 Surprise me » côté page (version 41) : la petite fenêtre qui demande le temps,
// la zone et le style, puis ouvre la séance dans Practice. Les règles sont dans surprise-regles.js.
// Utilisé par Today (accueil.js) et Flows (flow.js) : un bouton avec data-surprise suffit.

const CLE_SURPRISE = "iaYoga.surprise";

// Les choix de départ : le dernier choix, sinon le profil de pratique, sinon 20 min, tout le corps.
function choixSurpriseParDefaut() {
    const quiz = typeof lireQuiz === "function" ? lireQuiz() : null;
    const reponses = typeof validerReponsesQuiz === "function" ? validerReponsesQuiz(quiz) : null;
    const repondu = Boolean(quiz && quiz.experience);
    const niveau = repondu ? niveauSelonProfil(reponses.experience, reponses.frequence) : "Beginner";
    const temps = repondu ? reponses.temps : 20;
    const style = repondu && reponses.style !== "les-deux" ? reponses.style : (niveau === "Beginner" ? "hatha" : "vinyasa");
    const parDefaut = { minutes: temps <= 15 ? 10 : temps <= 30 ? 20 : 60, zone: "any", style, niveau };
    const dernier = lireStockage(cleUtilisateur(CLE_SURPRISE), null);
    if (!dernier || typeof dernier !== "object") return parDefaut;
    return {
        minutes: OPTIONS_SURPRISE.minutes.includes(dernier.minutes) ? dernier.minutes : parDefaut.minutes,
        zone: OPTIONS_SURPRISE.zones.includes(dernier.zone) ? dernier.zone : parDefaut.zone,
        style: OPTIONS_SURPRISE.styles.includes(dernier.style) ? dernier.style : parDefaut.style,
        niveau, // toujours celui du profil (jamais au-dessus)
    };
}

// Les zones à ménager du profil (elles restent sur l'appareil).
function zonesAMenagerSurprise() {
    const quiz = typeof lireQuiz === "function" ? lireQuiz() : null;
    return typeof validerReponsesQuiz === "function" ? validerReponsesQuiz(quiz).zones : [];
}

// L'adresse de Practice pour ces choix, avec une nouvelle graine.
function adresseSurprise(choix, hasard = Math.random) {
    return "seance.html?flow=" + encodeURIComponent(idSurprise({ ...choix, graine: nouvelleGraine(hasard) }));
}

// Un groupe de pastilles à choix unique (boutons radio, au clavier aussi).
function creerGroupeSurprise(titre, nom, valeurs, choisie, texte) {
    const groupe = creerElement("fieldset", "groupe-surprise");
    groupe.append(creerElement("legend", "", titre));
    const pastilles = creerElement("div", "pastilles-surprise");
    for (const valeur of valeurs) {
        const etiquette = creerElement("label", "puce pastille-surprise");
        const radio = document.createElement("input");
        radio.type = "radio";
        radio.name = nom;
        radio.value = String(valeur);
        radio.checked = valeur === choisie;
        etiquette.classList.toggle("active", radio.checked);
        radio.addEventListener("change", () => {
            for (const autre of pastilles.querySelectorAll("label")) autre.classList.toggle("active", autre.contains(radio));
        });
        etiquette.append(radio, document.createTextNode(texte(valeur)));
        pastilles.append(etiquette);
    }
    groupe.append(pastilles);
    return groupe;
}

function ouvrirSurprise() {
    const choix = choixSurpriseParDefaut();
    const fenetre = creerFenetre("🎲 Surprise me", "fenetre-surprise");
    // Trois phrases séparées : chacune se traduit seule (traduction.js).
    const intro = creerElement("p", "compteur");
    intro.append(
        creerElement("span", "", "A brand-new session made for you in one tap: warm-up, salutations, standing and floor poses, then Savasana."), " ",
        creerElement("span", "", "In Yin: a few long, quiet holds on the floor."), " ",
        creerElement("span", "", "Level: " + choix.niveau.toLowerCase() + "."));
    const formulaire = document.createElement("form");
    formulaire.method = "dialog";
    formulaire.append(
        creerGroupeSurprise("How long?", "minutes", OPTIONS_SURPRISE.minutes, choix.minutes, (m) => m + " min"),
        creerGroupeSurprise("Focus", "zone", OPTIONS_SURPRISE.zones, choix.zone, (z) => NOMS_ZONES_SURPRISE[z]),
        creerGroupeSurprise("Style", "style", OPTIONS_SURPRISE.styles, choix.style,
            (s) => STYLES_FLOW[s].icone + " " + STYLES_FLOW[s].nom),
    );
    // V42 : le Yin (tenues passives) ne travaille pas la sangle abdominale : « Core » se grise.
    const suivreYin = () => {
        const yin = formulaire.querySelector('input[name="style"][value="yin"]')?.checked;
        const core = formulaire.querySelector('input[name="zone"][value="core"]');
        if (!core) return;
        core.disabled = Boolean(yin);
        core.closest("label").classList.toggle("desactivee", Boolean(yin));
        if (yin && core.checked) {
            const tout = formulaire.querySelector('input[name="zone"][value="any"]');
            tout.checked = true;
            tout.dispatchEvent(new Event("change", { bubbles: true }));
        }
    };
    formulaire.addEventListener("change", suivreYin);
    suivreYin();
    const bouton = creerElement("button", "bouton-principal", "🎲 Create my session");
    bouton.type = "submit";
    const boutons = creerElement("div", "boutons-fenetre");
    boutons.append(bouton);
    formulaire.append(boutons);
    formulaire.addEventListener("submit", (evenement) => {
        evenement.preventDefault();
        const donnees = new FormData(formulaire);
        const nouveau = {
            minutes: Number(donnees.get("minutes")),
            zone: String(donnees.get("zone")),
            style: String(donnees.get("style")),
            niveau: choix.niveau,
        };
        ecrireStockage(cleUtilisateur(CLE_SURPRISE), { minutes: nouveau.minutes, zone: nouveau.zone, style: nouveau.style });
        window.location.href = adresseSurprise(nouveau);
    });
    fenetre.append(intro, formulaire);
    document.body.append(fenetre);
    fenetre.showModal();
    bouton.focus();
}

// Tous les boutons « data-surprise » de la page ouvrent la fenêtre.
for (const bouton of document.querySelectorAll("[data-surprise]")) {
    bouton.addEventListener("click", ouvrirSurprise);
}

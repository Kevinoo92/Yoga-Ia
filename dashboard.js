// Le Dashboard : des statistiques calculées à partir de l'historique des séances.
// lireSeances() est « async » : si tu es connecté, tes séances arrivent d'internet.
// Tout le calcul est donc dans une fonction, lancée quand les séances sont là.

async function afficherDashboard() {
    let seances;
    try {
        seances = await lireSeances();
    } catch (erreur) {
        const message = document.getElementById("message-invite");
        message.hidden = false;
        message.textContent = "Your sessions couldn't be loaded. " + traduireErreur(erreur);
        return;
    }
    const profil = profilActuel();

    // La carte « Practice reminders » (voir rappels.js)
    afficherCarteRappels(document.getElementById("carte-rappels"), seances)
        .catch((erreur) => console.warn("Reminders:", erreur));

    // --- Le titre et le message pour les invités ---

    document.getElementById("titre-dashboard").textContent =
        profil ? "Hello " + profil.nom + " 👋" : "Your progress";
    if (!profil) {
        const message = document.getElementById("message-invite");
        message.hidden = false;
        message.textContent = "You are not logged in: these statistics belong to the guest profile. " +
            "Log in (top right) to keep your own.";
    }

    // --- Petites fonctions de calcul ---

    // Le jour d'une date, au format « 2026-12-01 », pour comparer des jours entre eux.
    function jour(date) {
        const d = new Date(date);
        return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" +
            String(d.getDate()).padStart(2, "0");
    }

    // La série en cours : serieActuelle (progres-regles.js, testée).
    const maintenant = new Date();

    // Compte combien de fois chaque valeur apparaît, et renvoie les plus fréquentes.
    function lesPlusFrequents(valeurs, combien) {
        const compte = {};
        for (const valeur of valeurs) {
            compte[valeur] = (compte[valeur] || 0) + 1;
        }
        return Object.entries(compte)
            .sort((a, b) => b[1] - a[1])
            .slice(0, combien);
    }

    // --- Les tuiles ---

    // En minutes, avec une décimale (Math.round arrondit à l'entier : on divise
    // par 6 puis par 10 pour garder un chiffre après la virgule).
    const minutesTotales = Math.round(seances.reduce((total, s) => total + s.secondes, 0) / 6) / 10;
    const posturesDifferentes = new Set(seances.flatMap((s) => s.postures)).size;
    const flowsPreferes = lesPlusFrequents(seances.map((s) => s.titre), 1);

    const TUILES = [
        { valeur: seances.length, libelle: "Sessions" },
        { valeur: minutesTotales, libelle: "Minutes practised" },
        { valeur: serieActuelle(seances, maintenant), libelle: "Day streak 🔥" },
        { valeur: posturesDifferentes, libelle: "Different poses" },
    ];

    document.getElementById("tuiles").replaceChildren(...TUILES.map((tuile) => {
        const carte = document.createElement("article");
        carte.className = "tuile";
        const valeur = document.createElement("strong");
        valeur.textContent = tuile.valeur;
        const libelle = document.createElement("span");
        libelle.textContent = tuile.libelle;
        carte.append(valeur, libelle);
        return carte;
    }));

    // --- Avant la première séance : un accueil au lieu de cartes vides ---

    const sansSeance = seances.length === 0;
    document.body.classList.toggle("progres-vide", sansSeance);
    if (sansSeance) afficherAccueil(document.getElementById("accueil-progres"));

    // --- Le calendrier des 12 dernières semaines ---

    const calendrier = document.getElementById("calendrier");
    const NOMS_MINUTES = (j) => j.futur ? "" : j.minutes > 0 ? j.minutes + " min" : "no practice";
    calendrier.replaceChildren(...calendrierPratique(seances, maintenant, 12).map((semaine) => {
        const colonne = document.createElement("div");
        colonne.className = "semaine-calendrier";
        colonne.append(...semaine.map((j) => {
            const casePratique = document.createElement("span");
            casePratique.className = "case-calendrier niveau-" + j.niveau + (j.futur ? " futur" : "") +
                (j.jour === jourLocal(maintenant) ? " aujourdhui" : "");
            casePratique.title = new Date(j.jour + "T12:00:00").toLocaleDateString("en-US", { weekday: "short", day: "numeric", month: "short" }) +
                (j.futur ? "" : ": " + NOMS_MINUTES(j));
            return casePratique;
        }));
        return colonne;
    }));
    calendrier.setAttribute("role", "img");
    calendrier.setAttribute("aria-label", "Practice calendar: " + new Set(seances.map((s) => jourLocal(s.date))).size + " days with practice");

    // --- L'objectif du mois (réglable, gardé dans ce navigateur) ---

    afficherObjectif(document.getElementById("objectif-mois"), minutesDuMois(seances, maintenant));

    // --- Le ressenti des 30 derniers jours (« How do you feel? » à la fin d'une séance) ---

    const ressentis = resumeHumeurs(lireStockage(cleUtilisateur("iaYoga.humeurs"), []), maintenant);
    const zoneRessentis = document.getElementById("ressentis");
    if (ressentis.length > 0) {
        const titreRessentis = document.createElement("p");
        titreRessentis.className = "compteur";
        titreRessentis.textContent = "After your sessions, you felt:";
        const liste = document.createElement("p");
        liste.className = "liste-ressentis";
        liste.textContent = ressentis.map((r) => r.icone + " " + r.texte + " × " + r.nombre).join("   ");
        zoneRessentis.replaceChildren(titreRessentis, liste);
    }

    // --- Les badges ---

    const gagnes = new Set(badgesGagnes(seances).map((b) => b.id));
    document.getElementById("badges").replaceChildren(...BADGES.map((badge) => {
        const element = document.createElement("li");
        const obtenu = gagnes.has(badge.id);
        element.className = "badge-progres" + (obtenu ? " obtenu" : "");
        const icone = document.createElement("span");
        icone.className = "icone-badge";
        icone.textContent = badge.icone;
        icone.setAttribute("aria-hidden", "true");
        const titre = document.createElement("strong");
        titre.textContent = badge.titre;
        const detail = document.createElement("span");
        detail.className = "compteur";
        detail.textContent = obtenu ? badge.description : badge.aGagner;
        element.setAttribute("aria-label", badge.titre + (obtenu ? ": earned" : ": not earned yet"));
        element.append(icone, titre, detail);
        return element;
    }));

    // --- Le graphique des 7 derniers jours ---

    const graphique = document.getElementById("graphique");
    const septJours = [];
    for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(date.getDate() - i);
        const secondes = seances
            .filter((s) => jour(s.date) === jour(date))
            .reduce((total, s) => total + s.secondes, 0);
        septJours.push({ date, minutes: Math.round(secondes / 6) / 10 }); // une décimale
    }
    const maximum = Math.max(1, ...septJours.map((j) => j.minutes));

    graphique.replaceChildren(...septJours.map((j) => {
        const colonne = document.createElement("div");
        colonne.className = "colonne";
        const valeur = document.createElement("span");
        valeur.className = "valeur-colonne";
        valeur.textContent = j.minutes > 0 ? j.minutes + " min" : "";
        const barre = document.createElement("div");
        barre.className = "barre-colonne";
        barre.style.height = (j.minutes / maximum * 100) + "%";
        barre.title = j.minutes + " min";
        const etiquette = document.createElement("span");
        etiquette.className = "jour-colonne";
        etiquette.textContent = j.date.toLocaleDateString("en-US", { weekday: "short" });
        colonne.append(valeur, barre, etiquette);
        return colonne;
    }));

    // --- Les postures les plus pratiquées ---

    const topPostures = document.getElementById("top-postures");
    // Version 23 (revue) : seulement les postures connues (une posture renommée ou retirée
    // apparaissait sous son identifiant, sans dessin).
    const meilleures = lesPlusFrequents(seances.flatMap((s) => s.postures).filter((id) => trouverPosture(id)), 5);
    if (meilleures.length === 0) {
        topPostures.replaceChildren(texteVide("No poses yet."));
    } else {
        topPostures.replaceChildren(...meilleures.map(([id, fois]) => {
            const posture = trouverPosture(id);
            const element = document.createElement("li");
            const nom = document.createElement("span");
            nom.textContent = posture ? posture.nom : id;
            const nombre = document.createElement("span");
            nombre.className = "compteur";
            nombre.textContent = fois + "×";
            element.append(posture ? dessinerPosture(posture) : "", nom, nombre);
            return element;
        }));
    }

    // --- L'historique ---

    const historique = document.getElementById("historique");
    if (seances.length === 0) {
        const vide = texteVide("No sessions yet. ");
        const lien = document.createElement("a");
        lien.href = "seance.html";
        lien.textContent = "Start your first practice →";
        vide.append(lien);
        historique.replaceChildren(vide);
    } else {
        const dernieres = [...seances].reverse().slice(0, 10);
        historique.replaceChildren(...dernieres.map((s) => {
            const element = document.createElement("li");
            const titre = document.createElement("strong");
            titre.textContent = s.titre;
            const details = document.createElement("span");
            details.className = "compteur";
            details.textContent = new Date(s.date).toLocaleString("en-US", {
                weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit",
            }) + " · " + Math.max(1, Math.round(s.secondes / 60)) + " min";
            element.append(titre, details);
            return element;
        }));
    }

    if (flowsPreferes.length > 0) {
        const favori = document.createElement("p");
        favori.className = "compteur";
        favori.textContent = "Favourite flow: " + flowsPreferes[0][0];
        historique.before(favori);
    }

    // L'accueil, avant la première séance : deux séances conseillées et un grand bouton.
    function afficherAccueil(zone) {
        const titre = document.createElement("h2");
        titre.textContent = "Welcome to your practice 🌿";
        const texte = document.createElement("p");
        texte.textContent = "Your calendar, streaks and badges will appear here after your first session. A good place to start:";
        const choix = document.createElement("div");
        choix.className = "choix-accueil";
        for (const id of ["morning-wake-up", "evening-unwind"]) {
            const flow = FLOWS_DE_BASE.find((f) => f.id === id);
            if (!flow) continue;
            const carte = document.createElement("a");
            carte.className = "carte-accueil";
            carte.href = "seance.html?flow=" + encodeURIComponent(flow.id);
            const nom = document.createElement("strong");
            nom.textContent = flow.titre;
            const details = document.createElement("span");
            details.className = "compteur";
            details.textContent = Math.round(dureePratique(flow) / 60) + " min · " + resumeFlow(flow).niveau;
            carte.append(nom, details);
            choix.append(carte);
        }
        const bouton = document.createElement("a");
        bouton.className = "bouton-principal grand-bouton";
        bouton.href = "seance.html?flow=morning-wake-up";
        bouton.textContent = "▶\uFE0E Start your first practice";
        zone.replaceChildren(titre, texte, choix, bouton);
        zone.hidden = false;
    }

    // L'objectif du mois : une barre qui se remplit, et un choix de 30 à 300 minutes.
    function afficherObjectif(zone, minutes) {
        const cle = cleUtilisateur("iaYoga.objectifMois");
        const objectif = Number(lireStockage(cle, 60)) || 60;
        const texte = document.createElement("p");
        texte.className = "texte-objectif";
        const valeur = document.createElement("strong");
        valeur.textContent = minutes + " min";
        texte.append(valeur, document.createTextNode(" of your " + objectif + "-minute goal"));
        const barre = document.createElement("div");
        barre.className = "barre barre-objectif";
        barre.setAttribute("role", "progressbar");
        barre.setAttribute("aria-valuemin", "0");
        barre.setAttribute("aria-valuemax", String(objectif));
        barre.setAttribute("aria-valuenow", String(Math.min(minutes, objectif)));
        barre.setAttribute("aria-label", "Monthly goal");
        const rempli = document.createElement("div");
        rempli.className = "progression";
        rempli.style.width = Math.min(100, minutes / objectif * 100) + "%";
        barre.append(rempli);
        const bravo = document.createElement("p");
        bravo.className = "compteur";
        bravo.textContent = minutes >= objectif ? "🎉 Goal reached this month. Beautiful." :
            (objectif - minutes) + " min to go. A little each day is enough.";
        const etiquette = document.createElement("label");
        etiquette.className = "compteur choix-objectif";
        etiquette.textContent = "Monthly goal ";
        const choix = document.createElement("select");
        choix.className = "choix-posture";
        for (const nombre of [30, 60, 120, 200, 300]) {
            const option = document.createElement("option");
            option.value = String(nombre);
            option.textContent = nombre + " min";
            choix.append(option);
        }
        choix.value = String(objectif);
        choix.addEventListener("change", () => {
            ecrireStockage(cle, Number(choix.value));
            afficherObjectif(zone, minutes);
        });
        etiquette.append(choix);
        zone.replaceChildren(texte, barre, bravo, etiquette);
    }

    function texteVide(texte) {
        const element = document.createElement("li");
        element.className = "compteur vide"; // .vide : sans numéro ni puce devant
        element.textContent = texte;
        return element;
    }
}

afficherDashboard();

// Si on se connecte ou se déconnecte, les statistiques changent : on recharge la page.
window.addEventListener("yogavela:compte", () => window.location.reload());
window.addEventListener("yogavela:synchronise", () => window.location.reload());

// Le numéro de version, tout en bas de la page.
const pied = document.createElement("p");
pied.className = "compteur version-appli";
pied.textContent = typeof texteVersion === "function" ? texteVersion() : "";
document.querySelector("main").append(pied);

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
        message.textContent = "Your sessions couldn't be loaded. " + erreur.message;
        return;
    }
    const profil = profilActuel();

    // La carte « Practice reminders » (voir rappels.js)
    afficherCarteRappels(document.getElementById("carte-rappels"), seances)
        .catch((erreur) => console.warn("Reminders:", erreur));

    // --- Le titre et le message pour les invités ---

    document.getElementById("titre-dashboard").textContent =
        profil ? "Hello " + profil.nom + " 👋" : "Your dashboard";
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

    // La série en cours : combien de jours d'affilée, jusqu'à aujourd'hui ou hier.
    function calculerSerie(listeSeances) {
        const jours = new Set(listeSeances.map((s) => jour(s.date)));
        const curseur = new Date();
        if (!jours.has(jour(curseur))) {
            curseur.setDate(curseur.getDate() - 1); // pas encore pratiqué aujourd'hui
        }
        let serie = 0;
        while (jours.has(jour(curseur))) {
            serie++;
            curseur.setDate(curseur.getDate() - 1);
        }
        return serie;
    }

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
        { valeur: calculerSerie(seances), libelle: "Day streak 🔥" },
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
    const meilleures = lesPlusFrequents(seances.flatMap((s) => s.postures), 5);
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

    function texteVide(texte) {
        const element = document.createElement("li");
        element.className = "compteur";
        element.textContent = texte;
        return element;
    }
}

afficherDashboard();

// Si on se connecte ou se déconnecte, les statistiques changent : on recharge la page.
window.addEventListener("yogia:compte", () => window.location.reload());
window.addEventListener("yogia:synchronise", () => window.location.reload());

// Le numéro de version, tout en bas de la page.
const pied = document.createElement("p");
pied.className = "compteur version-appli";
pied.textContent = typeof texteVersion === "function" ? texteVersion() : "";
document.querySelector("main").append(pied);

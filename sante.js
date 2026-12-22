// Version 41 : enregistrer ses séances dans Apple Santé (iPhone) ou Health Connect (Android).
//
// Seulement dans l'appli (le pont, appli/pont/pont-appli.js : pontAppli.sante), et seulement si la
// personne l'allume (éteint par défaut, gardé sous iaYoga.sante). Le téléphone demande sa permission
// au moment du clic. On n'écrit que la durée de chaque séance terminée (« Mindful Minutes ») ; on ne
// lit jamais rien. Sur le site : rien ne s'affiche.

const CLE_SANTE = "iaYoga.sante";

function santeDisponible() {
    return typeof dansAppli === "function" && dansAppli() && Boolean(window.pontAppli && window.pontAppli.sante && window.pontAppli.sante.disponible);
}

function santeAllumee() {
    return santeDisponible() && lireStockage(cleUtilisateur(CLE_SANTE), false) === true;
}

// Après une séance enregistrée (seance.js). Silencieux : ce n'est jamais grave si ça ne passe pas.
async function enregistrerDansSante(seance) {
    if (!santeAllumee()) return { ok: false };
    return window.pontAppli.sante.enregistrer(seance);
}

// La carte de Progress (dashboard.html, #carte-sante).
function afficherCarteSante(section) {
    if (!section || !santeDisponible()) return;
    const nom = window.pontAppli.sante.nom;
    section.hidden = false;
    section.replaceChildren();
    const bouton = creerElement("button", "interrupteur");
    bouton.type = "button";
    bouton.setAttribute("role", "switch");
    const textes = creerElement("span", "interrupteur-textes");
    textes.append(creerElement("span", "interrupteur-titre", "Save my sessions to " + nom),
        creerElement("span", "interrupteur-aide", "Each session you finish is added as Mindful Minutes. YogaVela never reads your health data."));
    const piste = creerElement("span", "interrupteur-piste");
    piste.setAttribute("aria-hidden", "true");
    bouton.append(textes, piste);
    const message = creerElement("p", "message-connexion", "");
    message.hidden = true;
    const montrer = () => bouton.setAttribute("aria-checked", String(santeAllumee()));
    bouton.addEventListener("click", async () => {
        message.hidden = true;
        if (santeAllumee()) {
            ecrireStockage(cleUtilisateur(CLE_SANTE), false);
            montrer();
            return;
        }
        bouton.disabled = true;
        const resultat = await window.pontAppli.sante.autoriser();
        bouton.disabled = false;
        if (resultat.ok) {
            ecrireStockage(cleUtilisateur(CLE_SANTE), true);
        } else {
            message.className = "message-connexion erreur";
            message.textContent = resultat.erreur;
            message.hidden = false;
        }
        montrer();
    });
    montrer();
    section.append(creerElement("h2", "", "❤️ " + nom), bouton, message);
}

if (typeof document !== "undefined" && document.getElementById("carte-sante")) {
    afficherCarteSante(document.getElementById("carte-sante"));
}

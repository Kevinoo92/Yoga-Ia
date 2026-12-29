// Le deuxième écran, côté téléphone (28 décembre 2026, demande de Kevin). Les règles et le
// principe sont dans ecran-tele-regles.js. Ici :
// - le bouton « 📺 Connect a TV » (#bouton-connexion-tele) et sa fenêtre (le code à 4 chiffres) ;
// - la liaison (liaisonTele) : l'état de la page une fois par seconde (window.etatPourTele,
//   défini par chaque page), le squelette 5 fois par seconde (correcteur.js) et les phrases
//   à dire (voix.js : la télé parle, le téléphone se tait).
// Rien ne part tant que la personne n'a pas tapé un code. Jamais d'image.

const liaisonTele = (() => {
    let canal = null;
    let actif = false;
    let derniereNouvelle = 0;
    let dernierEtat = 0;
    let dernierSquelette = 0;
    let occupeJusqua = 0;
    let squeletteVide = false;
    let surveillance = null;
    let envoiRegulier = null;

    function prevenirPage() {
        window.dispatchEvent(new CustomEvent("yogavela:tele", { detail: { actif } }));
    }

    function envoyer(evenement, contenu) {
        if (!actif || !canal) return;
        canal.send({ type: "broadcast", event: evenement, payload: contenu }).catch(() => { /* réseau : on réessaiera */ });
    }

    function envoyerEtat(force = false) {
        if (!actif || typeof window.etatPourTele !== "function") return;
        const maintenant = Date.now();
        if (!force && !peutEnvoyerTele(dernierEtat, maintenant, INTERVALLE_ETAT_TELE)) return;
        dernierEtat = maintenant;
        let etat = null;
        try {
            etat = window.etatPourTele();
        } catch (erreur) {
            return;
        }
        if (etat) envoyer("etat", { ...etat, langue: typeof langueActuelle === "function" ? langueActuelle() : "en" });
    }

    // La séance reliée est gardée le temps de l'onglet (sessionStorage) : en passant de
    // Practice à Align, le téléphone se relie tout seul à la même télé.
    const CLE_SEANCE = "iaYoga.teleSeance";
    function garderSeance(seance) {
        try {
            if (seance) sessionStorage.setItem(CLE_SEANCE, seance);
            else sessionStorage.removeItem(CLE_SEANCE);
        } catch (erreur) { /* navigation privée : pas de reprise, ce n'est pas grave */ }
    }

    function deconnecter(prevenir = true) {
        if (prevenir) envoyer("au-revoir", {});
        garderSeance(null);
        if (canal && clientSupabase) clientSupabase.removeChannel(canal);
        canal = null;
        actif = false;
        clearInterval(surveillance);
        clearInterval(envoiRegulier);
        prevenirPage();
    }

    async function ouvrirSeance(seance) {
        canal = clientSupabase.channel(canalSeanceTele(seance), { config: { broadcast: { self: false } } });
        canal.on("broadcast", { event: "present" }, () => { derniereNouvelle = Date.now(); });
        canal.on("broadcast", { event: "au-revoir" }, () => deconnecter(false));
        await new Promise((resoudre) => canal.subscribe((statut) => { if (statut === "SUBSCRIBED") resoudre(); }));
        actif = true;
        garderSeance(seance);
        derniereNouvelle = Date.now();
        surveillance = setInterval(() => {
            if (Date.now() - derniereNouvelle > SILENCE_MAX_TELE) deconnecter(false);
        }, 2000);
        envoiRegulier = setInterval(() => envoyerEtat(), INTERVALLE_ETAT_TELE);
        prevenirPage();
        envoyerEtat(true);
    }

    // Se relie à la télé qui affiche ce code. Renvoie { ok } ou { ok: false, erreur }.
    function connecter(code) {
        if (!clientSupabase) {
            return Promise.resolve({ ok: false, erreur: "No internet connection: the TV link needs internet." });
        }
        if (actif) deconnecter();
        const canalCode = clientSupabase.channel(canalCodeTele(code), { config: { broadcast: { self: false } } });
        return new Promise((resoudre) => {
            let fini = false;
            const finir = (resultat) => {
                if (fini) return;
                fini = true;
                clearTimeout(minuterie);
                resoudre(resultat);
            };
            const minuterie = setTimeout(() => {
                clientSupabase.removeChannel(canalCode);
                finir({ ok: false, erreur: "No TV answered with this code. Check the 4 digits on the TV screen, and that the TV page is still open." });
            }, 10000);
            canalCode.on("broadcast", { event: "accepte" }, ({ payload }) => {
                if (fini || !validerMessageTele("accepte", payload)) return;
                clientSupabase.removeChannel(canalCode);
                ouvrirSeance(payload.seance).then(() => finir({ ok: true }));
            });
            canalCode.subscribe((statut) => {
                if (statut === "SUBSCRIBED") {
                    canalCode.send({ type: "broadcast", event: "bonjour", payload: {} }).catch(() => {});
                } else if (statut === "CHANNEL_ERROR" || statut === "TIMED_OUT") {
                    clientSupabase.removeChannel(canalCode);
                    finir({ ok: false, erreur: "The TV link isn't available right now. Check your internet connection and try again." });
                }
            });
        });
    }

    // Au chargement de la page : reprendre la liaison de la page d'avant, sans rien demander.
    function reprendre() {
        let seance = null;
        try {
            seance = sessionStorage.getItem(CLE_SEANCE);
        } catch (erreur) { /* rien à reprendre */ }
        if (clientSupabase && identifiantSeanceValide(seance)) ouvrirSeance(seance);
    }

    // On quitte la page : on se tait sans dire « au revoir » (la page suivante reprend la
    // liaison ; sinon, la télé revient à son code après 16 s sans nouvelles).
    function quitterPage() {
        if (canal && clientSupabase) clientSupabase.removeChannel(canal);
        clearInterval(surveillance);
        clearInterval(envoiRegulier);
    }

    return {
        get actif() { return actif; },
        reprendre,
        quitterPage,
        connecter,
        deconnecter,
        // Un changement important (nouvelle posture, pause…) : envoyé tout de suite.
        signaler() { envoyerEtat(true); },
        squelette(points, resultats, largeur, hauteur) {
            if (!actif) return;
            const maintenant = Date.now();
            if (!peutEnvoyerTele(dernierSquelette, maintenant, INTERVALLE_SQUELETTE_TELE)) return;
            // Personne dans l'image : on le dit une fois, pas cinq fois par seconde.
            if (!points && squeletteVide) return;
            squeletteVide = !points;
            dernierSquelette = maintenant;
            envoyer("squelette", points
                ? { points: compacterPointsTele(points), resultats: compacterResultatsTele(resultats), l: largeur, h: hauteur }
                : { points: null });
        },
        // La voix passe par la télé : le téléphone envoie le texte et se tait.
        voix(texte) {
            envoyer("voix", {
                texte,
                personnage: typeof personnageVoix === "function" ? personnageVoix() : "femme",
                ton: typeof tonVoixUtilise === "function" ? tonVoixUtilise() : "doux",
            });
            occupeJusqua = Date.now() + secondesVoixTele(texte) * 1000;
        },
        voixOccupee() { return actif && Date.now() < occupeJusqua; },
    };
})();

// Ce que montre la caméra du téléphone (commun aux trois pages) : l'état et les conseils
// déjà écrits sur la page, et si la caméra est allumée.
function etatCameraPourTele() {
    const cadre = document.querySelector(".cadre-camera");
    const statut = document.getElementById("statut");
    return {
        camera: Boolean(cadre && cadre.classList.contains("allumee") && document.querySelector(".cadre-camera video")?.srcObject),
        cadrage: cadre ? cadre.dataset.cadrage || "" : "",
        statut: statut ? statut.textContent.trim() : "",
        conseils: Array.from(document.querySelectorAll("#conseils li"), (li) => li.textContent.trim()).slice(0, 3),
    };
}

// Le bouton et la fenêtre « Connect a TV ».
function adresseTele() {
    const base = typeof ADRESSE_SITE === "string" && !(typeof dansAppli === "function" && !dansAppli()) ? ADRESSE_SITE
        : window.location.origin + "/";
    return base.replace(/^https?:\/\//, "").replace(/\/?$/, "/") + "tv.html";
}

function ouvrirConnexionTele() {
    const fenetre = creerFenetre("📺 Connect a TV", "fenetre-tele");
    const etapes = creerElement("ol", "etapes-tele");
    for (const texte of [
        "On your TV or computer, open the browser and go to " + adresseTele(),
        "Type below the 4-digit code shown on the TV.",
        "Place your phone 2 to 3 m away, facing you: it films, the TV shows the session in large and speaks.",
    ]) etapes.append(creerElement("li", "", texte));
    const champ = document.createElement("input");
    champ.type = "text";
    champ.inputMode = "numeric";
    champ.autocomplete = "one-time-code";
    champ.maxLength = LONGUEUR_CODE_TELE + 1;
    champ.placeholder = "0000";
    champ.className = "champ-code-tele";
    champ.setAttribute("aria-label", "TV code");
    const message = creerElement("p", "message-connexion", "");
    message.setAttribute("aria-live", "polite");
    message.hidden = true;
    const confidentialite = creerElement("p", "compteur",
        "Only numbers are sent to the TV (the pose, your skeleton points, the tips): never the video.");
    const relier = creerElement("button", "bouton-principal", "Connect");
    relier.type = "button";
    const annuler = creerElement("button", "bouton-secondaire", "Cancel");
    annuler.type = "button";
    annuler.addEventListener("click", () => fenetre.close());
    const boutons = creerElement("div", "boutons-fenetre");
    boutons.append(annuler, relier);
    const essayer = async () => {
        const code = validerCodeTele(champ.value);
        if (!code) {
            message.hidden = false;
            message.className = "message-connexion erreur";
            message.textContent = "Type the 4 digits shown on the TV.";
            return;
        }
        relier.disabled = true;
        message.hidden = false;
        message.className = "message-connexion info";
        message.textContent = "Connecting…";
        const resultat = await liaisonTele.connecter(code);
        relier.disabled = false;
        if (resultat.ok) {
            fenetre.close();
        } else {
            message.className = "message-connexion erreur";
            message.textContent = resultat.erreur;
        }
    };
    relier.addEventListener("click", essayer);
    champ.addEventListener("keydown", (evenement) => { if (evenement.key === "Enter") essayer(); });
    fenetre.append(etapes, champ, message, confidentialite, boutons);
    document.body.append(fenetre);
    fenetre.addEventListener("close", () => fenetre.remove());
    fenetre.showModal();
    champ.focus();
}

function brancherConnexionTele() {
    const bouton = document.getElementById("bouton-connexion-tele");
    if (!bouton) return;
    const texteDepart = bouton.textContent;
    const suivre = () => {
        bouton.textContent = liaisonTele.actif ? "🔗 TV connected · Disconnect" : texteDepart;
        bouton.setAttribute("aria-pressed", String(liaisonTele.actif));
    };
    bouton.addEventListener("click", () => {
        if (liaisonTele.actif) liaisonTele.deconnecter();
        else ouvrirConnexionTele();
    });
    window.addEventListener("yogavela:tele", suivre);
    window.addEventListener("pagehide", () => { if (liaisonTele.actif) liaisonTele.quitterPage(); });
    liaisonTele.reprendre();
}

if (typeof document !== "undefined" && document.getElementById("bouton-connexion-tele")) brancherConnexionTele();

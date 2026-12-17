// Les rappels de pratique, côté appli : la carte « Practice reminders » du
// Dashboard, l'abonnement aux notifications (Web Push) et ses réglages.
//
// Comment ça marche, en bref :
// 1. la personne clique sur « Turn on reminders » (on ne demande JAMAIS la
//    permission tout seul, au chargement d'une page) ;
// 2. le navigateur donne une « adresse d'envoi » (endpoint) propre à cet appareil ;
// 3. on range cette adresse et les réglages dans Supabase (table push_abonnements) ;
// 4. toutes les 15 minutes, la fonction « envoyer-rappels » décide avec les règles
//    de rappels-regles.js s'il faut envoyer un rappel, et l'envoie à cette adresse ;
// 5. le service worker (sw.js) affiche la notification, même appli fermée.
//
// Les règles elles-mêmes (heures calmes, un rappel par jour…) sont dans rappels-regles.js.

// --- Petites fonctions « pures » (testées dans tests.html) ---

// La clé publique VAPID est écrite en « base64url » ; le navigateur la veut en octets.
function cleEnOctets(base64url) {
    const base64 = (base64url + "=".repeat((4 - (base64url.length % 4)) % 4)).replace(/-/g, "+").replace(/_/g, "/");
    const binaire = atob(base64);
    return Uint8Array.from(binaire, (caractere) => caractere.charCodeAt(0));
}

// Un iPhone ou un iPad ? (les iPad récents se présentent comme un Mac tactile)
function estAppareilIOS(agent, plateforme, pointsTactiles) {
    if (/Android/.test(agent || "")) return false;
    return /iPhone|iPad|iPod/.test(agent || "") || (plateforme === "MacIntel" && pointsTactiles > 1);
}

// Que peut-on proposer sur cet appareil ? Renvoie un mot-clé :
// « non-connecte », « ios-installer », « non-supporte », « developpement »,
// « refuse » ou « possible ».
function diagnosticNotifications(appareil) {
    if (!appareil.connecte) return "non-connecte";
    // L'appli iPhone / Android : de vraies notifications du téléphone.
    if (appareil.appli) {
        if (!appareil.pushPossible) return "appli-indisponible";
        return appareil.permission === "denied" ? "appli-refuse" : "possible";
    }
    // Sur iPhone, les notifications ne marchent que depuis l'écran d'accueil (iOS 16.4 et plus).
    if (appareil.ios && !appareil.installe) return "ios-installer";
    if (!appareil.pushPossible) return "non-supporte";
    // Le service worker est coupé en développement (localhost) : pas de notifications.
    if (!appareil.serviceWorkerActif) return "developpement";
    if (appareil.permission === "denied") return "refuse";
    return "possible";
}

// L'invitation de fin de séance (« Want a gentle reminder tomorrow? ») : seulement
// si elle peut marcher sur cet appareil, si les rappels ne sont pas déjà actifs,
// et sans insister : 14 jours d'attente après un « Not now », plus rien après 2.
const INVITATION_RAPPEL = { JOURS_ENTRE_DEUX: 14, MAXIMUM_REFUS: 2 };

function doitProposerRappel(etat) {
    if (etat.diagnostic !== "possible" || etat.abonne) return false;
    const refus = etat.refus || { nombre: 0 };
    if (refus.nombre >= INVITATION_RAPPEL.MAXIMUM_REFUS) return false;
    if (!refus.dernier) return true;
    return (Date.parse(etat.maintenant) - Date.parse(refus.dernier)) / 86400000 >= INVITATION_RAPPEL.JOURS_ENTRE_DEUX;
}

const TEXTES_DIAGNOSTIC = {
    "non-connecte": "Log in (top right) to turn on practice reminders.",
    "ios-installer": "On iPhone and iPad, reminders work once YogaVela is on your Home Screen (iOS 16.4 or later): " +
        "tap the Share button, choose “Add to Home Screen”, then open YogaVela from its icon.",
    "non-supporte": "This browser can't show notifications. Try a recent Chrome, Edge, Firefox or Safari.",
    "developpement": "Reminders only work on the online version of YogaVela, not on localhost. " +
        "You can still look at the settings here.",
    "appli-indisponible": "Reminders aren't available in this version of the app yet.",
    "appli-refuse": "Notifications are off for YogaVela. Turn them on in your phone's settings (Notifications → YogaVela), then come back here.",
    "refuse": "Notifications are blocked for YogaVela. Allow them in your browser or phone settings, then come back here.",
};

// --- Ce que l'on sait de cet appareil ---

async function etatDeCetAppareil(profil) {
    if (dansAppli()) {
        const { notifications } = window.pontAppli;
        return {
            connecte: Boolean(profil),
            appli: true,
            pushPossible: notifications.disponible,
            permission: await notifications.permission().catch(() => "denied"),
        };
    }
    const swActif = typeof serviceWorkerVoulu === "function" ? serviceWorkerVoulu() : false;
    return {
        connecte: Boolean(profil),
        ios: estAppareilIOS(navigator.userAgent, navigator.platform, navigator.maxTouchPoints),
        installe: window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true,
        pushPossible: "serviceWorker" in navigator && "PushManager" in window && "Notification" in window,
        serviceWorkerActif: swActif,
        permission: "Notification" in window ? Notification.permission : "default",
    };
}

function fuseauDeCetAppareil() {
    try {
        return Intl.DateTimeFormat().resolvedOptions().timeZone || "UTC";
    } catch (erreur) {
        return "UTC";
    }
}

// Les réglages sont aussi gardés dans ce navigateur, pour s'afficher tout de suite.
function cleReglagesRappels(profil) {
    return "iaYoga.rappels." + (profil ? profil.id : "invite");
}

function lireReglagesRappels(profil) {
    return completerPreferences(lireStockage(cleReglagesRappels(profil), { actif: false }));
}

function ecrireReglagesRappels(profil, preferences) {
    ecrireStockage(cleReglagesRappels(profil), preferences);
}

// --- Les échanges avec Supabase (testés avec le faux client) ---

// Range (ou met à jour) l'abonnement de cet appareil. « abonnement » est le
// résultat de PushSubscription.toJSON() : { endpoint, keys: { p256dh, auth } } dans un
// navigateur, ou { endpoint, type: "apns" | "fcm" } dans l'appli (migration 009).
async function enregistrerAbonnement(abonnement, preferences, fuseau) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in first." };
    const adresse = abonnement.type
        ? { endpoint: abonnement.endpoint, type: abonnement.type }
        : { endpoint: abonnement.endpoint, p256dh: abonnement.keys.p256dh, auth: abonnement.keys.auth };
    const { error } = await clientSupabase.from("push_abonnements").upsert({
        ...adresse,
        fuseau: fuseau,
        preferences: preferences,
        updated_at: new Date().toISOString(),
    }, { onConflict: "endpoint" });
    if (error) return { ok: false, erreur: "Your reminder settings couldn't be saved. " + traduireErreur(error) };
    ecrireReglagesRappels(profil, preferences);
    return { ok: true };
}

// Oublie l'abonnement de cet appareil dans Supabase.
async function retirerAbonnement(endpoint) {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in first." };
    const { error } = await clientSupabase.from("push_abonnements").delete().eq("endpoint", endpoint);
    if (error) return { ok: false, erreur: "Reminders couldn't be turned off. " + traduireErreur(error) };
    ecrireReglagesRappels(profil, { ...lireReglagesRappels(profil), actif: false });
    return { ok: true };
}

// Demande à la fonction « envoyer-rappels » une notification de test.
async function demanderNotificationTest() {
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in first." };
    if (!navigator.onLine) return { ok: false, erreur: "You're offline: try again when you're back online." };
    const { error } = await clientSupabase.functions.invoke("envoyer-rappels", { body: { mode: "test" } });
    if (!error) return { ok: true };
    let message = traduireErreur(error);
    try {
        const corps = await error.context.json();
        if (corps && corps.erreur) message = corps.erreur;
    } catch (erreurLecture) {
        // pas de corps lisible : on garde le message général
    }
    if (error.context && error.context.status === 404) {
        message = "Reminders aren't set up yet on the server (the 'envoyer-rappels' function is missing).";
    }
    return { ok: false, erreur: message };
}

// --- Le navigateur : permission et abonnement ---

async function abonnementDeCetAppareil() {
    if (dansAppli()) return window.pontAppli.notifications.abonnement();
    if (!("serviceWorker" in navigator)) return null;
    const enregistrement = await navigator.serviceWorker.getRegistration();
    return enregistrement ? enregistrement.pushManager.getSubscription() : null;
}

async function activerRappels(preferences) {
    if (dansAppli()) return activerRappelsAppli(preferences);
    // La permission n'est demandée qu'ici, après un clic.
    const permission = await Notification.requestPermission();
    if (permission !== "granted") {
        return { ok: false, erreur: permission === "denied" ? TEXTES_DIAGNOSTIC.refuse : "Reminders stay off: notifications weren't allowed." };
    }
    const enregistrement = await navigator.serviceWorker.ready;
    let abonnement = await enregistrement.pushManager.getSubscription();
    if (!abonnement) {
        abonnement = await enregistrement.pushManager.subscribe({
            userVisibleOnly: true, // chaque message envoyé s'affiche : pas de message caché
            applicationServerKey: cleEnOctets(CLE_PUBLIQUE_NOTIFICATIONS),
        });
    }
    return enregistrerAbonnement(abonnement.toJSON(), { ...preferences, actif: true }, fuseauDeCetAppareil());
}

// --- Dans l'appli iPhone / Android ---

async function activerRappelsAppli(preferences) {
    const { notifications } = window.pontAppli;
    if (await notifications.demander() !== "granted") return { ok: false, erreur: TEXTES_DIAGNOSTIC["appli-refuse"] };
    const ancien = notifications.abonnement();
    const abonnement = await notifications.abonner();
    const resultat = await enregistrerAbonnement(abonnement.toJSON(), { ...preferences, actif: true }, fuseauDeCetAppareil());
    // Apple et Google changent parfois l'adresse d'envoi : on retire l'ancienne.
    if (resultat.ok && ancien && ancien.endpoint !== abonnement.endpoint) {
        await clientSupabase.from("push_abonnements").delete().eq("endpoint", ancien.endpoint);
    }
    return resultat;
}

// Au premier lancement de l'appli, on demande l'autorisation des notifications, comme les
// applis natives (décision du 4 décembre 2026). Une seule fois : la personne change ensuite
// d'avis dans la carte « Practice reminders » ou dans les réglages du téléphone.
// Puis, à chaque lancement, si elle est d'accord et connectée, on remet son adresse
// d'envoi à jour. Renvoie ce qui a été fait (pour les tests).
const CLE_NOTIFICATIONS_DEMANDEES = "iaYoga.appli.notificationsDemandees";

async function preparerRappelsAppli() {
    if (!dansAppli() || !window.pontAppli.notifications.disponible) return "rien";
    const { notifications } = window.pontAppli;
    let permission = await notifications.permission();
    if (!lireStockage(CLE_NOTIFICATIONS_DEMANDEES, false)) {
        ecrireStockage(CLE_NOTIFICATIONS_DEMANDEES, true);
        if (permission !== "granted" && permission !== "denied") permission = await notifications.demander();
    }
    const profil = await utilisateurConnecte();
    if (permission !== "granted" || !profil) return "rien";
    // Elle a coupé les rappels elle-même : on ne les rallume pas.
    const choisis = lireStockage(cleReglagesRappels(profil), null);
    if (choisis && !choisis.actif) return "coupes";
    const resultat = await activerRappelsAppli(lireReglagesRappels(profil));
    return resultat.ok ? "actifs" : "erreur";
}

async function desactiverRappels() {
    const abonnement = await abonnementDeCetAppareil();
    if (!abonnement) {
        const profil = await utilisateurConnecte();
        ecrireReglagesRappels(profil, { ...lireReglagesRappels(profil), actif: false });
        return { ok: true };
    }
    const resultat = await retirerAbonnement(abonnement.endpoint);
    if (resultat.ok) await abonnement.unsubscribe();
    return resultat;
}

// --- La carte « Practice reminders » ---

const NOMS_JOURS = [["Mon", 1], ["Tue", 2], ["Wed", 3], ["Thu", 4], ["Fri", 5], ["Sat", 6], ["Sun", 0]];
const TYPES_RAPPELS = [
    ["quotidien", "Daily reminder", "At your usual time, if you haven't practised yet."],
    ["serie", "Keep my streak", "In the evening, when you're on a streak of 2 days or more."],
    ["retour", "Gentle return", "After 3 days off, then more and more spaced out, and never more than 3."],
];

function elementRappel(type, classe, texte) {
    const e = document.createElement(type);
    if (classe) e.className = classe;
    if (texte) e.textContent = texte;
    return e;
}

function choixHeures(debut, fin, pas) {
    const heures = [];
    for (let minutes = enMinutes(debut); minutes <= enMinutes(fin); minutes += pas) heures.push(enTexteHeure(minutes));
    return heures;
}

function listeRappel(etiquette, valeurs, valeurActuelle) {
    const zone = elementRappel("label", "reglage-rappel");
    zone.append(elementRappel("span", "", etiquette));
    const select = elementRappel("select");
    for (const [valeur, texte] of valeurs) {
        const option = new Option(texte, valeur);
        option.selected = valeur === valeurActuelle;
        select.append(option);
    }
    zone.append(select);
    return { zone, select };
}

// seances : celles du Dashboard, pour afficher l'heure apprise.
async function afficherCarteRappels(carte, seances) {
    // On attend que tous les scripts de la page soient chargés (hors-ligne.js
    // fournit serviceWorkerVoulu, utilisé plus bas).
    if (document.readyState === "loading") {
        await new Promise((suite) => document.addEventListener("DOMContentLoaded", suite, { once: true }));
    }
    const profil = await utilisateurConnecte();
    const appareil = await etatDeCetAppareil(profil);
    const diagnostic = diagnosticNotifications(appareil);
    const abonnement = diagnostic === "possible" ? await abonnementDeCetAppareil().catch(() => null) : null;
    const preferences = lireReglagesRappels(profil);
    const actif = Boolean(abonnement) && preferences.actif;

    carte.replaceChildren();
    carte.append(elementRappel("h2", "", "Practice reminders"));
    carte.append(elementRappel("p", "compteur", "Turn them on and YogaVela picks the right moment: one a day at most, " +
        "at your usual practice time, never at night, and never once you've practised."));

    const message = elementRappel("p", "message-connexion");
    message.setAttribute("aria-live", "polite");
    if (TEXTES_DIAGNOSTIC[diagnostic]) message.className = "message-connexion info";
    message.textContent = TEXTES_DIAGNOSTIC[diagnostic] || (actif ? "Reminders are on for this device." : "");
    carte.append(message);
    if (diagnostic === "non-connecte") return;

    // Les réglages
    // Les réglages sont repliés : un seul clic suffit (« Turn on reminders »), avec des
    // réglages par défaut intelligents. Ceux qui veulent personnaliser ouvrent « Customize ».
    const repli = elementRappel("details", "personnaliser-rappels");
    repli.append(elementRappel("summary", "", "Customize: time, days, quiet hours"));
    const reglages = elementRappel("div", "reglages-rappels");

    const appris = heureApprise(seances || [], fuseauDeCetAppareil(), new Date().toISOString());
    const apprisUtilisable = appris !== null && !estHeureCalme(appris, preferences.calmeDebut, preferences.calmeFin);
    const texteAuto = apprisUtilisable ? "Auto (now around " + enTexteHeure(appris) + ")" : "Auto (learns your usual time)";
    const heure = listeRappel("Time", [["auto", texteAuto], ...choixHeures("06:00", "22:00", 30).map((h) => [h, h])], preferences.heure);
    const heuresCalmes = choixHeures("00:00", "23:00", 60).map((h) => [h, h]);
    const calmeDebut = listeRappel("Quiet from", heuresCalmes, preferences.calmeDebut);
    const calmeFin = listeRappel("until", heuresCalmes, preferences.calmeFin);
    const ligneHeures = elementRappel("div", "ligne-reglages");
    ligneHeures.append(heure.zone, calmeDebut.zone, calmeFin.zone);

    const jours = elementRappel("fieldset", "jours-rappels");
    jours.append(elementRappel("legend", "", "Days"));
    const casesJours = NOMS_JOURS.map(([nom, numero]) => {
        const etiquette = elementRappel("label", "pastille-jour");
        const caseJour = elementRappel("input");
        caseJour.type = "checkbox";
        caseJour.value = String(numero);
        caseJour.checked = preferences.jours.includes(numero);
        etiquette.append(caseJour, elementRappel("span", "", nom));
        jours.append(etiquette);
        return caseJour;
    });

    const types = elementRappel("fieldset", "types-rappels");
    types.append(elementRappel("legend", "", "Reminders I'd like"));
    const casesTypes = TYPES_RAPPELS.map(([cle, titre, detail]) => {
        const etiquette = elementRappel("label", "type-rappel");
        const caseType = elementRappel("input");
        caseType.type = "checkbox";
        caseType.checked = preferences.types[cle] !== false;
        const textes = elementRappel("span");
        textes.append(elementRappel("strong", "", titre), elementRappel("span", "compteur", detail));
        etiquette.append(caseType, textes);
        types.append(etiquette);
        return [cle, caseType];
    });

    reglages.append(ligneHeures, jours, types);
    repli.append(reglages);

    function preferencesDuFormulaire() {
        return completerPreferences({
            actif: actif,
            heure: heure.select.value,
            calmeDebut: calmeDebut.select.value,
            calmeFin: calmeFin.select.value,
            jours: casesJours.filter((c) => c.checked).map((c) => Number(c.value)),
            types: Object.fromEntries(casesTypes.map(([cle, c]) => [cle, c.checked])),
        });
    }

    // Les boutons
    const boutons = elementRappel("div", "boutons-rappels");
    const principal = elementRappel("button", "bouton-principal", actif ? "Save settings" : "Turn on reminders");
    principal.type = "button";
    principal.disabled = diagnostic !== "possible";
    // Rappels déjà actifs : « Save settings » va avec les réglages, dans « Customize ».
    if (actif) reglages.append(principal); else boutons.append(principal);

    async function agir(bouton, action, texteReussite) {
        bouton.disabled = true;
        message.className = "message-connexion info";
        message.textContent = "One moment…";
        let resultat;
        try {
            resultat = await action();
        } catch (erreur) {
            resultat = { ok: false, erreur: "Something went wrong: " + erreur.message };
        }
        bouton.disabled = false;
        message.className = "message-connexion " + (resultat.ok ? "info" : "erreur");
        message.textContent = resultat.ok ? texteReussite : resultat.erreur;
        return resultat;
    }

    principal.addEventListener("click", async () => {
        const choix = preferencesDuFormulaire();
        if (choix.jours.length === 0) {
            message.className = "message-connexion erreur";
            message.textContent = "Choose at least one day.";
            return;
        }
        if (actif) {
            await agir(principal, async () => {
                const abonnementActuel = await abonnementDeCetAppareil();
                if (!abonnementActuel) return { ok: false, erreur: "Turn reminders off and on again on this device." };
                return enregistrerAbonnement(abonnementActuel.toJSON(), choix, fuseauDeCetAppareil());
            }, "Saved. Your reminders follow these settings.");
        } else {
            const resultat = await agir(principal, () => activerRappels(choix), "Reminders are on for this device.");
            if (resultat.ok) afficherCarteRappels(carte, seances);
        }
    });

    if (actif) {
        const test = elementRappel("button", "bouton-secondaire", "Send a test notification");
        test.type = "button";
        test.addEventListener("click", () => agir(test, demanderNotificationTest,
            "Sent! It should appear in a few seconds."));
        const arreter = elementRappel("button", "lien-bouton", "Turn off");
        arreter.type = "button";
        arreter.addEventListener("click", async () => {
            const resultat = await agir(arreter, desactiverRappels, "Reminders are off for this device.");
            if (resultat.ok) afficherCarteRappels(carte, seances);
        });
        boutons.append(test, arreter);
    }
    carte.append(boutons, repli);
}

// --- L'invitation à la fin d'une séance Practice ---
// C'est le meilleur moment pour proposer les rappels : la personne vient de pratiquer.
// Un seul clic sur « Yes, remind me » : la permission est demandée, avec les réglages
// par défaut (l'heure « auto » : demain à la même heure, puis l'heure habituelle).

function cleRefusInvitation(profil) {
    return "iaYoga.rappels.refus." + (profil ? profil.id : "invite");
}

async function proposerRappelApresSeance(apres) {
    const profil = await utilisateurConnecte();
    if (!profil || document.getElementById("invitation-rappel")) return;
    const diagnostic = diagnosticNotifications(await etatDeCetAppareil(profil));
    const abonnement = diagnostic === "possible" ? await abonnementDeCetAppareil().catch(() => null) : null;
    const refus = lireStockage(cleRefusInvitation(profil), { nombre: 0 });
    const abonne = Boolean(abonnement) && lireReglagesRappels(profil).actif;
    if (!doitProposerRappel({ diagnostic, abonne, refus, maintenant: new Date().toISOString() })) return;

    const carte = elementRappel("aside", "invitation-rappel");
    carte.id = "invitation-rappel";
    carte.setAttribute("aria-live", "polite");
    const texte = elementRappel("p", "", "Nice practice! Want a gentle reminder tomorrow around this time?");
    const detail = elementRappel("p", "compteur", "One a day at most, never at night, and never once you've practised.");
    const boutons = elementRappel("div", "boutons-rappels");
    const oui = elementRappel("button", "bouton-principal", "Yes, remind me");
    oui.type = "button";
    const non = elementRappel("button", "lien-bouton", "Not now");
    non.type = "button";
    boutons.append(oui, non);
    carte.append(texte, detail, boutons);
    apres.after(carte);

    oui.addEventListener("click", async () => {
        oui.disabled = true;
        let resultat;
        try {
            resultat = await activerRappels(completerPreferences({ heure: "auto" }));
        } catch (erreur) {
            resultat = { ok: false, erreur: "Something went wrong: " + erreur.message };
        }
        texte.textContent = resultat.ok ? "Done! See you tomorrow on the mat. 🌿" : resultat.erreur;
        detail.textContent = resultat.ok ? "You can change or turn off reminders on your Progress page." : "";
        boutons.remove();
    });
    non.addEventListener("click", () => {
        ecrireStockage(cleRefusInvitation(profil), { nombre: (refus.nombre || 0) + 1, dernier: new Date().toISOString() });
        carte.remove();
    });
}

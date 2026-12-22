// Le « pont » entre YogaVela et le téléphone, dans l'appli iPhone / Android (version 24).
//
// L'appli affiche les mêmes pages que le site. Capacitor leur donne en plus accès aux
// fonctions du téléphone, par des « plugins ». Ce fichier les réunit dans un seul objet,
// window.pontAppli. Il n'est ajouté aux pages que par scripts/construire-appli.js : sur le
// site, window.pontAppli n'existe pas et rien ne change (voir dansAppli, dans config.js).

const ADRESSE_RETOUR_APPLI = "com.karmaandco.yogavela://connexion"; // où Google nous renvoie
const CLE_JETON_APPLI = "iaYoga.appli.jeton";                    // l'adresse d'envoi des notifications
const PAGES_APPLI = ["accueil.html", "index.html", "flow.html", "seance.html", "camera.html", "dashboard.html"];

// --- 1. La voix ---
// Sur Android, une page dans une appli n'a pas de synthèse vocale ; sur iPhone, elle y est
// limitée. Cet objet imite celle du navigateur (speechSynthesis) avec la voix du téléphone :
// voix.js marche donc sans changement.
function creerVoixTelephone(plugin, android) {
    let voix = [];
    let numeroPhrase = 0; // pour ignorer la fin d'une phrase déjà remplacée
    const ecouteurs = [];

    const moteur = {
        speaking: false,
        getVoices: () => voix,
        addEventListener(nom, fonction) { if (nom === "voiceschanged") ecouteurs.push(fonction); },
        speak(phrase) {
            const numero = ++numeroPhrase;
            moteur.speaking = true;
            const fini = () => { if (numero === numeroPhrase) moteur.speaking = false; };
            const choisie = phrase.voice ? voix.find((v) => v.voiceURI === phrase.voice.voiceURI) : null;
            plugin.speak({
                text: phrase.text,
                lang: phrase.lang || "en-US",
                rate: phrase.rate || 1,
                pitch: phrase.pitch || 1,
                volume: 1,
                voice: choisie ? choisie.position : -1,
                category: "playback",
            }).then(fini, fini);
        },
        cancel() {
            numeroPhrase++;
            moteur.speaking = false;
            plugin.stop().catch(() => { /* rien à couper */ });
        },
    };

    // La voix d'Android met parfois une seconde à démarrer : on réessaie un peu.
    moteur.charger = async (essais = 8, attente = 500) => {
        for (let i = 0; i < essais; i++) {
            try {
                const { voices } = await plugin.getSupportedVoices();
                if (voices && voices.length) {
                    // Sur Android, toutes les voix d'un pays ont le même nom : on les numérote.
                    const compte = {};
                    voix = voices.map((v, position) => {
                        if (!android) return { ...v, position };
                        compte[v.lang] = (compte[v.lang] || 0) + 1;
                        return { ...v, position, name: "Voice " + compte[v.lang] + (v.localService ? "" : " (online)") };
                    });
                    ecouteurs.forEach((fonction) => fonction());
                    return;
                }
            } catch (erreur) { /* pas encore prête */ }
            await new Promise((suite) => setTimeout(suite, attente));
        }
    };
    return moteur;
}

// --- 2. L'écran toujours allumé pendant une séance ---
// Imite navigator.wakeLock (utilisé par seance.js).
function creerVerrouEcran(plugin) {
    return {
        async request() {
            await plugin.keepAwake();
            return { addEventListener() { /* le téléphone ne relâche pas tout seul */ }, release: () => plugin.allowSleep() };
        },
        // En changeant de page : l'écran peut de nouveau s'éteindre.
        liberer: () => plugin.allowSleep().catch(() => { /* rien à relâcher */ }),
    };
}

// --- 3. Les notifications ---
// « abonnement » a la même forme que celui d'un navigateur (endpoint, toJSON, unsubscribe) :
// rappels.js le range dans la même table, avec son type (« apns » pour Apple, « fcm » pour Google).
function creerNotificationsTelephone(plugin, plateforme, disponible) {
    const type = plateforme === "ios" ? "apns" : "fcm";
    const versAbonnement = (jeton) => ({
        endpoint: jeton,
        toJSON: () => ({ endpoint: jeton, type }),
        async unsubscribe() {
            effacerStockage(CLE_JETON_APPLI);
            await plugin.unregister();
        },
    });
    return {
        disponible,
        async permission() {
            if (!disponible) return "denied";
            return (await plugin.checkPermissions()).receive; // « granted », « denied » ou « prompt »
        },
        async demander() {
            return disponible ? (await plugin.requestPermissions()).receive : "denied";
        },
        abonnement() {
            const jeton = lireStockage(CLE_JETON_APPLI, null);
            return jeton ? versAbonnement(jeton) : null;
        },
        // Demande à Apple ou Google l'adresse d'envoi de cet appareil.
        async abonner(delai = 15000) {
            let reussir, echouer;
            const reponse = new Promise((ok, non) => { reussir = ok; echouer = non; });
            const ecoutes = [
                await plugin.addListener("registration", (r) => reussir(r.value)),
                await plugin.addListener("registrationError", () => echouer(new Error("notifications aren't set up for this version of the app."))),
            ];
            const limite = setTimeout(() => echouer(new Error("no answer from your phone. Try again.")), delai);
            try {
                await plugin.register();
                const jeton = await reponse;
                ecrireStockage(CLE_JETON_APPLI, jeton);
                return versAbonnement(jeton);
            } finally {
                clearTimeout(limite);
                for (const ecoute of ecoutes) ecoute.remove();
            }
        },
    };
}

// La page à ouvrir quand on touche une notification : seulement une page de YogaVela.
function pageDeNotification(url) {
    const page = String(url || "").split("?")[0];
    return PAGES_APPLI.includes(page) ? String(url) : "accueil.html";
}

// --- 4. « Continue with Google » ---
// Google refuse sa page de connexion à l'intérieur d'une appli : on l'ouvre dans le
// navigateur du téléphone, qui revient dans YogaVela avec un code à usage unique. Ce code ne
// sert à rien sans le secret resté dans l'appli (« PKCE »).
function codeDeRetour(url) {
    if (!String(url || "").startsWith(ADRESSE_RETOUR_APPLI)) return null;
    return new URLSearchParams(url.split("?")[1] || "").get("code");
}

function creerConnexionGoogle(navigateur, application, creerClient) {
    let service = "google"; // version 40 : ou « apple » (Sign in with Apple), par le même chemin
    const nom = () => (service === "apple" ? "Apple" : "Google");
    let client = null;
    let retourRecu = false;
    // Le retour : on échange le code contre une session, qu'on donne au client habituel.
    async function terminer(url) {
        retourRecu = true;
        const code = codeDeRetour(url);
        if (!code) return { ok: false, erreur: nom() + " sign-in was cancelled." };
        client = client || creerClient();
        const { data, error } = await client.auth.exchangeCodeForSession(code);
        if (error || !data.session) return { ok: false, erreur: nom() + " sign-in didn't work. Please try again." };
        const { access_token, refresh_token } = data.session;
        const resultat = await clientSupabase.auth.setSession({ access_token, refresh_token });
        effacerStockage("yogavela-google"); // la session vit dans le client habituel, pas en double
        return resultat.error ? { ok: false, erreur: traduireErreur(resultat.error) } : { ok: true };
    }
    return {
        terminer,
        async connecter(choix = "google") {
            service = choix === "apple" ? "apple" : "google";
            client = client || creerClient();
            retourRecu = false;
            const { data, error } = await client.auth.signInWithOAuth({
                provider: service,
                options: { redirectTo: ADRESSE_RETOUR_APPLI, skipBrowserRedirect: true },
            });
            if (error || !data.url) return { ok: false, erreur: nom() + " sign-in couldn't open. Please try again." };
            return new Promise((finir) => {
                const ecoutes = [];
                const conclure = (resultat) => {
                    ecoutes.forEach((e) => e.remove());
                    finir(resultat);
                };
                (async () => {
                    ecoutes.push(await application.addListener("yogavela:retour-google", conclure));
                    ecoutes.push(await navigateur.addListener("browserFinished", () => {
                        // Le navigateur s'est fermé : on laisse au retour le temps d'arriver.
                        setTimeout(() => {
                            if (!retourRecu) conclure({ ok: false, erreur: nom() + " sign-in was cancelled." });
                        }, 3000);
                    }));
                    await navigateur.open({ url: data.url });
                })().catch(() => conclure({ ok: false, erreur: nom() + " sign-in couldn't open. Please try again." }));
            });
        },
    };
}

// --- Version 41 : Apple Santé et Health Connect (Android) ---
// Plugin « @capgo/capacitor-health » (à installer : appli/LISEZ-MOI.md). Il ne sait pas écrire
// une « séance de yoga », seulement des minutes de pleine conscience (« Mindful Minutes ») :
// c'est ce qu'on enregistre, la durée vraiment pratiquée. Rien n'est jamais lu.
// disponible : le plugin est dans l'appli (scripts/construire-appli.js le vérifie).
function nomServiceSante(plateforme) {
    return plateforme === "ios" ? "Apple Health" : "Health Connect";
}

function creerSante(plugin, plateforme, disponible) {
    const PAS_PRET = { ok: false, erreur: nomServiceSante(plateforme) + " isn't available in this version of the app." };
    return {
        disponible,
        nom: nomServiceSante(plateforme),
        // Après un clic seulement : le téléphone demande la permission d'écrire.
        async autoriser() {
            if (!disponible) return PAS_PRET;
            try {
                const etat = await plugin.isAvailable();
                if (!etat || !etat.available) {
                    return { ok: false, erreur: plateforme === "ios" ? "Apple Health isn't available on this device."
                        : "Health Connect isn't installed on this phone. You can get it from Google Play." };
                }
                const reponse = await plugin.requestAuthorization({ read: [], write: ["mindfulness"] });
                if (reponse && (reponse.writeAuthorized || []).includes("mindfulness")) return { ok: true };
                return { ok: false, erreur: "YogaVela wasn't allowed to save your sessions. You can change this in " + nomServiceSante(plateforme) + "." };
            } catch (_erreur) {
                return { ok: false, erreur: nomServiceSante(plateforme) + " didn't answer. Please try again." };
            }
        },
        // Une séance terminée : ses minutes, avec l'heure de début et de fin.
        async enregistrer(seance, fin = new Date()) {
            const minutes = minutesPourSante(seance.secondes);
            if (!disponible || !minutes) return { ok: false };
            try {
                await plugin.saveSample({
                    dataType: "mindfulness",
                    value: minutes,
                    unit: "minute",
                    startDate: new Date(fin.getTime() - seance.secondes * 1000).toISOString(),
                    endDate: fin.toISOString(),
                });
                return { ok: true };
            } catch (_erreur) {
                return { ok: false };
            }
        },
    };
}

// Les minutes enregistrées : arrondies, et rien sous une minute (comme Progress).
function minutesPourSante(secondes) {
    const n = Number(secondes);
    return Number.isFinite(n) && n >= 60 ? Math.round(n / 60) : 0;
}

// --- 5. Les achats (RevenueCat) ---
function creerAchats(plugin, cle) {
    const PAS_PRET = { ok: false, nonConfigure: true, erreur: "Purchases aren't open yet in this version of the app." };
    let produits = null; // offre → produit du magasin (avec son prix dans la monnaie de la personne)

    // Les achats sont toujours liés au compte YogaVela : c'est lui qui reçoit les crédits.
    async function preparer(idPersonne) {
        if (!(await plugin.isConfigured()).isConfigured) {
            await plugin.configure({ apiKey: cle, appUserID: idPersonne });
        } else if ((await plugin.getAppUserID()).appUserID !== idPersonne) {
            await plugin.logIn({ appUserID: idPersonne });
        }
    }
    async function chargerProduits() {
        if (produits) return produits;
        const ids = (type) => Object.values(PRODUITS_MAGASIN).filter((p) => p.type === type).map((p) => p.produit);
        const [abonnements, packs] = await Promise.all([
            plugin.getProducts({ productIdentifiers: ids("abonnement"), type: "SUBSCRIPTION" }),
            plugin.getProducts({ productIdentifiers: ids("credits"), type: "NON_SUBSCRIPTION" }),
        ]);
        const trouves = {};
        for (const produit of [...abonnements.products, ...packs.products]) {
            const offre = offreDuProduit(produit.identifier);
            if (offre && !trouves[offre]) trouves[offre] = produit;
        }
        if (Object.keys(trouves).length) produits = trouves; // sinon, on redemandera
        return trouves;
    }
    function enErreur(erreur) {
        const annule = erreur && (String(erreur.code) === "1" || (erreur.data && erreur.data.userCancelled));
        if (annule) return { ok: false, annule: true, erreur: "No problem: nothing was charged." };
        return { ok: false, erreur: "The store couldn't complete this. Nothing was added to your account. Please try again." };
    }
    async function essayer(idPersonne, action) {
        if (!cle) return PAS_PRET;
        try {
            await preparer(idPersonne);
            return await action();
        } catch (erreur) {
            return enErreur(erreur);
        }
    }
    return {
        configure: Boolean(cle),
        // { "premium-annuel": "69,99 €", … } : les vrais prix du magasin.
        prix: (idPersonne) => essayer(idPersonne, async () => {
            const trouves = await chargerProduits();
            return { ok: true, prix: Object.fromEntries(Object.entries(trouves).map(([offre, p]) => [offre, p.priceString])) };
        }),
        acheter: (idPersonne, offre) => essayer(idPersonne, async () => {
            const produit = (await chargerProduits())[offre];
            if (!produit) return { ok: false, erreur: "This offer isn't available in the store right now." };
            await plugin.purchaseStoreProduct({ product: produit });
            return { ok: true };
        }),
        restaurer: (idPersonne) => essayer(idPersonne, async () => {
            await plugin.restorePurchases();
            return { ok: true };
        }),
        // Version 40 : à la déconnexion, RevenueCat passe en « anonyme ». Jamais d'erreur.
        async deconnecter() {
            if (!cle) return;
            try {
                if ((await plugin.isConfigured()).isConfigured) await plugin.logOut();
            } catch (_erreur) {
                // déjà anonyme : RevenueCat répond par une erreur, sans conséquence
            }
        },
        // La page « Abonnements » d'Apple ou de Google (null si l'achat n'a pas été fait ici).
        adresseGestion: (idPersonne) => essayer(idPersonne, async () => {
            const { customerInfo } = await plugin.getCustomerInfo();
            return { ok: true, url: customerInfo.managementURL || null };
        }),
    };
}

// --- 6. On réunit tout ---
// capacitor : l'objet de Capacitor ; reglages : { clesRevenueCat, notificationsAndroid, sante }.
function creerPontAppli(capacitor, reglages) {
    const plateforme = capacitor.Capacitor.getPlatform(); // « ios » ou « android »
    const plugin = (nom) => capacitor.registerPlugin(nom);
    const application = plugin("App");
    const navigateur = plugin("Browser");
    const fichiers = plugin("Filesystem");
    const partage = plugin("Share");
    const push = plugin("PushNotifications");
    const verrou = creerVerrouEcran(plugin("KeepAwake"));

    // Un petit relais : le retour de Google arrive par « appUrlOpen », une seule écoute par page.
    const attentes = new Set();
    const relais = {
        async addListener(_nom, fonction) {
            attentes.add(fonction);
            return { remove: () => attentes.delete(fonction) };
        },
    };
    const google = creerConnexionGoogle(navigateur, relais, () => window.supabase.createClient(SUPABASE_URL, SUPABASE_CLE_PUBLIQUE, {
        auth: { flowType: "pkce", storageKey: "yogavela-google", detectSessionInUrl: false, autoRefreshToken: false },
    }));

    return {
        plateforme,
        voix: creerVoixTelephone(plugin("TextToSpeech"), plateforme === "android"),
        verrouEcran: verrou,
        notifications: creerNotificationsTelephone(push, plateforme, plateforme === "ios" || reglages.notificationsAndroid === true),
        achats: creerAchats(plugin("Purchases"), reglages.clesRevenueCat[plateforme]),
        sante: creerSante(plugin("Health"), plateforme, reglages.sante === true),
        connecterAvecGoogle: () => google.connecter("google"),
        // Version 40 : « google » ou « apple » (Sign in with Apple, par le navigateur du téléphone).
        connecterAvecService: (service) => google.connecter(service),
        ouvrir: (url) => navigateur.open({ url }),
        // « Export my data » : un téléphone ne « télécharge » pas, il propose de partager le fichier.
        async partagerFichier(nom, texte) {
            const { uri } = await fichiers.writeFile({ path: nom, data: texte, directory: "CACHE", encoding: "utf8" });
            try {
                await partage.share({ title: nom, files: [uri] });
            } catch (erreur) {
                if (!/cancel/i.test((erreur && erreur.message) || "")) throw erreur;
            }
        },
        // Version 41 : « Share my progress » (une image PNG, en base64).
        async partagerImage(nom, base64) {
            const { uri } = await fichiers.writeFile({ path: nom, data: base64, directory: "CACHE" });
            try {
                await partage.share({ title: nom, files: [uri] });
            } catch (erreur) {
                if (!/cancel/i.test((erreur && erreur.message) || "")) throw erreur;
            }
        },
        // À l'ouverture de chaque page.
        demarrer() {
            application.addListener("appUrlOpen", async ({ url }) => {
                if (!String(url).startsWith(ADRESSE_RETOUR_APPLI)) return;
                navigateur.close().catch(() => { /* déjà fermé (Android) */ });
                const resultat = await google.terminer(url);
                [...attentes].forEach((fonction) => fonction(resultat));
            });
            // Le bouton « retour » d'Android ferme d'abord la fenêtre ouverte.
            application.addListener("backButton", ({ canGoBack }) => {
                const fenetres = document.querySelectorAll("dialog[open]");
                if (fenetres.length) fenetres[fenetres.length - 1].close();
                else if (canGoBack) window.history.back();
                else application.minimizeApp();
            });
            if (this.notifications.disponible) {
                push.addListener("pushNotificationActionPerformed", ({ notification }) => {
                    // Jamais au milieu d'une séance.
                    if (typeof seanceEnCours === "function" && seanceEnCours()) return;
                    window.location.href = pageDeNotification(notification.data && notification.data.url);
                });
            }
            window.addEventListener("pagehide", () => { verrou.liberer(); });
            this.voix.charger();
            setTimeout(() => this.suivreRappels().catch(() => { /* on réessaiera au prochain lancement */ }), 1500);
        },
        // Une fois par lancement et par compte : voir preparerRappelsAppli (rappels.js).
        async suivreRappels() {
            if (typeof preparerRappelsAppli !== "function") return;
            const profil = await utilisateurConnecte();
            const qui = profil ? profil.id : "invite";
            if (sessionStorage.getItem("yogavela.rappelsSuivis") === qui && (!profil || this.notifications.abonnement())) return;
            sessionStorage.setItem("yogavela.rappelsSuivis", qui);
            await preparerRappelsAppli();
        },
    };
}

// --- 7. Le démarrage, seulement dans l'appli ---
if (window.capacitorExports && window.capacitorExports.Capacitor.isNativePlatform()) {
    window.pontAppli = creerPontAppli(window.capacitorExports, REGLAGES_APPLI);
    // Object.defineProperty : on remplace la version du navigateur, là où elle existe.
    Object.defineProperty(window, "speechSynthesis", { configurable: true, value: window.pontAppli.voix });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
        configurable: true, value: class { constructor(texte) { this.text = texte; } },
    });
    Object.defineProperty(navigator, "wakeLock", { configurable: true, value: window.pontAppli.verrouEcran });
    document.documentElement.classList.add("dans-appli");
    window.addEventListener("DOMContentLoaded", () => window.pontAppli.demarrer());
}

// Le Chromecast (30 décembre 2026, demande de Kevin : « préparer l'utilisation du Chromecast »).
// Côté téléphone ou ordinateur (Chrome seulement : Safari et l'iPhone ne savent pas « caster »).
// Un bouton « 📡 Cast to a TV » ouvre la liste des Chromecast de la maison ; le Chromecast
// choisi ouvre tv.html?cast=1 (l'appli « YogaVela TV » enregistrée chez Google) ; le téléphone
// lui envoie une séance secrète, et la suite est exactement celle de « Connect a TV »
// (ecran-tele.js) : le téléphone filme, la télé affiche et parle, jamais d'image.
//
// Rien ne se passe tant que CHROMECAST_APP_ID (config.js) est vide : pas de bouton, rien de
// chargé de chez Google. Étapes pour l'allumer : LISEZ-MOI-CHROMECAST.md.

const ESPACE_CAST = "urn:x-cast:app.yogavela.tv";

function castPossible() {
    const idRempli = typeof CHROMECAST_APP_ID === "string" && CHROMECAST_APP_ID.trim() !== "";
    const enAppli = typeof dansAppli === "function" && dansAppli();
    // Le Cast n'existe que dans Chrome (et les navigateurs faits sur Chrome, comme Edge).
    return idRempli && !enAppli && typeof window.chrome === "object" && typeof liaisonTele !== "undefined";
}

function creerBoutonCast() {
    const tele = document.getElementById("bouton-connexion-tele");
    if (!tele || document.getElementById("bouton-cast")) return null;
    const bouton = document.createElement("button");
    bouton.id = "bouton-cast";
    bouton.className = "option-seance";
    bouton.type = "button";
    bouton.textContent = "📡 Cast to a TV";
    bouton.hidden = true;
    tele.after(bouton);
    return bouton;
}

function preparerCast() {
    if (!castPossible()) return;
    const bouton = creerBoutonCast();
    if (!bouton) return;

    window.__onGCastApiAvailable = (disponible) => {
        if (!disponible || !window.cast || !cast.framework) return;
        const contexte = cast.framework.CastContext.getInstance();
        contexte.setOptions({
            receiverApplicationId: CHROMECAST_APP_ID.trim(),
            autoJoinPolicy: chrome.cast.AutoJoinPolicy.ORIGIN_SCOPED,
        });
        // Le bouton n'apparaît que si un Chromecast est sur le même Wi-Fi.
        const suivre = () => {
            const etat = contexte.getCastState();
            bouton.hidden = etat === cast.framework.CastState.NO_DEVICES_AVAILABLE;
            bouton.textContent = etat === cast.framework.CastState.CONNECTED ? "📡 Casting · Stop" : "📡 Cast to a TV";
        };
        contexte.addEventListener(cast.framework.CastContextEventType.CAST_STATE_CHANGED, suivre);
        suivre();

        bouton.addEventListener("click", async () => {
            const session = contexte.getCurrentSession();
            if (session) {
                if (liaisonTele.actif) liaisonTele.deconnecter(true, true);
                session.endSession(true);
                return;
            }
            try {
                await contexte.requestSession(); // la liste des Chromecast, choisie par la personne
            } catch (erreur) {
                return; // fenêtre fermée : rien à faire
            }
            const nouvelle = contexte.getCurrentSession();
            if (!nouvelle) return;
            const seance = identifiantSeanceTele(crypto.getRandomValues(new Uint8Array(16)));
            try {
                await nouvelle.sendMessage(ESPACE_CAST, { type: "relier", seance });
                await liaisonTele.relierSeance(seance);
                if (typeof annoncerTele === "function") annoncerTele("📺 Connected to your TV");
            } catch (erreur) {
                if (typeof annoncerTele === "function") annoncerTele("The Chromecast didn't answer. Try again, or use “🔗 Connect a TV”.", true);
            }
        });
    };

    const script = document.createElement("script");
    script.src = "https://www.gstatic.com/cv/js/sender/v1/cast_sender.js?loadCastFramework=1";
    script.async = true;
    document.head.append(script);
}

preparerCast();

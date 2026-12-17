// Les règles des achats dans l'appli iPhone / Android, avec RevenueCat (version 24).
//
// Apple et Google obligent à vendre Premium et les crédits avec LEUR système de
// paiement. RevenueCat fait le lien entre eux et nous :
// 1. l'appli demande l'achat (pont-appli.js), la personne paie chez Apple ou Google ;
// 2. RevenueCat prévient notre serveur (fonction « webhook-revenuecat »), avec une signature ;
// 3. seul ce message ajoute des crédits ou active Premium. L'appli ne donne jamais rien.
//
// Fonctions pures, testées dans tests.html. Ce fichier est chargé par l'appli, et copié
// dans la fonction par « node scripts/creer-fonctions-paiement.js ».

// Nos offres et leur identifiant dans App Store Connect ET Google Play (les mêmes des deux
// côtés). ⚠️ Un identifiant déjà créé dans un magasin ne peut plus être changé ni réutilisé.
const PRODUITS_MAGASIN = {
    "premium-annuel": { produit: "yogavela_premium_annual", type: "abonnement" },
    "premium-mensuel": { produit: "yogavela_premium_monthly", type: "abonnement" },
    "credits-10": { produit: "yogavela_credits_10", type: "credits", credits: 10 },
    "credits-30": { produit: "yogavela_credits_30", type: "credits", credits: 30 },
};

// Google ajoute la formule de base après « : » (« yogavela_premium_annual:annual »).
function offreDuProduit(idProduit) {
    const id = String(idProduit || "").split(":")[0];
    return Object.keys(PRODUITS_MAGASIN).find((offre) => PRODUITS_MAGASIN[offre].produit === id) || null;
}

// Nos comptes ont un identifiant « uuid ». RevenueCat peut aussi envoyer un identifiant
// anonyme (« $RCAnonymousID:… ») : celui-là ne correspond à personne chez nous.
function estIdCompte(texte) {
    return /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i.test(String(texte || ""));
}

function idCompteRevenueCat(evenement) {
    return [evenement.app_user_id, evenement.original_app_user_id, ...(evenement.aliases || [])].find(estIdCompte) || null;
}

const SOURCES_MAGASIN = { APP_STORE: "apple", PLAY_STORE: "google", TEST_STORE: "test" };
const RAISONS_ARRET_IMMEDIAT = ["CUSTOMER_SUPPORT", "DEVELOPER_INITIATED"];

// Ce qu'un message de RevenueCat change chez nous. Renvoie { action, … } :
// - « credits »     : ajouter (ou retirer, après un remboursement) des crédits ;
// - « premium »     : Premium jusqu'à une date (jamais raccourci par ce message) ;
// - « fin »         : Premium s'arrête tout de suite (remboursement) ;
// - « transfert »   : l'abonnement passe d'un compte YogaVela à un autre (« Restore purchases ») ;
// - « rien »        : rien à faire (la raison est dans « pourquoi »).
// accepterTest : les achats d'essai (TestFlight, testeurs Google) comptent-ils ?
function actionRevenueCat(evenement, accepterTest) {
    const rien = (pourquoi) => ({ action: "rien", pourquoi });
    if (!evenement || !evenement.type) return rien("message vide");
    if (evenement.type === "TEST") return rien("message de test");
    if (evenement.environment === "SANDBOX" && !accepterTest) return rien("achat d'essai");

    if (evenement.type === "TRANSFER") {
        const vers = (evenement.transferred_to || []).find(estIdCompte);
        const depuis = (evenement.transferred_from || []).filter((id) => estIdCompte(id) && id !== vers);
        return vers && depuis.length ? { action: "transfert", depuis, vers } : rien("transfert sans compte connu");
    }

    const source = SOURCES_MAGASIN[evenement.store];
    if (!source) return rien("magasin inconnu");
    const idPersonne = idCompteRevenueCat(evenement);
    if (!idPersonne) return rien("personne inconnue");
    const offre = offreDuProduit(evenement.product_id);
    if (!offre) return rien("produit inconnu");
    const { type, credits } = PRODUITS_MAGASIN[offre];

    if (type === "credits") {
        if (evenement.type === "NON_RENEWING_PURCHASE") return { action: "credits", idPersonne, credits, raison: "achat" };
        if (evenement.type === "CANCELLATION") return { action: "credits", idPersonne, credits: -credits, raison: "remboursement" };
        return rien("rien à changer pour un pack");
    }

    const reference = String(evenement.original_transaction_id || "");
    const raison = evenement.cancel_reason || evenement.expiration_reason;
    if (["CANCELLATION", "EXPIRATION"].includes(evenement.type) && RAISONS_ARRET_IMMEDIAT.includes(raison)) {
        return { action: "fin", idPersonne, reference };
    }
    // « Expiration » normale : la date de fin est déjà passée chez nous, rien à éteindre.
    if (evenement.type === "EXPIRATION") return rien("déjà terminé à la date prévue");
    // Problème de carte : Apple et Google laissent parfois quelques jours de plus.
    const fin = Math.max(Number(evenement.expiration_at_ms) || 0, Number(evenement.grace_period_expiration_at_ms) || 0);
    if (!fin) return rien("pas de date de fin");
    return { action: "premium", idPersonne, fin: new Date(fin).toISOString(), source, offre, reference };
}

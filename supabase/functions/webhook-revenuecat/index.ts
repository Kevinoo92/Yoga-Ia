// ============================================================
// Edge Function « webhook-revenuecat » : RevenueCat nous prévient ici quand un achat
// est fait dans l'appli iPhone / Android, renouvelé ou remboursé.
//
// Fichier fabriqué par scripts/creer-fonctions-paiement.js à partir de source.ts :
//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie
//    des règles (paiement-regles.js). Ne pas le modifier à la main.
//
// ⚠️ Au déploiement, décocher « Verify JWT » : c'est RevenueCat qui appelle, pas une
//    personne connectée. La sécurité vient de la signature (« HMAC webhook signing »,
//    à activer dans RevenueCat), vérifiée avec REVENUECAT_WEBHOOK_SECRET. Elle a la même
//    forme que celle de Stripe : on réutilise donc verifierSignatureStripe.
//
// Ce que fait chaque message : voir actionRevenueCat (appli/pont/revenuecat-regles.js).
// Chaque message n'est traité qu'une fois (table revenuecat_evenements).
//
// Secrets, dans Supabase : REVENUECAT_WEBHOOK_SECRET, et REVENUECAT_ESSAIS=oui pour que
// les achats d'essai (TestFlight, testeurs Google) comptent. À retirer à l'ouverture au public.
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";

// ----- Copie de paiement-regles.js (ne pas modifier ici : modifier paiement-regles.js) -----
// Les règles des paiements par Stripe (version 22, demande de Kevin du 10 décembre 2026).
//
// Ce fichier est copié TEL QUEL dans les deux Edge Functions « paiement-stripe » et
// « webhook-stripe » (par « node scripts/creer-fonctions-paiement.js »), et testé dans
// tests.html. Ce sont des fonctions pures : pas de réseau, pas de base de données.
//
// Le principe :
// - l'appli ne dit que QUELLE offre la personne choisit (« credits-10 ») ;
// - le serveur choisit le prix Stripe (rangé dans le secret STRIPE_PRIX) et le nombre
//   de crédits : personne ne peut payer 4,99 € et recevoir 1000 crédits ;
// - la carte bancaire est tapée sur la page de Stripe (Checkout), jamais chez nous ;
// - Stripe prévient ensuite le serveur (le « webhook »), avec une signature qu'on
//   vérifie : seul ce message ajoute des crédits ou active Premium.

// Les offres qu'on vend (les mêmes ids que OFFRES_YOGAVELA dans credits.js : un test le vérifie).
const OFFRES_STRIPE = {
    "premium-annuel": { type: "abonnement" },
    "premium-mensuel": { type: "abonnement" },
    "credits-10": { type: "credits", credits: 10 },
    "credits-30": { type: "credits", credits: 30 },
};

// La version de l'API de Stripe qu'on utilise : toujours la même, pour que nos demandes ne
// changent pas de comportement quand Stripe évolue (Managed Payments demande 2025-03-31 ou plus).
const VERSION_API_STRIPE = "2026-04-22.dahlia";

// Les pages où l'on peut revenir après un paiement (pas d'adresse venue de l'extérieur).
const PAGES_RETOUR_PAIEMENT = ["accueil.html", "camera.html", "seance.html", "flow.html", "dashboard.html", "index.html"];

// La demande de l'appli : { action: "payer", offre, page }, { action: "gerer", page }
// ou { action: "resilier", page } (version 40 : « Cancel my subscription »).
function validerDemandePaiement(corps) {
    const action = corps && corps.action;
    const page = corps && PAGES_RETOUR_PAIEMENT.includes(corps.page) ? corps.page : "accueil.html";
    if (action === "gerer" || action === "resilier") return { ok: true, action, page };
    if (action !== "payer") return { ok: false, erreur: "Unknown request." };
    const offre = corps.offre;
    if (typeof offre !== "string" || !Object.prototype.hasOwnProperty.call(OFFRES_STRIPE, offre)) {
        return { ok: false, erreur: "Unknown offer." };
    }
    return { ok: true, action, offre, page };
}

// Le secret STRIPE_PRIX : {"premium-annuel":"price_…", …}, une ligne par offre.
function lirePrixStripe(texte) {
    let prix;
    try {
        prix = JSON.parse(texte || "");
    } catch (_erreur) {
        return { ok: false, erreur: "STRIPE_PRIX isn't valid JSON." };
    }
    for (const offre of Object.keys(OFFRES_STRIPE)) {
        if (!prix || typeof prix[offre] !== "string" || !prix[offre].startsWith("price_")) {
            return { ok: false, erreur: "STRIPE_PRIX has no price for '" + offre + "'." };
        }
    }
    return { ok: true, prix };
}

// L'adresse du site pour revenir après Stripe : seulement une origine connue.
function origineRetourPaiement(origine, autorisees) {
    return autorisees.includes(origine) ? origine : autorisees[0];
}

// « Cancel my subscription » (version 40) : la page de Stripe (Customer Portal) qui ouvre
// DIRECTEMENT la résiliation de cet abonnement (la loi française demande une résiliation simple).
// Sans numéro d'abonnement connu : le portail habituel, où le bouton « Cancel » est aussi.
function parametresPortailResiliation(options) {
    const parametres = [
        ["customer", options.idClient],
        ["return_url", options.retour],
    ];
    if (typeof options.abonnement === "string" && /^sub_[A-Za-z0-9]+$/.test(options.abonnement)) {
        parametres.push(
            ["flow_data[type]", "subscription_cancel"],
            ["flow_data[subscription_cancel][subscription]", options.abonnement],
            ["flow_data[after_completion][type]", "redirect"],
            ["flow_data[after_completion][redirect][return_url]", options.retour],
        );
    }
    return parametres;
}

// Les réglages de la page de paiement Stripe (Checkout), sous forme de liste [nom, valeur].
// options : { offre, prix, idPersonne, idClient, origine, page, gestionStripe, taxeAuto }
// gestionStripe : « Managed Payments » (choix de Kevin, décembre 2026). Stripe devient le
// vendeur officiel : il s'occupe de la TVA, des litiges et des questions sur les paiements.
function parametresSessionPaiement(options) {
    const offre = OFFRES_STRIPE[options.offre];
    const retour = options.origine + "/" + options.page + "?paiement=";
    const params = [
        ["mode", offre.type === "abonnement" ? "subscription" : "payment"],
        ["line_items[0][price]", options.prix],
        ["line_items[0][quantity]", "1"],
        ["customer", options.idClient],
        ["client_reference_id", options.idPersonne],
        ["success_url", retour + "ok"],
        ["cancel_url", retour + "annule"],
        ["allow_promotion_codes", "true"],
        ["metadata[user_id]", options.idPersonne],
        ["metadata[offre]", options.offre],
    ];
    if (offre.type === "abonnement") {
        // Copié sur l'abonnement : on retrouve la personne à chaque renouvellement.
        params.push(["subscription_data[metadata][user_id]", options.idPersonne]);
        params.push(["subscription_data[metadata][offre]", options.offre]);
    }
    if (options.gestionStripe) {
        // Stripe gère déjà la TVA : avec Managed Payments, « automatic_tax » est interdit.
        params.push(["managed_payments[enabled]", "true"]);
    } else if (options.taxeAuto) {
        // Stripe Tax calcule la TVA du pays de la personne (à activer dans Stripe).
        params.push(["automatic_tax[enabled]", "true"]);
        params.push(["customer_update[address]", "auto"]);
    }
    return params;
}

// Stripe reçoit ses réglages « comme un formulaire » (a=1&b=2).
function encoderFormulaireStripe(params) {
    return params.map(([nom, valeur]) => encodeURIComponent(nom) + "=" + encodeURIComponent(valeur)).join("&");
}

// --- La signature du webhook ---
// L'en-tête « Stripe-Signature » ressemble à : t=1700000000,v1=5257a8…,v0=…
function lireEnteteSignature(entete) {
    const resultat = { t: null, v1: [] };
    for (const morceau of String(entete || "").split(",")) {
        const [cle, valeur] = morceau.split("=");
        if (cle === "t" && /^\d+$/.test(valeur || "")) resultat.t = Number(valeur);
        if (cle === "v1" && valeur) resultat.v1.push(valeur);
    }
    return resultat;
}

function enHexadecimal(octets) {
    return Array.from(new Uint8Array(octets)).map((o) => o.toString(16).padStart(2, "0")).join("");
}

// Comparaison en temps constant (pour ne rien laisser deviner par la durée).
function memesTextes(a, b) {
    if (a.length !== b.length) return false;
    let difference = 0;
    for (let i = 0; i < a.length; i++) difference |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return difference === 0;
}

// Vrai si le message vient bien de Stripe : HMAC SHA-256 de « t.corps » avec le secret
// du webhook, et un horodatage de moins de 5 minutes (contre le rejeu).
async function verifierSignatureStripe(corps, entete, secret, maintenantSecondes, tolerance = 300) {
    const signature = lireEnteteSignature(entete);
    if (!secret || signature.t === null || signature.v1.length === 0) return false;
    if (Math.abs(maintenantSecondes - signature.t) > tolerance) return false;
    const encodeur = new TextEncoder();
    const cle = await crypto.subtle.importKey("raw", encodeur.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
    const attendu = enHexadecimal(await crypto.subtle.sign("HMAC", cle, encodeur.encode(signature.t + "." + corps)));
    return signature.v1.some((v) => memesTextes(v, attendu));
}

// --- Ce qu'un événement Stripe change chez nous ---

// Un abonnement Stripe → jusqu'à quand Premium est actif (texte ISO), ou null s'il ne l'est plus.
// La fin de période est sur l'abonnement (anciennes versions de l'API) ou sur sa ligne.
function finAbonnementStripe(abonnement) {
    if (!abonnement || !["active", "trialing", "past_due"].includes(abonnement.status)) return null;
    const ligne = abonnement.items && abonnement.items.data && abonnement.items.data[0];
    const fin = abonnement.current_period_end || (ligne && ligne.current_period_end);
    return typeof fin === "number" ? new Date(fin * 1000).toISOString() : null;
}

// Un paiement réussi d'un pack → { idPersonne, credits }, ou null (rien à ajouter).
function creditsDeSessionStripe(session) {
    if (!session || session.mode !== "payment" || session.payment_status !== "paid") return null;
    const meta = session.metadata || {};
    const offre = OFFRES_STRIPE[meta.offre];
    const idPersonne = meta.user_id || session.client_reference_id;
    if (!offre || offre.type !== "credits" || !idPersonne) return null;
    return { idPersonne, credits: offre.credits };
}

// Un paiement remboursé (objet « charge ») → combien de crédits du pack doivent être repris
// en tout. Remboursé à moitié : la moitié des crédits.
function creditsARetirer(charge, credits) {
    if (!charge || !(charge.amount > 0) || !(charge.amount_refunded > 0)) return 0;
    if (charge.refunded) return credits;
    return Math.min(credits, Math.round(credits * charge.amount_refunded / charge.amount));
}

// Un paiement d'abonnement remboursé en entier arrête Premium, mais seulement si c'est le
// paiement de la période EN COURS (rembourser un ancien mois n'arrête pas le mois payé).
// abonnement : la ligne de la table « abonnements ».
function remboursementArretePremium(charge, abonnement) {
    if (!charge || !charge.refunded || !abonnement || abonnement.source !== "stripe") return false;
    const joursPeriode = abonnement.produit === "premium-annuel" ? 367 : 32;
    const debut = new Date(abonnement.actif_jusqu_au).getTime() / 1000 - joursPeriode * 86400;
    return charge.created >= debut;
}
// ----- Fin de la copie de paiement-regles.js -----

// ----- Copie de appli/pont/revenuecat-regles.js (ne pas modifier ici : modifier appli/pont/revenuecat-regles.js) -----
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
// ----- Fin de la copie de appli/pont/revenuecat-regles.js -----

function lireCleSecrete(): string | undefined {
    const cles = Deno.env.get("SUPABASE_SECRET_KEYS");
    if (cles) {
        try {
            const dictionnaire = JSON.parse(cles);
            if (dictionnaire.default) return dictionnaire.default;
        } catch (_erreur) {
            // format inattendu : on essaie l'ancien nom
        }
    }
    return Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
}

function texte(message: string, statut: number): Response {
    return new Response(message, { status: statut });
}

function verifierBase(erreur: any): void {
    // 23503 : le compte YogaVela n'existe plus. Réessayer n'y changerait rien.
    if (erreur && erreur.code !== "23503") throw new Error("base de données");
}

async function lireAbonnement(admin: any, idPersonne: string): Promise<any> {
    const { data, error } = await admin.from("abonnements").select("*").eq("user_id", idPersonne).maybeSingle();
    verifierBase(error);
    return data;
}

// Les messages peuvent arriver dans le désordre : on ne raccourcit jamais Premium ici.
async function prolonger(admin: any, ligne: any): Promise<void> {
    const actuel = await lireAbonnement(admin, ligne.user_id);
    if (actuel && new Date(actuel.actif_jusqu_au) >= new Date(ligne.actif_jusqu_au)) return;
    const { error } = await admin.from("abonnements").upsert({ ...ligne, updated_at: new Date().toISOString() });
    verifierBase(error);
}

async function appliquer(admin: any, decision: any): Promise<void> {
    if (decision.action === "credits") {
        const { error } = await admin.from("credits_mouvements")
            .insert({ user_id: decision.idPersonne, quantite: decision.credits, raison: decision.raison });
        verifierBase(error);
    }
    if (decision.action === "premium") {
        await prolonger(admin, {
            user_id: decision.idPersonne, actif_jusqu_au: decision.fin,
            source: decision.source, produit: decision.offre, reference: decision.reference,
        });
    }
    if (decision.action === "fin") {
        // Seulement si c'est bien CET achat qui donnait Premium.
        const maintenant = new Date().toISOString();
        const { error } = await admin.from("abonnements").update({ actif_jusqu_au: maintenant, updated_at: maintenant })
            .eq("user_id", decision.idPersonne).eq("reference", decision.reference);
        verifierBase(error);
    }
    if (decision.action === "transfert") {
        for (const idPersonne of decision.depuis) {
            const ancien = await lireAbonnement(admin, idPersonne);
            if (!ancien || !["apple", "google", "test"].includes(ancien.source)) continue;
            await prolonger(admin, { ...ancien, user_id: decision.vers });
            const { error } = await admin.from("abonnements").delete().eq("user_id", idPersonne);
            verifierBase(error);
        }
    }
}

async function gererRequete(requete: Request): Promise<Response> {
    if (requete.method !== "POST") return texte("Use POST.", 405);
    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    const secret = Deno.env.get("REVENUECAT_WEBHOOK_SECRET");
    if (!cleSecrete || !adresse || !secret) {
        console.log("RevenueCat : réglage manquant", !secret ? "REVENUECAT_WEBHOOK_SECRET" : "SUPABASE_SECRET_KEYS");
        return texte("Not set up.", 500);
    }

    // 1. La signature : sans elle, on ne croit rien.
    const corps = await requete.text();
    const signee = await verifierSignatureStripe(corps, requete.headers.get("X-RevenueCat-Webhook-Signature"), secret, Math.floor(Date.now() / 1000));
    if (!signee) {
        console.log("RevenueCat : signature refusée");
        return texte("Bad signature.", 400);
    }
    const evenement = JSON.parse(corps).event;
    const decision: any = actionRevenueCat(evenement, Deno.env.get("REVENUECAT_ESSAIS") === "oui");
    console.log("RevenueCat :", evenement && evenement.type, decision.action, decision.pourquoi || "");
    if (decision.action === "rien") return texte("ok", 200);

    // 2. Déjà reçu ? (RevenueCat peut envoyer deux fois le même message.)
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });
    const { error: dejaVu } = await admin.from("revenuecat_evenements").insert({ id: evenement.id, type: evenement.type });
    if (dejaVu) return dejaVu.code === "23505" ? texte("Already processed.", 200) : texte("Database error.", 500);

    // 3. On applique. En cas d'échec, on oublie le message : RevenueCat le renverra.
    try {
        await appliquer(admin, decision);
        return texte("ok", 200);
    } catch (_erreur) {
        await admin.from("revenuecat_evenements").delete().eq("id", evenement.id);
        console.log("RevenueCat : échec, le message sera renvoyé", evenement.type);
        return texte("Try again.", 500);
    }
}

export default { fetch: gererRequete };

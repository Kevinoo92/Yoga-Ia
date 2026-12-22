// ============================================================
// Edge Function « webhook-stripe » : Stripe nous prévient ici quand un paiement
// réussit, quand un abonnement est renouvelé, changé ou annulé.
//
// Fichier fabriqué par scripts/creer-fonctions-paiement.js à partir de source.ts :
//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie
//    des règles (paiement-regles.js). Ne pas le modifier à la main.
//
// ⚠️ Au déploiement, décocher « Verify JWT » (« Enforce JWT verification ») :
//    c'est Stripe qui appelle, pas une personne connectée. La sécurité vient de
//    la signature Stripe, vérifiée ci-dessous avec STRIPE_WEBHOOK_SECRET.
//
// Ce que fait chaque message :
// - checkout.session.completed ou async_payment_succeeded (un pack payé) → ses crédits ;
// - charge.refunded (remboursé par nous ou par Stripe) → on reprend les crédits du pack,
//   ou on arrête Premium, ET l'abonnement chez Stripe (sinon la personne serait débitée
//   à nouveau le mois suivant) ;
// - customer.subscription.created / updated / deleted → Premium jusqu'à la fin
//   de la période payée, ou arrêté.
// Chaque message n'est traité qu'une fois (table stripe_evenements).
//
// Secrets : STRIPE_WEBHOOK_SECRET (whsec_…) et STRIPE_SECRET_KEY, dans Supabase. Demande 010_remboursements_stripe.sql.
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

// Met Premium à jour d'après un abonnement Stripe.
async function appliquerAbonnement(admin: any, abonnement: any): Promise<void> {
    let idPersonne = abonnement.metadata && abonnement.metadata.user_id;
    if (!idPersonne) {
        const { data: lien } = await admin.from("stripe_clients").select("user_id").eq("customer_id", abonnement.customer).maybeSingle();
        idPersonne = lien && lien.user_id;
    }
    if (!idPersonne) {
        console.log("Webhook : abonnement sans personne connue");
        return;
    }
    const fin = finAbonnementStripe(abonnement);
    if (fin) {
        const { error } = await admin.from("abonnements").upsert({
            user_id: idPersonne,
            actif_jusqu_au: fin,
            source: "stripe",
            produit: (abonnement.metadata && abonnement.metadata.offre) || null,
            reference: abonnement.id,
            updated_at: new Date().toISOString(),
        });
        if (error) throw new Error("abonnements");
    } else {
        // Arrêté : seulement si c'est bien CET abonnement qui donnait Premium.
        const { error } = await admin.from("abonnements")
            .update({ actif_jusqu_au: new Date().toISOString(), updated_at: new Date().toISOString() })
            .eq("user_id", idPersonne).eq("reference", abonnement.id);
        if (error) throw new Error("abonnements");
    }
}

// Arrête tout de suite un abonnement chez Stripe : plus aucun paiement ensuite.
// 404 = il est déjà arrêté : c'est ce qu'on voulait. Autre échec : Stripe renverra le message.
async function annulerAbonnementStripe(idAbonnement: string): Promise<void> {
    const cle = Deno.env.get("STRIPE_SECRET_KEY");
    if (!cle) {
        console.log("Webhook : réglage manquant STRIPE_SECRET_KEY");
        throw new Error("stripe");
    }
    const resultat = await fetch("https://api.stripe.com/v1/subscriptions/" + encodeURIComponent(idAbonnement), {
        method: "DELETE",
        headers: { "Authorization": "Bearer " + cle, "Stripe-Version": VERSION_API_STRIPE },
    });
    if (!resultat.ok && resultat.status !== 404) {
        console.log("Webhook : annulation refusée par Stripe", resultat.status);
        throw new Error("stripe");
    }
}

// Un paiement remboursé : les crédits du pack sont repris, ou Premium s'arrête.
async function appliquerRemboursement(admin: any, charge: any): Promise<void> {
    const { data: achat, error: erreurAchat } = await admin.from("stripe_achats")
        .select("credits").eq("payment_intent", charge.payment_intent).maybeSingle();
    if (erreurAchat) throw new Error("achats");
    if (achat) {
        const { error } = await admin.rpc("rembourser_achat_stripe", {
            paiement: charge.payment_intent, total: creditsARetirer(charge, achat.credits),
        });
        if (error) throw new Error("remboursement");
        console.log("Webhook : pack remboursé");
        return;
    }
    // Pas un pack : un paiement d'abonnement.
    const { data: lien, error: erreurLien } = await admin.from("stripe_clients")
        .select("user_id").eq("customer_id", charge.customer).maybeSingle();
    if (erreurLien) throw new Error("clients");
    if (!lien) {
        console.log("Webhook : remboursement sans personne connue");
        return;
    }
    const { data: abonnement, error: erreurAbonnement } = await admin.from("abonnements")
        .select("actif_jusqu_au, source, produit, reference").eq("user_id", lien.user_id).maybeSingle();
    if (erreurAbonnement) throw new Error("abonnements");
    if (!remboursementArretePremium(charge, abonnement)) return;
    const { error } = await admin.from("abonnements")
        .update({ actif_jusqu_au: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq("user_id", lien.user_id).eq("reference", abonnement.reference);
    if (error) throw new Error("abonnements");
    await annulerAbonnementStripe(abonnement.reference);
    console.log("Webhook : Premium et abonnement Stripe arrêtés après un remboursement");
}

async function traiterEvenement(admin: any, evenement: any): Promise<void> {
    const objet = evenement.data && evenement.data.object;
    // Certains moyens de paiement ne confirment que plus tard (async_payment_succeeded) :
    // creditsDeSessionStripe ne répond que si c'est vraiment payé.
    if (evenement.type === "checkout.session.completed" || evenement.type === "checkout.session.async_payment_succeeded") {
        const achat = creditsDeSessionStripe(objet);
        if (achat) {
            // On note l'achat d'abord, pour savoir quoi reprendre en cas de remboursement.
            const { error: erreurAchat } = await admin.from("stripe_achats").upsert(
                { payment_intent: objet.payment_intent, user_id: achat.idPersonne, credits: achat.credits },
                { onConflict: "payment_intent", ignoreDuplicates: true });
            if (erreurAchat) throw new Error("achats");
            const { error } = await admin.from("credits_mouvements").insert({ user_id: achat.idPersonne, quantite: achat.credits, raison: "achat" });
            if (error) throw new Error("credits");
            console.log("Webhook : pack de crédits ajouté", achat.credits);
        }
        // Un abonnement : c'est customer.subscription.created qui active Premium.
        return;
    }
    if (evenement.type === "charge.refunded") {
        await appliquerRemboursement(admin, objet);
        return;
    }
    if (["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted"].includes(evenement.type)) {
        await appliquerAbonnement(admin, objet);
        console.log("Webhook : abonnement", evenement.type, objet && objet.status);
    }
}

async function gererRequete(requete: Request): Promise<Response> {
    if (requete.method !== "POST") return texte("Use POST.", 405);
    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    const secretWebhook = Deno.env.get("STRIPE_WEBHOOK_SECRET");
    if (!cleSecrete || !adresse || !secretWebhook) {
        console.log("Webhook : réglage manquant", !secretWebhook ? "STRIPE_WEBHOOK_SECRET" : "SUPABASE_SECRET_KEYS");
        return texte("Not set up.", 500);
    }

    // 1. La signature : sans elle, on ne croit rien.
    const corps = await requete.text();
    const signee = await verifierSignatureStripe(corps, requete.headers.get("Stripe-Signature"), secretWebhook, Math.floor(Date.now() / 1000));
    if (!signee) {
        console.log("Webhook : signature refusée");
        return texte("Bad signature.", 400);
    }
    const evenement = JSON.parse(corps);
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 2. Déjà reçu ? (Stripe peut envoyer deux fois le même message.)
    const { error: dejaVu } = await admin.from("stripe_evenements").insert({ id: evenement.id, type: evenement.type });
    if (dejaVu) {
        if (dejaVu.code === "23505") return texte("Already processed.", 200);
        return texte("Database error.", 500);
    }

    // 3. On applique. En cas d'échec, on oublie le message : Stripe le renverra.
    try {
        await traiterEvenement(admin, evenement);
        return texte("ok", 200);
    } catch (_erreur) {
        await admin.from("stripe_evenements").delete().eq("id", evenement.id);
        console.log("Webhook : échec, Stripe réessaiera", evenement.type);
        return texte("Try again.", 500);
    }
}

export default { fetch: gererRequete };

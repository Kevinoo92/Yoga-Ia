// ============================================================
// Edge Function « webhook-stripe » : Stripe nous prévient ici quand un paiement
// réussit, quand un abonnement est renouvelé, changé ou annulé.
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonctions-paiement.js », qui ajoute ici une copie
//    exacte des règles (paiement-regles.js).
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

// @@REGLES@@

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

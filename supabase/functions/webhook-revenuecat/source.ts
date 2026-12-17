// ============================================================
// Edge Function « webhook-revenuecat » : RevenueCat nous prévient ici quand un achat
// est fait dans l'appli iPhone / Android, renouvelé ou remboursé.
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonctions-paiement.js », qui ajoute ici une copie
//    exacte des règles (paiement-regles.js).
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

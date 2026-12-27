// ============================================================
// Edge Function « paiement-stripe » : ouvre la page de paiement Stripe (Checkout),
// ou l'espace où l'on gère son abonnement (Customer Portal).
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonctions-paiement.js », qui ajoute ici une copie
//    exacte des règles (paiement-regles.js).
//
// Le chemin d'une demande :
// 1. on vérifie que la personne est connectée (son jeton) ;
// 2. on vérifie la demande : quelle offre (l'appli n'envoie jamais de prix) ;
// 3. on retrouve (ou on crée) son « client » Stripe ;
// 4. on demande à Stripe une page de paiement, et on renvoie son adresse.
// Les crédits et Premium ne sont PAS donnés ici : c'est « webhook-stripe » qui le
// fait, quand Stripe confirme que le paiement a réussi.
//
// Secrets (Supabase → Edge Functions → Secrets, jamais dans le dépôt) :
// STRIPE_SECRET_KEY (sk_test_… pour les essais), STRIPE_PRIX (les ids price_…),
// Managed Payments (Stripe s'occupe de la TVA et des litiges) est allumé. Si Stripe le
// refusait pour notre compte : STRIPE_GESTION = "non", et STRIPE_TAXE_AUTO = "oui" si
// Stripe Tax est activé.
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";

// @@REGLES@@

const ORIGINES_AUTORISEES = [
    "https://yoga-ia-yvkl.netlify.app",
    "https://yogavela.app",      // le nom de domaine (acheté le 27 décembre 2026)
    "https://www.yogavela.app",
    "http://localhost:3000",
];

function entetesCors(origine: string | null): Record<string, string> {
    const autorisee = origine !== null && ORIGINES_AUTORISEES.includes(origine);
    return {
        "Access-Control-Allow-Origin": autorisee ? origine : ORIGINES_AUTORISEES[0],
        "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
    };
}

function reponse(corps: Record<string, unknown>, statut: number, origine: string | null): Response {
    return new Response(JSON.stringify(corps), {
        status: statut,
        headers: { ...entetesCors(origine), "Content-Type": "application/json" },
    });
}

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

// Un appel à l'API de Stripe (sans bibliothèque : une simple requête web).
async function appelStripe(cle: string, chemin: string, params: string[][]): Promise<any> {
    const resultat = await fetch("https://api.stripe.com/v1/" + chemin, {
        method: "POST",
        headers: { "Authorization": "Bearer " + cle, "Content-Type": "application/x-www-form-urlencoded", "Stripe-Version": VERSION_API_STRIPE },
        body: encoderFormulaireStripe(params),
    });
    const donnees = await resultat.json();
    if (!resultat.ok) {
        // Le type d'erreur seulement (jamais de donnée personnelle dans le journal).
        console.log("Stripe : erreur", resultat.status, donnees && donnees.error && donnees.error.type);
        throw new Error("stripe");
    }
    return donnees;
}

async function gererRequete(requete: Request): Promise<Response> {
    const origine = requete.headers.get("Origin");
    if (requete.method === "OPTIONS") return new Response("ok", { headers: entetesCors(origine) });
    if (requete.method !== "POST") return reponse({ erreur: "Use POST." }, 405, origine);

    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    const cleStripe = Deno.env.get("STRIPE_SECRET_KEY");
    const prix = lirePrixStripe(Deno.env.get("STRIPE_PRIX"));
    if (!cleSecrete || !adresse || !cleStripe || !prix.ok) {
        // On dit QUEL réglage manque (jamais sa valeur).
        const manquant = !cleStripe ? "STRIPE_SECRET_KEY" : !prix.ok ? "STRIPE_PRIX" : "SUPABASE_SECRET_KEYS";
        console.log("Paiement : réglage manquant", manquant, prix.ok ? "" : prix.erreur);
        return reponse({ erreur: "Payments aren't set up on the server yet (missing: " + manquant + ")." }, 500, origine);
    }
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 1. Qui demande ?
    const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
    if (!jeton || erreurJeton || !donnees.user) return reponse({ erreur: "Log in to buy credits or Premium." }, 401, origine);
    const personne = donnees.user;

    // 2. La demande.
    let corps: any = {};
    try {
        corps = await requete.json();
    } catch (_erreur) {
        // corps vide : la vérification ci-dessous répondra
    }
    const demande = validerDemandePaiement(corps);
    if (!demande.ok) return reponse({ erreur: demande.erreur }, 400, origine);
    const retour = origineRetourPaiement(origine, ORIGINES_AUTORISEES);

    try {
        // 3. Le client Stripe de cette personne.
        const { data: lien } = await admin.from("stripe_clients").select("customer_id").eq("user_id", personne.id).maybeSingle();
        let idClient = lien && lien.customer_id;

        if (demande.action === "gerer") {
            if (!idClient) return reponse({ erreur: "You don't have a subscription to manage yet." }, 404, origine);
            const portail = await appelStripe(cleStripe, "billing_portal/sessions", [
                ["customer", idClient],
                ["return_url", retour + "/" + demande.page],
            ]);
            return reponse({ ok: true, url: portail.url }, 200, origine);
        }

        // « Cancel my subscription » (version 40) : la résiliation directe dans le portail Stripe.
        if (demande.action === "resilier") {
            const { data: abonnement } = await admin.from("abonnements").select("source, reference").eq("user_id", personne.id).maybeSingle();
            if (abonnement && (abonnement.source === "apple" || abonnement.source === "google")) {
                const ou = abonnement.source === "apple" ? "your iPhone settings (Apple ID → Subscriptions)" : "the Google Play app (Payments & subscriptions)";
                return reponse({ erreur: "This subscription was bought in the app: cancel it in " + ou + "." }, 409, origine);
            }
            if (!idClient) return reponse({ erreur: "You don't have a subscription to cancel." }, 404, origine);
            let portail;
            try {
                portail = await appelStripe(cleStripe, "billing_portal/sessions", parametresPortailResiliation({
                    idClient,
                    abonnement: abonnement && abonnement.source === "stripe" ? abonnement.reference : null,
                    retour: retour + "/" + demande.page,
                }));
            } catch (_erreur) {
                // L'abonnement n'est plus résiliable (déjà annulé…) : le portail habituel.
                portail = await appelStripe(cleStripe, "billing_portal/sessions", parametresPortailResiliation({ idClient, retour: retour + "/" + demande.page }));
            }
            console.log("Paiement : résiliation ouverte");
            return reponse({ ok: true, url: portail.url }, 200, origine);
        }

        // Déjà Premium : pas de deuxième abonnement par erreur. Pendant l'essai gratuit (version 41,
        // migration 014), on peut s'abonner : l'abonnement remplace l'essai.
        if (OFFRES_STRIPE[demande.offre].type === "abonnement") {
            const { data: etat } = await admin.rpc("etat_credits_pour", { uid: personne.id });
            if (etat && etat.premiumJusquAu && !etat.essai) {
                return reponse({ erreur: "You're already Premium. You can manage your subscription instead.", dejaPremium: true }, 409, origine);
            }
        }

        if (!idClient) {
            const client = await appelStripe(cleStripe, "customers", [
                ["email", personne.email || ""],
                ["metadata[user_id]", personne.id],
            ]);
            idClient = client.id;
            await admin.from("stripe_clients").insert({ user_id: personne.id, customer_id: idClient });
        }

        // 4. La page de paiement.
        const session = await appelStripe(cleStripe, "checkout/sessions", parametresSessionPaiement({
            offre: demande.offre,
            prix: prix.prix[demande.offre],
            idPersonne: personne.id,
            idClient,
            origine: retour,
            page: demande.page,
            gestionStripe: Deno.env.get("STRIPE_GESTION") !== "non",
            taxeAuto: Deno.env.get("STRIPE_TAXE_AUTO") === "oui",
        }));
        console.log("Paiement : page ouverte", demande.offre);
        return reponse({ ok: true, url: session.url }, 200, origine);
    } catch (_erreur) {
        return reponse({ erreur: "The payment page couldn't open. Please try again." }, 502, origine);
    }
}

export default { fetch: gererRequete };

// ============================================================
// Edge Function « paiement-stripe » : ouvre la page de paiement Stripe (Checkout),
// ou l'espace où l'on gère son abonnement (Customer Portal).
//
// Fichier fabriqué par scripts/creer-fonctions-paiement.js à partir de source.ts :
//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie
//    des règles (paiement-regles.js). Ne pas le modifier à la main.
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

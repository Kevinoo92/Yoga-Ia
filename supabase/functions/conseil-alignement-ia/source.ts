// ============================================================
// Edge Function « conseil-alignement-ia » : un bilan d'alignement par Claude (V17).
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonction-ia.js », qui ajoute ici une copie
//    exacte des règles (ia-alignement-regles.js) et les règles des postures (donnees.js).
//
// Ce que la fonction reçoit : UNIQUEMENT des nombres (les angles du corps mesurés
// pendant quelques secondes à la caméra) et l'identifiant de la posture.
// Jamais d'image : la vidéo ne quitte jamais l'appareil.
//
// Le chemin d'une demande :
// 1. on vérifie que la personne est connectée (son jeton) ;
// 2. on vérifie les nombres et la limite du jour (table ia_utilisations, type « alignement ») ;
// 3. on demande à Claude un bilan, dans une forme imposée (schéma JSON) ;
// 4. on revérifie la réponse ; 5. on compte l'utilisation (sans rien garder d'autre).
//
// Le secret ANTHROPIC_API_KEY est le même que pour « creer-flow-ia ».
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";

// @@REGLES@@

// @@POSTURES@@

// Sonnet 5.5, effort « low » : rapide et peu coûteux pour un court bilan.
const MODELE = "claude-sonnet-5-5";

const ORIGINES_AUTORISEES = [
    "https://yoga-ia-yvkl.netlify.app",
    "https://yogavela.app",      // le nom de domaine (acheté le 27 décembre 2026)
    "https://www.yogavela.app",
    "http://localhost:3000",
    "capacitor://localhost", // l'appli iPhone
    "https://localhost",     // l'appli Android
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

// Demande le bilan à Claude. Renvoie l'objet JSON de la réponse, ou une erreur claire.
async function demanderAClaude(claude: Anthropic, texteDemande: string): Promise<{ ok: boolean; reponse?: any; erreur?: string }> {
    const message = await claude.beta.messages.create({
        model: MODELE,
        max_tokens: 4000,
        // Si les filtres de sécurité de Claude refusent, Anthropic réessaie
        // automatiquement avec le modèle de secours recommandé.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
            effort: "low",
            format: { type: "json_schema", schema: schemaConseilAlignementIA() },
        },
        system: consigneAlignementIA(),
        messages: [{ role: "user", content: texteDemande }],
    });
    if (message.stop_reason === "refusal") {
        return { ok: false, erreur: "The AI can't help with this check. Please try again." };
    }
    if (message.stop_reason === "max_tokens") {
        return { ok: false, erreur: "The AI's answer was too long. Please try again." };
    }
    const texte = message.content.filter((bloc: any) => bloc.type === "text").map((bloc: any) => bloc.text).join("");
    try {
        return { ok: true, reponse: JSON.parse(texte) };
    } catch (_erreur) {
        return { ok: false, erreur: "The AI's answer couldn't be read. Please try again." };
    }
}

async function gererRequete(requete: Request): Promise<Response> {
    const origine = requete.headers.get("Origin");
    if (requete.method === "OPTIONS") return new Response("ok", { headers: entetesCors(origine) });
    if (requete.method !== "POST") return reponse({ erreur: "Use POST." }, 405, origine);

    const cleSecrete = lireCleSecrete();
    const adresse = Deno.env.get("SUPABASE_URL");
    const cleIA = Deno.env.get("ANTHROPIC_API_KEY");
    if (!cleSecrete || !adresse || !cleIA) {
        // On dit QUEL réglage manque (jamais sa valeur) : c'est plus facile à corriger.
        const manquant = !cleIA ? "ANTHROPIC_API_KEY" : !cleSecrete ? "SUPABASE_SECRET_KEYS" : "SUPABASE_URL";
        console.log("IA alignement : secret manquant", manquant);
        return reponse({ erreur: "The AI isn't set up on the server yet (missing secret: " + manquant + ")." }, 500, origine);
    }
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 1. Qui demande ?
    const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
    if (!jeton || erreurJeton || !donnees.user) return reponse({ erreur: "Log in to get AI feedback." }, 401, origine);
    const idPersonne = donnees.user.id;

    // 2. Les nombres, et la limite du jour.
    let corps: any = {};
    try {
        corps = await requete.json();
    } catch (_erreur) {
        // corps vide : la vérification ci-dessous répondra
    }
    // Version 35 : une posture, ou tout un « Alignment Check-up » (1 à 4 postures, un seul bilan).
    const circuit = corps && corps.circuit !== undefined ? validerCircuitIA(corps, POSTURES_ALIGNEMENT_IA) : null;
    const demande: any = circuit || validerResumeIA(corps, POSTURES_ALIGNEMENT_IA);
    if (!demande.ok) return reponse({ erreur: demande.erreur }, 400, origine);
    const texteDemande = circuit ? messageCircuitIA(demande.etapes)
        : messageAlignementIA(demande.posture, demande.resume, demande.tendances);

    // Les crédits (version 22, migration 007) : Premium = illimité.
    const { data: etatCredits, error: erreurCredits } = await admin.rpc("etat_credits_pour", { uid: idPersonne });
    if (erreurCredits) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
    const premium = Boolean(etatCredits && etatCredits.premiumJusquAu);
    const soldeAvant = Number((etatCredits && etatCredits.solde) || 0);

    // Le bilan d'un Alignment Check-up est compris dans ses 5 crédits : un seul par check-up
    // payé. C'est le serveur qui le vérifie (migration 012), jamais l'appli.
    if (circuit && !premium) {
        const dernier = (table: string, colonne: string) => admin.from(table).select("created_at")
            .eq("user_id", idPersonne).eq(colonne, "circuit").order("created_at", { ascending: false }).limit(1);
        const [paiements, bilans] = await Promise.all([dernier("credits_mouvements", "raison"), dernier("ia_utilisations", "type")]);
        if (paiements.error || bilans.error) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
        const compris = bilanCircuitCompris({
            premium, dernierPaiement: paiements.data?.[0]?.created_at, dernierBilan: bilans.data?.[0]?.created_at,
        });
        if (!compris) return reponse({ erreur: "The AI summary comes with a check-up, once each. Start a new check-up to get another one." }, 403, origine);
    }

    // La limite du jour (pas pour un check-up déjà payé).
    const typesComptes = ["alignement", "circuit"];
    let dejaUtilisees = 0;
    if (!circuit || premium) {
        const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
        const { count, error: erreurCompte } = await admin.from("ia_utilisations")
            .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).in("type", premium ? typesComptes : ["alignement"]).gte("created_at", depuis);
        if (erreurCompte) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
        dejaUtilisees = count || 0;
        if (dejaUtilisees >= LIMITES_ALIGNEMENT_IA.PAR_JOUR) {
            return reponse({ erreur: "You've used your " + LIMITES_ALIGNEMENT_IA.PAR_JOUR + " AI checks for today. Come back tomorrow!", restants: 0 }, 429, origine);
        }
    }
    // Un bilan seul : il faut au moins 3 crédits, dépensés seulement après une réponse réussie.
    if (!circuit && !premium && soldeAvant < 3) {
        return reponse({ erreur: "AI feedback costs 3 credits, and you have " + soldeAvant + ".", credits: true, solde: soldeAvant }, 402, origine);
    }
    // Premium : un plafond d'utilisation raisonnable sur 30 jours.
    if (premium) {
        const depuis30 = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
        const { count: duMois } = await admin.from("ia_utilisations")
            .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).in("type", typesComptes).gte("created_at", depuis30);
        if ((duMois || 0) >= LIMITES_ALIGNEMENT_IA.PREMIUM_PAR_MOIS) {
            return reponse({ erreur: "You've reached the fair-use limit of " + LIMITES_ALIGNEMENT_IA.PREMIUM_PAR_MOIS +
                " AI checks in 30 days. It resets as the days go by: thank you for practising so much!", restants: 0 }, 429, origine);
        }
    }

    // 3. et 4. Claude, puis la vérification de sa réponse.
    try {
        const claude = new Anthropic({ apiKey: cleIA });
        const resultat = await demanderAClaude(claude, texteDemande);
        if (!resultat.ok) return reponse({ erreur: resultat.erreur }, 502, origine);
        const verifie = validerConseilAlignementIA(resultat.reponse);
        if (!verifie.ok) return reponse({ erreur: verifie.erreur }, 502, origine);

        // 5. On compte ce bilan (rien d'autre n'est gardé).
        await admin.from("ia_utilisations").insert({ user_id: idPersonne, type: circuit ? "circuit" : "alignement" });
        // Le bilan d'un check-up est déjà payé : on ne dépense que pour un bilan seul.
        const { data: depense } = circuit ? { data: null } : await admin.rpc("depenser_credits_pour", { uid: idPersonne, action: "bilan-ia" });
        console.log("bilan IA", JSON.stringify({ posture: circuit ? "circuit" : demande.posture.id, points: verifie.conseil.points.length }));
        return reponse({
            ok: true,
            conseil: verifie.conseil,
            restants: circuit && !premium ? null : LIMITES_ALIGNEMENT_IA.PAR_JOUR - dejaUtilisees - 1,
            solde: depense && typeof depense.solde === "number" ? depense.solde : null,
        }, 200, origine);
    } catch (erreur) {
        if (erreur instanceof Anthropic.RateLimitError) {
            console.log("IA alignement : limite d'Anthropic atteinte");
            return reponse({ erreur: "The AI is very busy right now. Please try again in a minute." }, 503, origine);
        }
        if (erreur instanceof Anthropic.AuthenticationError || erreur instanceof Anthropic.PermissionDeniedError) {
            console.log("IA alignement : clé refusée par Anthropic");
            return reponse({ erreur: "The AI isn't set up correctly on the server." }, 500, origine);
        }
        if (erreur instanceof Anthropic.APIError) {
            console.log("IA alignement : erreur d'Anthropic", erreur.status);
            return reponse({ erreur: "The AI couldn't answer. Please try again." }, 502, origine);
        }
        console.log("IA alignement : erreur inattendue");
        return reponse({ erreur: "Something went wrong with the AI. Please try again." }, 500, origine);
    }
}

export default { fetch: gererRequete };

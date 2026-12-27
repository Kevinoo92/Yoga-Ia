// ============================================================
// Edge Function « creer-flow-ia » : crée un flow avec Claude (l'IA d'Anthropic).
//
// ⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par
//    « node scripts/creer-fonction-ia.js », qui ajoute ici une copie
//    exacte des règles (ia-regles.js) et la liste des postures (donnees.js).
//
// Le chemin d'une demande :
// 1. on vérifie que la personne est connectée (son jeton) ;
// 2. on vérifie sa demande et sa limite du jour (table ia_utilisations) ;
// 3. on demande à Claude un flow, dans une forme imposée (schéma JSON) ;
// 4. on revérifie la réponse (postures connues, niveau, durées) ;
// 5. on compte l'utilisation, et on renvoie le flow à l'appli.
//
// Le secret ANTHROPIC_API_KEY est rangé dans Supabase → Edge Functions →
// Secrets : il n'est jamais dans le dépôt, ni dans le navigateur.
// ============================================================

import { createClient } from "npm:@supabase/supabase-js@2.95.0";
import Anthropic from "npm:@anthropic-ai/sdk@1.17.0";

// @@REGLES@@

// @@POSTURES@@

// Sonnet 5.5 : rapide et deux fois moins cher qu'Opus, largement assez pour choisir
// et ordonner des postures dans une liste fermée.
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

// Demande un flow à Claude. Renvoie l'objet JSON de la réponse, ou une erreur claire.
async function demanderAClaude(claude: Anthropic, demande: any): Promise<{ ok: boolean; reponse?: any; erreur?: string }> {
    const ids = POSTURES_IA.map((p: any) => p.id);
    const message = await claude.beta.messages.create({
        model: MODELE,
        max_tokens: 16000,
        // Si les filtres de sécurité de Claude refusent, Anthropic réessaie
        // automatiquement avec le modèle de secours recommandé.
        betas: ["server-side-fallback-2026-07-01"],
        fallbacks: "default",
        output_config: {
            // « low » : l'IA réfléchit peu, donc répond plus vite (la tâche est simple).
            effort: "low",
            format: { type: "json_schema", schema: schemaFlowIA(ids) },
        },
        // Le catalogue (le gros du texte) est toujours le même : Anthropic le garde
        // en cache quelques minutes, et le relire coûte alors environ 10 fois moins.
        system: [
            { type: "text", text: consigneSystemeIA() },
            { type: "text", text: catalogueSystemeIA(catalogueIA(POSTURES_IA)), cache_control: { type: "ephemeral" } },
        ],
        messages: [{ role: "user", content: messageUtilisateurIA(demande) }],
    });
    if (message.stop_reason === "refusal") {
        return { ok: false, erreur: "The AI can't help with this request. Try describing the flow you'd like (time, focus, level)." };
    }
    if (message.stop_reason === "max_tokens") {
        return { ok: false, erreur: "The AI's answer was too long. Try a shorter flow." };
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
        console.log("IA : secret manquant", manquant);
        return reponse({ erreur: "The AI isn't set up on the server yet (missing secret: " + manquant + ")." }, 500, origine);
    }
    const admin = createClient(adresse, cleSecrete, { auth: { persistSession: false, autoRefreshToken: false } });

    // 1. Qui demande ?
    const jeton = (requete.headers.get("Authorization") || "").replace(/^Bearer\s+/i, "");
    const { data: donnees, error: erreurJeton } = await admin.auth.getUser(jeton);
    if (!jeton || erreurJeton || !donnees.user) return reponse({ erreur: "Log in to create flows with AI." }, 401, origine);
    const idPersonne = donnees.user.id;

    // 2. La demande, et la limite du jour.
    let corps: any = {};
    try {
        corps = await requete.json();
    } catch (_erreur) {
        // corps vide : la vérification ci-dessous répondra
    }
    const demande = validerDemandeIA(corps);
    if (!demande.ok) return reponse({ erreur: demande.erreur }, 400, origine);

    const depuis = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
    const { count, error: erreurCompte } = await admin.from("ia_utilisations")
        .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).eq("type", "flow").gte("created_at", depuis);
    if (erreurCompte) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
    const dejaUtilisees = count || 0;
    if (dejaUtilisees >= LIMITES_IA.CREATIONS_PAR_JOUR) {
        return reponse({ erreur: "You've used your " + LIMITES_IA.CREATIONS_PAR_JOUR + " AI flows for today. Come back tomorrow!", restants: 0 }, 429, origine);
    }

    // Les crédits (version 22, migration 007) : Premium = illimité ; sinon il faut
    // au moins 2 crédits. Ils ne sont dépensés qu'après une réponse réussie.
    const { data: etatCredits, error: erreurCredits } = await admin.rpc("etat_credits_pour", { uid: idPersonne });
    if (erreurCredits) return reponse({ erreur: "Something went wrong. Please try again." }, 500, origine);
    const premium = Boolean(etatCredits && etatCredits.premiumJusquAu);
    const soldeAvant = Number((etatCredits && etatCredits.solde) || 0);
    if (!premium && soldeAvant < 2) {
        return reponse({ erreur: "An AI flow costs 2 credits, and you have " + soldeAvant + ".", credits: true, solde: soldeAvant }, 402, origine);
    }
    // Premium : un plafond d'utilisation raisonnable sur 30 jours (voir plafondPremiumAtteint).
    if (premium) {
        const depuis30 = new Date(Date.now() - 30 * 24 * 3600 * 1000).toISOString();
        const { count: duMois } = await admin.from("ia_utilisations")
            .select("id", { count: "exact", head: true }).eq("user_id", idPersonne).eq("type", "flow").gte("created_at", depuis30);
        if (plafondPremiumAtteint(duMois || 0, LIMITES_IA.PREMIUM_PAR_MOIS)) {
            return reponse({ erreur: messagePlafondPremium(LIMITES_IA.PREMIUM_PAR_MOIS, "AI flows"), restants: 0 }, 429, origine);
        }
    }

    // 3. et 4. Claude, puis la vérification de sa réponse.
    try {
        const claude = new Anthropic({ apiKey: cleIA });
        const resultat = await demanderAClaude(claude, demande);
        if (!resultat.ok) return reponse({ erreur: resultat.erreur }, 502, origine);
        const verifie = validerFlowIA(resultat.reponse, POSTURES_IA, demande.niveau);
        if (!verifie.ok) return reponse({ erreur: verifie.erreur }, 502, origine);

        // 5. On compte cette création (sans garder le texte de la demande).
        await admin.from("ia_utilisations").insert({ user_id: idPersonne, type: "flow" });
        const { data: depense } = await admin.rpc("depenser_credits_pour", { uid: idPersonne, action: "flow-ia" });
        console.log("flow IA créé", JSON.stringify({ etapes: verifie.flow.etapes.length, corrections: verifie.corrections }));
        return reponse({
            ok: true,
            flow: verifie.flow,
            conseils: verifie.conseils,
            restants: LIMITES_IA.CREATIONS_PAR_JOUR - dejaUtilisees - 1,
            solde: depense && typeof depense.solde === "number" ? depense.solde : null,
        }, 200, origine);
    } catch (erreur) {
        // Pas de détail dans le journal : il pourrait contenir la demande de la personne.
        if (erreur instanceof Anthropic.RateLimitError) {
            console.log("IA : limite d'Anthropic atteinte");
            return reponse({ erreur: "The AI is very busy right now. Please try again in a minute." }, 503, origine);
        }
        if (erreur instanceof Anthropic.AuthenticationError || erreur instanceof Anthropic.PermissionDeniedError) {
            console.log("IA : clé refusée par Anthropic");
            return reponse({ erreur: "The AI isn't set up correctly on the server." }, 500, origine);
        }
        if (erreur instanceof Anthropic.APIError) {
            console.log("IA : erreur d'Anthropic", erreur.status);
            return reponse({ erreur: "The AI couldn't answer. Please try again." }, 502, origine);
        }
        console.log("IA : erreur inattendue");
        return reponse({ erreur: "Something went wrong with the AI. Please try again." }, 500, origine);
    }
}

export default { fetch: gererRequete };

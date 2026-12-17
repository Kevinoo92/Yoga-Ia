// Les réglages de YogaVela qui dépendent de l'endroit où elle tourne.
//
// La clé « publishable » de Supabase est faite pour être publique : elle est
// dans le code de toutes les pages, et c'est la sécurité « RLS » de la base
// (voir supabase/migrations/001_init.sql) qui protège les données.
// ⚠️ Ne jamais mettre ici (ni nulle part dans le dépôt) une clé « secret »
// ou « service_role » : elle donne tous les droits sur la base.

const SUPABASE_URL = "https://hrtwlgufvdohsswjlmje.supabase.co";
const SUPABASE_CLE_PUBLIQUE = "sb_publishable_-zcP9PgUT3NHQOO_Svu3Uw_5jTVzOnW";

// Sommes-nous dans l'appli iPhone / Android (Capacitor), ou sur le site ?
// window.pontAppli n'existe que dans l'appli (voir appli/pont/pont-appli.js).
function dansAppli() {
    return Boolean(window.pontAppli);
}

// Les clés PUBLIQUES de RevenueCat (achats dans l'appli), à coller ici quand le compte
// existera : « appl_… » pour l'iPhone, « goog_… » pour Android. Vides : rien n'est en vente.
// ⚠️ Jamais la clé secrète (« sk_… ») : elle ne va nulle part dans le dépôt.
const CLES_REVENUECAT = { ios: "", android: "" };

// L'adresse du site. Dans l'appli, les liens reçus par email s'ouvrent dans le navigateur
// du téléphone : c'est donc sur le site qu'ils doivent mener.
const ADRESSE_SITE = "https://yoga-ia-yvkl.netlify.app/";

// L'adresse où renvoyer la personne après un email de Supabase (confirmation
// du compte, nouveau mot de passe). On la calcule à partir de la page actuelle :
// elle marche donc en local (localhost:3000) et sur Netlify. Dans l'appli : le site.
const ADRESSE_RETOUR = dansAppli() ? ADRESSE_SITE : window.location.origin + window.location.pathname.replace(/[^/]*$/, "");

// La clé publique « VAPID » des notifications (rappels de pratique). Elle est
// publique par conception : le navigateur s'en sert pour vérifier que les
// notifications viennent bien de YogaVela. Sa jumelle, la clé PRIVÉE, est rangée
// uniquement dans Supabase (Edge Functions → Secrets), jamais dans le dépôt.
const CLE_PUBLIQUE_NOTIFICATIONS = "BN2U7-4qZYInbcJ5U1GxKeyQokNUZRNdGyYjBwWMSumsGub9IV0rPlV0ZdexRRGIAaNWR-H9esWn9-8firyX0vQ";

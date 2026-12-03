// Les réglages de Yogia qui dépendent de l'endroit où elle tourne.
//
// La clé « publishable » de Supabase est faite pour être publique : elle est
// dans le code de toutes les pages, et c'est la sécurité « RLS » de la base
// (voir supabase/migrations/001_init.sql) qui protège les données.
// ⚠️ Ne jamais mettre ici (ni nulle part dans le dépôt) une clé « secret »
// ou « service_role » : elle donne tous les droits sur la base.

const SUPABASE_URL = "https://hrtwlgufvdohsswjlmje.supabase.co";
const SUPABASE_CLE_PUBLIQUE = "sb_publishable_-zcP9PgUT3NHQOO_Svu3Uw_5jTVzOnW";

// L'adresse où renvoyer la personne après un email de Supabase (confirmation
// du compte, nouveau mot de passe). On la calcule à partir de la page actuelle :
// elle marche donc en local (localhost:3000), sur Netlify, et plus tard dans
// l'appli iPhone (Capacitor), où on pourra la remplacer par une adresse fixe.
const ADRESSE_RETOUR = window.location.origin + window.location.pathname.replace(/[^/]*$/, "");

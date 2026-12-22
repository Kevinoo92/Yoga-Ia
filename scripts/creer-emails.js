// Fabrique les emails de Supabase (confirmation du compte, nouveau mot de passe…) aux couleurs
// de YogaVela (version 40), dans supabase/emails/. Rien n'est envoyé ni mis en ligne : Kevin colle
// chaque fichier dans Supabase (Authentication → Emails → Templates), avec l'objet donné dans
// supabase/emails/LISEZ-MOI.md.
//
// Lancement (seulement si on change un texte) : node scripts/creer-emails.js
//
// Pourquoi des couleurs écrites « en dur » ici, alors que la règle de l'appli est de passer par
// les variables de style.css ? Les applis d'emails (Gmail, Outlook…) ne lisent pas les variables
// CSS ni les feuilles de style : tout doit être écrit dans chaque balise (« inline »), avec des
// tableaux. Ce sont les mêmes valeurs que le :root de style.css.

const fs = require("fs");
const path = require("path");

const COULEURS = {
    fond: "#f3f7f8",
    carte: "#ffffff",
    texte: "#1f3437",
    texteDoux: "#4d6467",   // contraste 6,3:1 sur blanc
    accent: "#2f6f73",      // blanc dessus : 5,8:1
    accentProfond: "#265a6b",
    peche: "#e8b4a0",
    bordure: "#d9e4e6",
};

// Les crédits de bienvenue, lus dans credits.js pour ne jamais annoncer un ancien nombre.
const CREDITS_BIENVENUE = Number(fs.readFileSync(path.join(__dirname, "..", "credits.js"), "utf8").match(/const CREDITS_BIENVENUE = (\d+)/)[1]);

// Les emails : le nom du fichier, l'objet, le titre, le texte, le bouton et la note du bas.
// {{ .ConfirmationURL }}, {{ .Token }}, {{ .Email }} et {{ .NewEmail }} sont remplacés par Supabase.
const EMAILS = [
    {
        fichier: "confirmer-inscription.html",
        modele: "Confirm sign up",
        objet: "Welcome to YogaVela: confirm your email",
        titre: "Welcome to YogaVela",
        texte: ["Thank you for joining us. One last step: confirm your email address to open your account.",
            "Your " + CREDITS_BIENVENUE + " welcome credits are waiting for you."],
        bouton: "Confirm my email",
        note: "If you didn't create a YogaVela account, you can ignore this email: nothing will happen.",
    },
    {
        fichier: "nouveau-mot-de-passe.html",
        modele: "Reset password",
        objet: "Choose a new YogaVela password",
        titre: "A new password",
        texte: ["Someone (we hope you) asked to change the password of your YogaVela account.",
            "Tap the button to choose a new one. The link works once, for one hour."],
        bouton: "Choose a new password",
        note: "If you didn't ask for this, ignore this email: your password stays the same.",
    },
    {
        fichier: "lien-de-connexion.html",
        modele: "Magic link",
        objet: "Your YogaVela login link",
        titre: "Your login link",
        texte: ["Tap the button to log in to YogaVela. The link works once, for one hour."],
        bouton: "Log in to YogaVela",
        note: "If you didn't ask for this link, you can ignore this email.",
    },
    {
        fichier: "changer-email.html",
        modele: "Change email address",
        objet: "Confirm your new email address",
        titre: "Confirm your new email",
        texte: ["You asked to change the email of your YogaVela account from {{ .Email }} to {{ .NewEmail }}.",
            "Tap the button to confirm."],
        bouton: "Confirm the change",
        note: "If you didn't ask for this, don't tap the button, and write to us.",
    },
    {
        fichier: "invitation.html",
        modele: "Invite user",
        objet: "You're invited to YogaVela",
        titre: "You're invited",
        texte: ["You've been invited to try YogaVela: guided flows, 247 poses and a camera coach that checks your alignment.",
            "Tap the button to create your account."],
        bouton: "Accept the invitation",
        note: "If you don't know why you received this, you can ignore it.",
    },
    {
        fichier: "code-de-verification.html",
        modele: "Reauthentication",
        objet: "Your YogaVela verification code",
        titre: "Your verification code",
        texte: ["Enter this code in YogaVela to confirm it's really you:"],
        code: true,
        note: "Never share this code. If you didn't ask for it, change your password.",
    },
];

// Le petit logo dessiné en texte : un rond bleu-vert avec un lotus (les images d'un email sont
// souvent bloquées, et le site n'est pas encore public).
function entete() {
    return `<tr><td style="padding:28px 32px 8px;text-align:center;">
        <table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
            <td style="width:44px;height:44px;border-radius:22px;background:${COULEURS.accent};text-align:center;vertical-align:middle;font-size:22px;line-height:44px;">🪷</td>
            <td style="padding-left:12px;font-size:24px;font-weight:700;color:${COULEURS.accent};">YogaVela</td>
        </tr></table>
    </td></tr>`;
}

function bouton(texte) {
    return `<tr><td style="padding:12px 32px 8px;text-align:center;">
        <a href="{{ .ConfirmationURL }}" style="display:inline-block;padding:14px 28px;border-radius:999px;background:${COULEURS.accent};background-image:linear-gradient(${COULEURS.accent},${COULEURS.accentProfond});color:#ffffff;font-size:16px;font-weight:700;text-decoration:none;">${texte}</a>
    </td></tr>
    <tr><td style="padding:12px 32px 0;font-size:13px;line-height:1.5;color:${COULEURS.texteDoux};text-align:center;">
        Button not working? Copy this link into your browser:<br>
        <a href="{{ .ConfirmationURL }}" style="color:${COULEURS.accent};word-break:break-all;">{{ .ConfirmationURL }}</a>
    </td></tr>`;
}

function code() {
    return `<tr><td style="padding:8px 32px;text-align:center;">
        <span style="display:inline-block;padding:14px 24px;border-radius:14px;background:${COULEURS.fond};border:1px solid ${COULEURS.bordure};font-size:30px;font-weight:700;letter-spacing:6px;color:${COULEURS.texte};">{{ .Token }}</span>
    </td></tr>`;
}

function fabriquer(email) {
    const paragraphes = email.texte.map((t) =>
        `<p style="margin:0 0 14px;font-size:16px;line-height:1.55;color:${COULEURS.texte};">${t}</p>`).join("\n            ");
    return `<!DOCTYPE html>
<!-- Email Supabase « ${email.modele} » de YogaVela. Objet : ${email.objet}
     Fabriqué par scripts/creer-emails.js : modifier le script, pas ce fichier. -->
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light">
<title>${email.objet}</title>
</head>
<body style="margin:0;padding:0;background:${COULEURS.fond};font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${COULEURS.fond};">
<tr><td style="padding:24px 12px;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;margin:0 auto;background:${COULEURS.carte};border:1px solid ${COULEURS.bordure};border-radius:20px;border-top:6px solid ${COULEURS.peche};">
        ${entete()}
        <tr><td style="padding:8px 32px 4px;text-align:center;">
            <h1 style="margin:0 0 16px;font-size:24px;line-height:1.25;color:${COULEURS.texte};">${email.titre}</h1>
            ${paragraphes}
        </td></tr>
        ${email.code ? code() : bouton(email.bouton)}
        <tr><td style="padding:20px 32px 28px;">
            <p style="margin:0;padding-top:16px;border-top:1px solid ${COULEURS.bordure};font-size:13px;line-height:1.5;color:${COULEURS.texteDoux};text-align:center;">${email.note}</p>
        </td></tr>
    </table>
    <p style="max-width:520px;margin:16px auto 0;font-size:12px;line-height:1.5;color:${COULEURS.texteDoux};text-align:center;">
        YogaVela · Yoga that sees your alignment<br>Breathe in, breathe out. 🌊
    </p>
</td></tr>
</table>
</body>
</html>
`;
}

const dossier = path.join(__dirname, "..", "supabase", "emails");
fs.mkdirSync(dossier, { recursive: true });
for (const email of EMAILS) fs.writeFileSync(path.join(dossier, email.fichier), fabriquer(email));

// Le tableau des objets, pour le mode d'emploi
console.log(EMAILS.map((e) => e.modele + " → " + e.fichier + " · objet : " + e.objet).join("\n"));
module.exports = { EMAILS };

# Les emails de YogaVela (Supabase)

Fabriqués par `node scripts/creer-emails.js` (version 40) : pour changer un texte, modifier le script puis le relancer.
Rien n'est en ligne tant que tu ne les as pas collés dans Supabase.

## Les coller dans Supabase (5 minutes)

⚠️ **D'abord un service d'emails (SMTP).** Supabase n'autorise à modifier les emails que si tu utilises ton propre service d'envoi (page Emails → « Set up custom SMTP to edit templates »). Il faut donc d'abord brancher Resend (ou un autre), avec ton domaine : c'est aussi ce qui lèvera la limite de quelques emails par heure. Ensuite :

Supabase → ton projet → **Authentication** → **Emails** → onglet **Templates**. Pour chaque modèle du tableau :

1. Clique sur le modèle (par exemple « Confirm sign up »).
2. Remplace le **Subject** par l'objet du tableau.
3. Dans **Message body** (onglet « Source »), efface tout et colle le contenu du fichier.
4. **Save changes**.

| Modèle Supabase | Fichier | Objet (Subject) |
|---|---|---|
| Confirm sign up | `confirmer-inscription.html` | Welcome to YogaVela: confirm your email |
| Reset password | `nouveau-mot-de-passe.html` | Choose a new YogaVela password |
| Magic link | `lien-de-connexion.html` | Your YogaVela login link |
| Change email address | `changer-email.html` | Confirm your new email address |
| Invite user | `invitation.html` | You're invited to YogaVela |
| Reauthentication | `code-de-verification.html` | Your YogaVela verification code |

L'appli n'utilise aujourd'hui que les deux premiers ; les autres sont prêts au cas où.

## Bon à savoir

- Les `{{ .ConfirmationURL }}`, `{{ .Token }}`, `{{ .Email }}` et `{{ .NewEmail }}` sont remplacés par Supabase : ne pas les modifier.
- Le logo est dessiné en texte (un rond et 🪷) : les images sont souvent bloquées dans les emails, et le site n'est pas encore public.
- Les couleurs sont écrites dans chaque balise, car les applis d'emails ignorent les feuilles de style.
- Avec l'envoi par défaut de Supabase, l'expéditeur reste celui de Supabase et les envois sont limités à quelques-uns par heure. Avec Resend (avant le lancement), tu pourras choisir l'expéditeur, par exemple « YogaVela <hello@ton-domaine> ».
- Pour les essayer : crée un compte de test avec une de tes adresses, ou utilise « Forgot password? ».

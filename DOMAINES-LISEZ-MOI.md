# Les noms de domaine de YogaVela

Achetés chez OVH le 27 décembre 2026 : **yogavela.app** (l'adresse principale) et
**yogavela.fr** (protège le nom en France, renvoie vers yogavela.app). Renouvellement
automatique, environ 26 € par an pour les deux.

Rien n'est fait tant que Kevin ne le décide pas : le site reste sur
`https://yoga-ia-yvkl.netlify.app` jusqu'au jour du passage. Ce qui est déjà prêt dans le code :

- les 5 Edge Functions acceptent déjà `https://yogavela.app` et `https://www.yogavela.app`
  (liste `ORIGINES_AUTORISEES`) ; il faudra les **redéployer** (voir l'étape 6) ;
- `netlify.toml` renvoie déjà `yogavela.fr` et `www.yogavela.fr` vers `yogavela.app` ;
- l'image des liens partagés suit toute seule l'adresse du site (`scripts/construire.js`).

⚠️ Une règle pour tout ce qui suit : chez OVH, on **ajoute** des lignes dans la « Zone DNS »,
on ne supprime jamais les lignes `MX` (ce sont elles qui livrent les emails de la boîte
Zimbra). Avant chaque modification, faire une capture de la zone telle qu'elle est.

## 1. Relier yogavela.app au site (Netlify)

1. Netlify → le site → **Domain management** → **Add a domain** → `yogavela.app`.
   Netlify propose « Netlify DNS » : choisir plutôt de garder le DNS chez OVH
   (« external DNS ») : plus simple, la boîte mail OVH continue de marcher.
2. Netlify affiche les lignes à créer. D'habitude :
   - `yogavela.app` (le domaine nu, « @ ») : une ligne **A** vers l'adresse IP donnée par Netlify ;
   - `www` : une ligne **CNAME** vers `yoga-ia-yvkl.netlify.app`.

   **Recopier les valeurs que Netlify affiche**, pas celles d'un guide : elles peuvent changer.
3. OVH → Noms de domaine → yogavela.app → **Zone DNS** → « Ajouter une entrée » pour chaque
   ligne. S'il existe déjà une ligne A pour « @ » (la page d'attente d'OVH), la **modifier**.
4. Attendre (de quelques minutes à quelques heures). Netlify crée tout seul le certificat
   HTTPS (Let's Encrypt). Un .app ne s'ouvre **qu'en https** : c'est normal tant que le
   certificat n'est pas prêt.
5. Netlify → Domain management : mettre `yogavela.app` en **Primary domain**. L'ancienne
   adresse netlify.app renvoie alors vers la nouvelle.

## 2. Relier yogavela.fr (le renvoi)

1. Netlify → **Add a domain alias** → `yogavela.fr`, puis `www.yogavela.fr`.
2. OVH → yogavela.fr → Zone DNS : les mêmes lignes A et CNAME qu'à l'étape 1.
3. Le renvoi vers yogavela.app est déjà écrit dans `netlify.toml`.

## 3. La boîte mail contact@yogavela.app (Zimbra, incluse)

1. OVH → **Emails** (ou « Web Cloud » → Emails) → yogavela.app → créer le compte `contact`.
   Mot de passe : choisi par Kevin, rangé dans son gestionnaire de mots de passe.
2. Lire les emails sur le webmail d'OVH, ou les ajouter à l'appli Mail de l'iPhone / du Mac
   (OVH donne les réglages IMAP).
3. Ensuite seulement, demander à Claude de remplacer `karmaandco@gmail.com` par
   `contact@yogavela.app` dans l'appli (`EMAIL_CONTACT`, aide, Privacy, Terms, mentions
   légales, fiches des magasins, emails de Supabase).

## 4. Resend (les emails automatiques de l'appli)

Supabase n'envoie par défaut qu'à l'équipe, 2 emails par heure : Resend les livre à tout le monde
(gratuit jusqu'à 3 000 par mois).

1. Créer le compte Resend (Kevin, avec l'email de YogaVela).
2. Resend → **Domains** → Add → un sous-domaine, par exemple `mail.yogavela.app` (conseillé
   par Resend : la réputation des envois reste séparée de la boîte contact@).
3. Resend affiche 3 ou 4 lignes (TXT pour SPF et DKIM, MX pour les retours) : les ajouter dans
   la Zone DNS de yogavela.app chez OVH, **sans toucher aux MX de la boîte Zimbra** (ceux de
   Resend sont sur le sous-domaine `mail`). Puis « Verify » dans Resend.
4. Resend → **API Keys** → créer une clé « Sending access ». Kevin la colle **directement** dans
   Supabase (étape 5), jamais dans un message ni dans le dépôt.

## 5. Supabase

1. **Authentication → Emails → SMTP Settings** : activer « Custom SMTP ».
   Hôte `smtp.resend.com`, port `465`, utilisateur `resend`, mot de passe = la clé Resend,
   expéditeur `no-reply@mail.yogavela.app`, nom « YogaVela ».
2. **Authentication → URL Configuration** :
   - Site URL : `https://yogavela.app` ;
   - Redirect URLs : ajouter `https://yogavela.app/**` (garder l'ancienne adresse quelque temps).
3. Les modèles d'emails aux couleurs de YogaVela sont dans `supabase/emails/` (déjà prêts).

## 6. Les Edge Functions (avec l'accord de Kevin)

Redéployer, depuis le tableau de bord Supabase (Code → coller → Deploy), les `index.ts` de :
`creer-flow-ia`, `conseil-alignement-ia`, `envoyer-rappels`, `paiement-stripe`, `supprimer-compte`.
Sinon, depuis yogavela.app, le navigateur refuse leurs réponses (CORS).

## 7. Les autres services

- **Google (Continue with Google)** : Google Cloud → Identifiants → le client OAuth → ajouter
  `https://yogavela.app` aux « Origines JavaScript autorisées » ; écran de consentement →
  domaines autorisés : `yogavela.app`, et les liens Privacy / Terms sur la nouvelle adresse.
- **Stripe** : Paramètres → Informations publiques → site web `https://yogavela.app`
  (et les liens Privacy / Terms).
- **Apple** (Sign in with Apple, plus tard) : mettre le domaine dans le « Services ID ».
- **Le code** (Claude le fait le jour du passage) : `ADRESSE_SITE` dans `config.js`, les balises
  `og:image` des pages, `tests.js` (adresse d'exemple), `ADRESSE_ECRITE` de `construire.js`,
  les fiches des magasins (`appli/magasins/`), les liens des réseaux sociaux (bio).

## 8. Vérifier

- `https://yogavela.app` ouvre la page publique, avec le cadenas ;
- `https://yogavela.fr/help.html` arrive sur `https://yogavela.app/help.html` ;
- créer un compte avec une autre adresse email : l'email de confirmation arrive (Resend),
  le lien ramène sur yogavela.app ;
- « Continue with Google », un paiement test Stripe, « ✨ Ask AI » et la suppression de compte
  marchent depuis yogavela.app ;
- un email envoyé à contact@yogavela.app arrive dans la boîte Zimbra.

# YogaVela en appli iPhone et Android

L'appli affiche les mêmes pages que le site, rangées DANS l'appli. Capacitor leur donne accès au téléphone (voix, caméra, notifications, achats). Le site, lui, n'utilise rien de ce dossier.

## Ce qu'il y a ici

| Dossier ou fichier | Rôle |
|---|---|
| `capacitor.config.json` | Le nom, l'identifiant (`app.yogavela`) et les réglages de l'appli |
| `pont/pont-appli.js` | Le « pont » entre nos pages et le téléphone |
| `pont/revenuecat-regles.js`, `pont/push-regles.js` | Les règles des achats et de l'envoi des notifications (testées, copiées dans les Edge Functions) |
| `ios/`, `android/` | Les projets iPhone (Xcode) et Android |
| `www/`, `node_modules/` | Refaits automatiquement, jamais dans Git |

## Après un changement sur le site

Dans le dossier `appli/` (la première fois, lancer d'abord `npm ci`) :

```bash
npm run preparer
```

## Vérifier que les applis se construisent (gratuit, sans compte à créer)

GitHub → onglet **Actions** → « Applis iPhone et Android » → **Run workflow** → `android`.
Un peu plus tard, le fichier `yogavela-android-essai` (un `.apk`) se télécharge en bas de la page : il s'installe sur un téléphone Android. Pour l'iPhone, ce test dit seulement si l'appli se construit.

## Ce qu'il reste à faire, dans l'ordre

⚠️ **Avant tout : confirmer l'identifiant `app.yogavela`.** Une fois l'appli envoyée à Apple ou Google, il ne peut plus changer. S'il change, le corriger partout : `grep -rn "app.yogavela" appli --include="*" --exclude-dir=node_modules`.

### 1. Supabase
- [ ] Lancer `supabase/migrations/009_appli.sql` (après 007 et 008).
- [ ] Recoller `supprimer-compte`, `envoyer-rappels`, `creer-flow-ia` et `conseil-alignement-ia` (elles acceptent maintenant l'appli).
- [ ] Authentication → URL Configuration → Redirect URLs : ajouter `app.yogavela://connexion` (pour « Continue with Google »).

### 2. Apple (compte Apple Developer, payant)
- [ ] Créer l'identifiant de l'appli avec la capacité « Push Notifications », puis l'appli dans App Store Connect.
- [ ] Créer une clé APNs (`.p8`). Dans Supabase → Edge Functions → Secrets : `APNS_CLE` (le contenu du fichier), `APNS_ID_CLE` (Key ID), `APNS_ID_EQUIPE` (Team ID).
- [ ] « Sign in with Apple » (Apple le demande quand une appli propose « Continue with Google ») : le code est prêt (version 40), le bouton apparaît tout seul dès qu'Apple est activé dans Supabase.
  1. Apple Developer → Identifiers : sur l'identifiant de l'appli, cocher « Sign in with Apple ».
  2. Identifiers → « + » → **Services IDs** : par exemple `app.yogavela.web`. Le configurer avec « Sign in with Apple » : domaine `hrtwlgufvdohsswjlmje.supabase.co`, adresse de retour `https://hrtwlgufvdohsswjlmje.supabase.co/auth/v1/callback`.
  3. Keys → « + » → cocher « Sign in with Apple » → télécharger la clé `.p8` (une seule fois possible : la ranger en lieu sûr, jamais dans le dépôt).
  4. Supabase → Authentication → Sign In / Providers → **Apple** : activer ; « Client IDs » = le Services ID puis l'identifiant de l'appli, séparés par une virgule ; « Secret Key » = le jeton fabriqué à partir de la clé `.p8` (Supabase explique comment dans cette page).
  5. ⚠️ Ce jeton expire au bout de **6 mois** : noter dans ton agenda de le refaire, sinon la connexion Apple s'arrête.
- [ ] Brancher la signature et l'envoi vers TestFlight.

### 3. Google (compte Google Play, payant une fois ; Firebase, gratuit)
- [ ] Firebase : créer l'appli Android, télécharger `google-services.json` dans `appli/android/app/` (ignoré par Git : la fabrication dans le cloud devra le recevoir comme secret). Sans lui, l'appli marche mais ne propose pas les rappels.
- [ ] Le compte de service Firebase (JSON) dans le secret Supabase `FCM_COMPTE_SERVICE`.

### 4. Les achats (RevenueCat)
- [ ] Créer les 4 produits, avec exactement ces identifiants, dans App Store Connect ET Google Play : `yogavela_premium_annual`, `yogavela_premium_monthly` (abonnements), `yogavela_credits_10`, `yogavela_credits_30` (consommables).
- [ ] RevenueCat : créer le projet, y relier les deux magasins et les 4 produits.
- [ ] Coller les deux clés PUBLIQUES (`appl_…`, `goog_…`) dans `CLES_REVENUECAT` (`config.js`).
- [ ] Déployer `webhook-revenuecat` (décocher « Verify JWT »). Dans RevenueCat → Integrations → Webhooks : son adresse, et activer « HMAC webhook signing ». Ranger le secret dans Supabase : `REVENUECAT_WEBHOOK_SECRET`. D'après leur documentation, les webhooks demandent leur formule « Pro » : vérifier le tarif avant.
- [ ] Rien à coder de plus : achat, « Restore purchases », « Cancel my subscription » (page des abonnements du magasin), prix du magasin affichés, et depuis la version 40 la déconnexion de RevenueCat quand on se déconnecte de YogaVela.
- [ ] Pendant les essais (TestFlight) : secret `REVENUECAT_ESSAIS` = `oui`. **Le retirer avant l'ouverture au public**, sinon les faux achats donneraient de vrais crédits.

### 5. La voix enregistrée
- [ ] Avant d'envoyer l'appli aux magasins : mettre le site en ligne avec les fichiers de voix (dossier `voix/`). L'appli ne les contient pas (près de 250 Mo) : elle les lit sur `ADRESSE_SITE` (`config.js`), au moment où la phrase est dite ; sans réseau, c'est la voix du téléphone.

### 6. Sur un vrai téléphone
Voir « L'appli iPhone et Android » dans `TESTS-MANUELS.md`.

## Apple Santé et Health Connect (installé en version 42)

Le plugin `@capgo/capacitor-health` 9.0.1 est installé (23 décembre 2026, accord de Kevin) : `npm run preparer` dit « Santé : oui ». Le code : `creerSante` dans `pont/pont-appli.js`, `sante.js`, carte « ❤️ Apple Health » de Progress. Le plugin ne sait pas écrire une « séance de yoga » : il écrit des **minutes de pleine conscience** (Mindful Minutes), la durée vraiment pratiquée, seulement si la personne l'allume. On ne lit jamais rien.

Déjà fait dans le dépôt :
- iPhone : `ios/App/App/App.entitlements` (`com.apple.developer.healthkit`) et les deux phrases de `Info.plist` (`NSHealthUpdateUsageDescription`, `NSHealthShareUsageDescription`).
- Android : `AndroidManifest.xml` garde seulement `android.permission.health.WRITE_MINDFULNESS` (le plugin déclare 47 permissions santé : les 46 autres sont retirées avec `tools:node="remove"`, Google Play demande de justifier chacune) ; `strings.xml` donne la page de confidentialité à Health Connect (`health_connect_privacy_policy_url`, l'adresse de privacy.html : à changer si le site change d'adresse).
- privacy.html et les fiches des magasins en parlent.

Reste à faire (avec les comptes, plus tard) :
1. **Avant le premier envoi à Apple** : cocher la capacité **HealthKit** sur l'identifiant `app.yogavela` (developer.apple.com → Identifiers). Sans elle, la signature de l'appli échoue à cause de l'entitlement.
2. Google Play : remplir le formulaire « Health apps » (Contenu de l'appli → Health Connect) : une seule permission, écrire les minutes de pleine conscience, pour garder une trace de ses séances.
3. Vérifier sur un vrai téléphone : la carte de Progress, la demande d'autorisation, puis une séance terminée qui apparaît dans Santé / Health Connect.
4. Lancer le workflow « applis » (GitHub Actions) pour vérifier que les deux applis se construisent avec le plugin.

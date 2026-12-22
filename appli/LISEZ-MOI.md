# YogaVela en appli iPhone et Android

L'appli affiche les mêmes pages que le site, rangées DANS l'appli. Capacitor leur donne accès au téléphone (voix, caméra, notifications, achats). Le site, lui, n'utilise rien de ce dossier.

## Ce qu'il y a ici

| Dossier ou fichier | Rôle |
|---|---|
| `capacitor.config.json` | Le nom, l'identifiant (`com.karmaandco.yogavela`) et les réglages de l'appli |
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

⚠️ **Avant tout : confirmer l'identifiant `com.karmaandco.yogavela`.** Une fois l'appli envoyée à Apple ou Google, il ne peut plus changer. S'il change, le corriger partout : `grep -rn "com.karmaandco.yogavela" appli --include="*" --exclude-dir=node_modules`.

### 1. Supabase
- [ ] Lancer `supabase/migrations/009_appli.sql` (après 007 et 008).
- [ ] Recoller `supprimer-compte`, `envoyer-rappels`, `creer-flow-ia` et `conseil-alignement-ia` (elles acceptent maintenant l'appli).
- [ ] Authentication → URL Configuration → Redirect URLs : ajouter `com.karmaandco.yogavela://connexion` (pour « Continue with Google »).

### 2. Apple (compte Apple Developer, payant)
- [ ] Créer l'identifiant de l'appli avec la capacité « Push Notifications », puis l'appli dans App Store Connect.
- [ ] Créer une clé APNs (`.p8`). Dans Supabase → Edge Functions → Secrets : `APNS_CLE` (le contenu du fichier), `APNS_ID_CLE` (Key ID), `APNS_ID_EQUIPE` (Team ID).
- [ ] « Sign in with Apple » (Apple le demande quand une appli propose « Continue with Google ») : le code est prêt (version 40), le bouton apparaît tout seul dès qu'Apple est activé dans Supabase.
  1. Apple Developer → Identifiers : sur l'identifiant de l'appli, cocher « Sign in with Apple ».
  2. Identifiers → « + » → **Services IDs** : par exemple `com.karmaandco.yogavela.web`. Le configurer avec « Sign in with Apple » : domaine `hrtwlgufvdohsswjlmje.supabase.co`, adresse de retour `https://hrtwlgufvdohsswjlmje.supabase.co/auth/v1/callback`.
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

### 5. Sur un vrai téléphone
Voir « L'appli iPhone et Android » dans `TESTS-MANUELS.md`.

## Version 41 : Apple Santé et Health Connect (pas encore installé)

Le code est prêt (`creerSante` dans `pont/pont-appli.js`, `sante.js`, carte « ❤️ Apple Health » de Progress), mais le plugin n'est **pas** installé : tant qu'il manque, l'interrupteur ne s'affiche pas et rien ne change. Le plugin `@capgo/capacitor-health` ne sait pas écrire une « séance de yoga » : il écrit des **minutes de pleine conscience** (Mindful Minutes), la durée vraiment pratiquée. On ne lit jamais rien.

Pour l'allumer (avec Kevin, c'est un nouveau paquet à télécharger) :

1. Dans `appli/` : `npm install @capgo/capacitor-health@9.0.1 --save-exact` (version pour Capacitor 9), puis `npm run preparer` : le message final doit dire « Santé : oui ».
2. iPhone : ajouter la capacité **HealthKit** à l'identifiant de l'appli (developer.apple.com → Identifiers) et dans `ios/App/App/App.entitlements` (`com.apple.developer.healthkit` = true) ; dans `ios/App/App/Info.plist`, les deux phrases :
   - `NSHealthUpdateUsageDescription` : « YogaVela saves the length of each session you finish as Mindful Minutes. »
   - `NSHealthShareUsageDescription` : « YogaVela doesn't read your health data. » (Apple l'exige quand même)
3. Android : Health Connect demande une page de confidentialité (`health_connect_privacy_policy_url` → l'adresse de privacy.html) et la permission d'écrire les minutes de pleine conscience (`android.permission.health.WRITE_MINDFULNESS` dans `AndroidManifest.xml`, à vérifier dans la doc du plugin au moment de l'installer). Google Play pose ensuite des questions sur les données de santé (formulaire « Health apps »).
4. Les fiches des magasins (`magasins/`) : App Privacy et Data safety doivent alors dire « Health and fitness : written, not collected ».
5. La page privacy.html : ajouter une ligne sur Apple Santé / Health Connect.

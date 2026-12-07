# Yogia

Une appli web de yoga : une bibliothèque de 70 postures (dont 8 dynamiques), des flows (enchaînements), un lecteur de séance avec une voix et un pantin animé, une vérification de l'alignement à la caméra, des comptes, un tableau de bord avec des statistiques et des rappels de pratique (notifications) et un créateur de flow par IA (Claude).

## Stack

- HTML, CSS et JavaScript, **sans framework** ni étape de compilation.
- MediaPipe `@mediapipe/tasks-vision@0.10.21` (chargé depuis jsDelivr) pour détecter le squelette à la caméra.
- Supabase (projet `hrtwlgufvdohsswjlmje`, Europe) pour les comptes (Supabase Auth : email + mot de passe, confirmation par email, mot de passe oublié, et « Continue with Google » via `signInWithOAuth` ; le Client Secret Google est rangé dans Supabase uniquement, jamais dans le dépôt) et les données des utilisateurs connectés (tables `profiles`, `flows`, `seances`, protégées par RLS). supabase-js `2.47.10` est chargé depuis jsDelivr avec son empreinte `integrity`. La clé publishable est dans `config.js` (publique par conception) ; ne jamais mettre de clé secret / service_role dans le dépôt.
- `localStorage` pour les invités (non connectés) et les réglages (voix, flows repliés…).
- Lancement en local : `npx serve` dans le dossier, puis http://localhost:3000. `serve.json` (`cleanUrls: false`) empêche `serve` de rediriger `flow.html?creer=1` vers `/flow` en perdant le `?…`.
- Mise en ligne : Netlify (dépôt GitHub privé). `netlify.toml` lance `node scripts/construire.js`, qui copie les fichiers de l'appli (html, js, css, sans `tests.html` ni `tests.js`) dans `dist/` (ignoré par Git), puis publie `dist/`. Les en-têtes de sécurité (Content-Security-Policy, Permissions-Policy camera=(self)…) sont dans `netlify.toml` : toute nouvelle adresse externe (par exemple Supabase) doit y être ajoutée, sinon le navigateur la bloque.
- Plan retenu pour la suite : Supabase pour les comptes, la base de données et l'IA (Edge Function, la clé ne va jamais dans le navigateur).

## Les fichiers

| Fichier | Rôle |
|---|---|
| `index.html` + `bibliotheque.js` | Page Poses : la bibliothèque, ses filtres (dont Static / Dynamic), les modes « choisir une posture » (`?pour=alignement`) et le sélecteur compact « ajouter à un flow » (`?pour=flow` : le dessin ajoute la posture et ramène au flow avec `flow.html?creer=1&ajoute=1`, le nom ouvre la fiche avec « + Add to my flow »), et le lien direct `?posture=id` |
| `flow.html` + `flow.js` | Page Flows : la vitrine (bannière cliquable pour replier, titre qui lance le flow) et la fenêtre de création (`?creer=1` la rouvre) |
| `seance.html` + `seance.js` | Page Practice : le lecteur (nom sanskrit, conseils, posture suivante), la voix et le carrousel « Up next » |
| `seance-camera.js` | La caméra de la page Practice (module ES) |
| `camera.html` + `camera.js` | Page Alignment : vérifie la posture choisie (`?posture=id`) (module ES) |
| `dashboard.html` + `dashboard.js` | Page Dashboard : les statistiques de l'utilisateur |
| `donnees.js` | Les données : postures (`niveau`, `tenue`, `conseils`, `bienfaits`, `alignementCles`, `precautions`, `zones`, `deuxCotes`, et pour les dynamiques `dynamique`, `avatarB`, `phases`), `NIVEAUX`, `ZONES`, `FLOWS_DE_BASE`, `trouverPosture` |
| `flows.js` | Les flows : lecture et écriture (async : en ligne si connecté, sinon localStorage), durées (`etapeTenue`, `tenuePourNiveau`), générateur par niveau (gardé et testé, mais sans onglet depuis la V16 : la fenêtre de création a « Pick poses » et « ✨ Ask AI »), carrousel partagé (`creerCadreDefilant`), repli, brouillon de création (sessionStorage) |
| `conseils-flow.js` | La boîte « Flow advice » : `conseilsPourFlow` (fonctions pures, testées) |
| `fiche-posture.js` | La fiche détaillée d'une posture (`ouvrirFiche`), utilisée par Poses, Flows et Practice |
| `config.js` | L'adresse Supabase, la clé publique, `CLE_PUBLIQUE_NOTIFICATIONS` (clé publique VAPID ; la clé privée n'est que dans Supabase) et `ADRESSE_RETOUR` (où revenir après un email, à adapter pour Capacitor) |
| `profils.js` | Les comptes avec Supabase Auth (`creerCompte`, `connecterAvecEmail`, `envoyerLienMotDePasse`, `changerMotDePasse`, `seDeconnecter`, `profilActuel`, `utilisateurConnecte`), les séances (`lireSeances`, `enregistrerSeance`, async), l'import des données locales et « Export my data » |
| `privacy.html`, `terms.html` | Les pages Confidentialité et Conditions d'utilisation : brouillons avec des champs `[À COMPLÉTER]` à remplir par Kevin, à faire relire avant l'ouverture au public et la monétisation |
| `supabase/functions/supprimer-compte/index.ts` | L'Edge Function « Delete my account » (Deno) : vérifie le jeton de l'appelant, puis `auth.admin.deleteUser` avec la clé secrète lue dans `SUPABASE_SECRET_KEYS` (jamais dans le dépôt) ; les lignes partent par `on delete cascade`. CORS limité à Netlify et localhost:3000. Déployée par Kevin depuis le tableau de bord Supabase (Edge Functions → Deploy a new function → Via Editor) : à redéployer à chaque modification |
| `rappels-regles.js` | Les règles des rappels en fonctions pures (`deciderRappel`, `heureApprise`, `serieEnCours`, `contenuRappel`…, l'heure est passée en paramètre), testées, et copiées telles quelles dans l'Edge Function |
| `rappels.js` | Les rappels côté appli : la carte « Practice reminders » du Dashboard (`afficherCarteRappels`), la permission (seulement après un clic), l'abonnement Web Push (`enregistrerAbonnement`, `retirerAbonnement`, `demanderNotificationTest`), `diagnosticNotifications` |
| `supabase/functions/envoyer-rappels/source.ts` + `index.ts` | L'Edge Function des rappels : mode réveil (en-tête `x-cron-secret`, toutes les 15 min) et mode test (personne connectée). Web Push avec `jsr:@negrel/webpush@0.5.0`, supprime les abonnements 404/410, journal sans donnée personnelle. On modifie `source.ts`, puis `node scripts/creer-fonction-rappels.js` fabrique `index.ts` (avec la copie de `rappels-regles.js`) : c'est `index.ts` qu'on colle dans Supabase. Secrets dans Supabase uniquement : `VAPID_KEYS`, `VAPID_CONTACT`, `RAPPELS_CRON_SECRET` |
| `ia-regles.js` | Les règles du créateur de flow par IA, en fonctions pures, testées et copiées dans l'Edge Function : `validerDemandeIA`, `catalogueIA`, `schemaFlowIA` (les ids des postures en `enum`), `consigneSystemeIA` (le prompt), `messageUtilisateurIA`, `validerFlowIA` (revérifie tout : postures connues, niveau, 1 à 30 respirations, Samasthiti au début et Savasana à la fin, notes Right/Left side), `LIMITES_IA` (5 par jour) |
| `ia.js` | L'onglet « ✨ Ask AI » de la fenêtre de création (page Flows) : `demanderFlowIA` (appelle `creer-flow-ia`, revérifie la réponse), le panneau, et le message pour les invités. Le flow reçu remplit le brouillon (modifiable, puis « Save flow ») |
| `supabase/functions/creer-flow-ia/source.ts` + `index.ts` | L'Edge Function de l'IA : vérifie le jeton, la demande et la limite de 5 par 24 h (`ia_utilisations`), appelle Claude (`npm:@anthropic-ai/sdk@1.17.0`, `claude-sonnet-5-5`, effort `low` pour répondre vite, sortie imposée par `output_config.format` json_schema, `fallbacks: "default"` avec la beta `server-side-fallback-2026-07-01`), revérifie avec `validerFlowIA`, compte l'utilisation sans garder le texte. On modifie `source.ts` (ou `ia-regles.js`, ou `donnees.js`), puis `node scripts/creer-fonction-ia.js` fabrique `index.ts` (règles + 70 postures) : c'est `index.ts` qu'on colle dans Supabase. Secret : `ANTHROPIC_API_KEY`, dans Supabase uniquement |
| `ia-alignement-regles.js` | Les règles du bilan d'alignement par IA (V17), pures, testées et copiées dans l'Edge Function : `resumerEchantillons` (médiane, min, max des 8 angles et part du temps dans chaque règle), `validerResumeIA` (une posture qui a des règles, seulement des nombres de 0 à 180), `schemaConseilAlignementIA`, `consigneAlignementIA`, `messageAlignementIA`, `validerConseilAlignementIA` (au plus 3 points, zones connues), `LIMITES_ALIGNEMENT_IA` (10 par jour, 8 secondes de tenue, 6 mesures au moins) |
| `ia-alignement.js` | La carte « ✨ AI feedback » de la page Alignment (`creerBilanIA`) : bouton actif seulement caméra allumée, compte à rebours de 8 s, bilan (résumé, points, encouragement), « What was sent to the AI » (`texteEnvoyeIA`), lu par la voix si elle est allumée ; `demanderConseilAlignementIA` appelle `conseil-alignement-ia` et revérifie la réponse |
| `supabase/functions/conseil-alignement-ia/source.ts` + `index.ts` | L'Edge Function du bilan d'alignement : jeton, `validerResumeIA`, limite de 10 par 24 h (`ia_utilisations` de type « alignement »), Claude Sonnet 5.5 (effort `low`, schéma imposé), `validerConseilAlignementIA`. `node scripts/creer-fonction-ia.js` fabrique les deux `index.ts` (flow et alignement, avec les postures qui ont des règles) ; même secret `ANTHROPIC_API_KEY` |
| `supabase/migrations/006_ia_alignement.sql` | `ia_utilisations.type` accepte « flow » et « alignement » (chacun sa limite) |
| `supabase/migrations/005_ia.sql` | La table `ia_utilisations` (qui, quand, quoi ; jamais le texte), écrite seulement par la fonction |
| `supabase/migrations/003_rappels.sql` | Les tables `push_abonnements` (RLS : chacun ses appareils) et `rappels_envois` (historique, écrit seulement par la fonction) |
| `supabase/migrations/004_cron_rappels.sql` | Le réveil toutes les 15 minutes (pg_cron + pg_net), avec le secret lu dans le coffre-fort Vault (`rappels_cron_secret`), jamais écrit dans le fichier |
| `supabase/migrations/002_nom_google.sql` | Le déclencheur du profil prend aussi `full_name` / `name` (comptes Google) |
| `supabase/migrations/001_init.sql` | La base : tables, RLS, déclencheur qui crée le profil. À exécuter dans le SQL Editor de Supabase ; chaque changement de la base = un nouveau fichier numéroté |
| `entete.js` | La bannière (logo, menu, connexion), le pied de page (Privacy, Terms, version) et les fenêtres du compte (connexion, nouveau mot de passe, import, « Delete my account » avec confirmation DELETE) |
| `avatar.js` | Le dessin SVG du pantin (buste en capsule, membres d'épaisseurs différentes, mains), son animation, les postures dynamiques et les deux vues profil / face (`dessinerPosture`, `avatarSelonVue`, `creerChoixVue`) |
| `alignement.js` | Le calcul des angles et la comparaison avec les règles d'alignement |
| `correcteur.js` | La caméra et MediaPipe, partagés par Alignment et Practice (module ES) |
| `voix.js` | La voix (synthèse vocale du navigateur), les réglages Voice et Live coaching (`brancherBoutonsVoix`) |
| `coach.js` | Le coach vocal : quand dire une correction de posture (`analyserPourCoach`, fonctions pures, le temps est passé en paramètre) |
| `style.css` | Tout le style, organisé par section |
| `tests.html` + `tests.js` | Les tests automatiques |
| `netlify.toml` + `scripts/construire.js` | La mise en ligne sur Netlify (voir Stack) ; le script calcule aussi la version (date + empreinte SHA-256 des fichiers) et l'écrit dans `dist/version.js` et `dist/sw.js` |
| `sw.js` | Le service worker (mode hors-ligne, et affichage des notifications : `push`, `notificationclick` qui n'ouvre que des pages de Yogia et ne quitte jamais une séance). `VERSION` et `FICHIERS_APPLI` sont remplis par le build, vides dans le dossier |
| `hors-ligne-regles.js` | Les règles du hors-ligne en fonctions pures (stratégie par adresse, caches, file d'attente), partagées par `sw.js`, l'appli et les tests |
| `hors-ligne.js` | Côté page : enregistrement du service worker, bandeau « New version available », pastille « Offline », envoi de la file d'attente au retour du réseau, `texteVersion()` |
| `version.js` | `VERSION_APPLI` (« dev » dans le dossier, remplacé au build) |
| `manifest.webmanifest`, `icone.svg`, `icone-*.png`, `apple-touch-icon.png` | L'appli installable (PWA) ; les PNG sont fabriqués par `node scripts/creer-icones.js` |
| `TESTS-MANUELS.md` | Le plan de test manuel (cases à cocher par page) : le mettre à jour à chaque nouvelle fonction |

## Conventions

- Noms de variables et commentaires **en français**, textes de l'interface **en anglais**.
- Indentation de 4 espaces.
- Thème « Océan calme » : fond `#f3f7f8`, texte `#1f3437`, accent bleu-vert `#2f6f73`, touche pêche `#e8b4a0`, avec un mode sombre automatique (`prefers-color-scheme`). Toutes les couleurs sont des variables dans le `:root` de `style.css` : ne jamais écrire une couleur en dur ailleurs. Vérifier le contraste (au moins 4,5:1) pour toute nouvelle couleur de texte.
- Sur téléphone (moins de 700 px) : barre d'onglets en bas (créée par `entete.js`, `.barre-onglets`), bannière compacte, cartes en 2 colonnes, fenêtres en feuille qui monte du bas, commandes de Practice collées en bas. Respecter `env(safe-area-inset-*)` (encoche de l'iPhone) et des zones tactiles d'au moins 44 px. Chaque page a `viewport-fit=cover` et les balises PWA dans son `<head>`.
- Chaque page commence par un en-tête `.entete-page` (titre + phrase d'accroche `.accroche`, cercles et vague en CSS).
- `DUREE_RESPIRATION` vaut 2,5 secondes (dans `flows.js`).
- Durées cohérentes : transitions des salutations 1 respiration (Adho Mukha Svanasana 5), postures debout, assises et torsions 5, étirements profonds 8 à 10, inversions et Savasana 10 et plus.
- Les textes des postures (conseils, bienfaits, précautions) sont rédigés par nous, prudents et sans promesse médicale : ne pas recopier de livre ou de site.
- Vue de face : `avatarFace` (avec `epaule2`, `hanche2`) et `vueParDefaut`. Entre deux vues différentes, le pantin apparaît en fondu au lieu de se déformer.
- Mode hors-ligne : pages HTML « réseau d'abord » avec repli sur la copie ; JS, CSS et icônes « copie d'abord » (cache versionné, refait à chaque version) ; MediaPipe et supabase-js gardés au premier usage (cache `yogia-externe`) ; Supabase (auth et REST) jamais mis en cache. Nouvelle version : bandeau « New version available », jamais de rechargement pendant une séance Practice. Connecté sans réseau : lecture depuis une copie locale, flows et séances créés mis dans une file d'attente envoyée au retour du réseau, sans doublon (ids créés dans l'appli + `upsert` avec `ignoreDuplicates`).
- En développement (`localhost`), le service worker est désactivé pour ne pas garder d'anciens fichiers ; `?sw=on` dans l'adresse l'active pour le tester (sur la version construite, `dist/`), `?sw=off` le désactive.
- Rappels de pratique : jamais de demande de permission au chargement d'une page (seulement après un clic sur « Turn on reminders ») ; au plus 1 par jour ; rien pendant les heures calmes (21 h – 8 h par défaut, heure locale de la personne) ni si elle a déjà pratiqué aujourd'hui ; heure « auto » = médiane des séances des 14 derniers jours (au moins 3), sauf si elle tombe dans les heures calmes ; message de série le soir (19 h 30 au plus tôt) dès 2 jours d'affilée ; retour en douceur après 3 jours, puis 5, puis 10 jours, et plus rien après 3 rappels sans réponse ; messages bienveillants en anglais avec un flow conseillé. Toute règle change dans `rappels-regles.js` (avec ses tests), puis on refabrique `index.ts` et on le recolle dans Supabase. Les notifications ne marchent que sur Netlify (service worker coupé en local). La déconnexion retire l'abonnement de l'appareil.
- Deux façons de proposer les rappels (décision du 4 décembre 2026) : **sur le web**, une invitation à la fin d'une séance Practice (`proposerRappelApresSeance` : « Yes, remind me » en un clic, réglages par défaut, 14 jours d'attente après « Not now », plus rien après 2 refus) et la carte du Dashboard (réglages repliés sous « Customize ») ; **dans la future appli iPhone (Capacitor)**, la demande d'autorisation au premier lancement, comme les applis natives. Ce sera de vraies notifications Apple (APNs, avec `@capacitor/push-notifications` et une clé APNs du compte Apple Developer) : la fonction « envoyer-rappels » devra alors savoir envoyer aussi vers APNs, avec les mêmes règles.
- Les secrets (clé privée VAPID, secret du réveil) ne vont jamais dans le dépôt ni dans un message : générés dans `secrets-local.txt` (ignoré par Git), collés dans Supabase, puis le fichier est supprimé.
- IA : réservée aux personnes connectées ; la clé Anthropic ne va jamais dans le navigateur ni dans le dépôt ; Claude ne peut choisir que nos postures (schéma), et toute réponse est revérifiée (serveur ET appli) ; on ne garde jamais le texte des demandes ; textes prudents, jamais de promesse médicale. Feuille de route décidée avec Kevin le 7 décembre 2026 : V16 créateur de flow avec conseils (fait) ; V17 conseils d'alignement par IA à la caméra (fait), en n'envoyant que des angles et des chiffres, jamais d'image (la promesse « la vidéo ne quitte jamais l'appareil » reste vraie) et pas en temps réel (le coach local reste le temps réel) ; `mesuresCompletes` (alignement.js) donne les 8 angles, et `correcteur.js` appelle `surResultats(resultats, angles)` ; plus tard, un coach à qui poser des questions.
- Côtés : `coteEtape` (flows.js) lit R / L dans la note de l'étape (« Right side », « left leg forward ») ; pastille pêche `.badge-cote` sur les cartes, et bouton R/L dans le créateur pour les postures `deuxCotes` ; côté gauche = pantin en miroir (`dessinerEtape`, classe `.miroir`, et `.scene.miroir` qui se retourne en douceur dans Practice).
- Dans la fenêtre de création, on réordonne les postures par glisser-déposer (Pointer Events : clic et déplacement à la souris, appui long de 300 ms au doigt, sinon la bande défile ; les autres cartes s'écartent ; on peut aussi glisser une posture de « Pick poses » à l'endroit voulu ; `deplacerElement`, `placeDeDepot` et `decalagesPourDepot` dans `flows.js`, testées) ; les boutons ‹ › restent pour le clavier.
- Le bandeau « New version available » est un `popover` et se range dans la fenêtre (`dialog`) ouverte, pour rester visible et cliquable au-dessus d'elle.
- Une posture dynamique alterne ses deux formes toutes les demi-respirations, et respecte `prefers-reduced-motion`.
- Le coach vocal ne parle que pendant les tenues de 3 respirations ou plus : erreur stable 1,75 s, une phrase toutes les 6 s au plus, pas la même phrase avant 12 s, jamais par-dessus la voix. Tout reste local (pas d'IA en ligne).
- Les fonctions de données sont `async` : les pages les attendent avec `await` et affichent un message si internet ne répond pas. Les tests utilisent un faux client Supabase (`definirClientPourTests`) : jamais de vrai compte dans les tests automatiques.
- Les tests de `tests.html` doivent rester tous verts : les relancer après chaque modification, et ajouter des tests pour toute nouvelle fonction.
- Vérifier la syntaxe avec `node --check` (pour les modules : `node --check --input-type=module < fichier.js`).

## Travailler avec Kevin

- Kevin débute en programmation et veut apprendre : expliquer chaque changement simplement, en français, avec les bonnes pratiques.
- Donner une seule commande par bloc de code.
- Kevin fait lui-même les commits dans GitHub Desktop : ne jamais faire de commit ni de push. Proposer un message de commit.
- Demander avant de créer un dépôt, de pousser ou d'ouvrir une pull request.

## Pistes pour la suite

- « Sign in with Apple » avec l'appli iPhone.
- Un vrai service d'emails (par exemple Resend) : l'envoi par défaut de Supabase est limité à quelques emails par heure.
- La liste « Avant le lancement public » est à la fin de `TESTS-MANUELS.md` (email d'assistance Google, publication de l'écran de consentement, relecture juridique et retrait du bandeau Draft, Resend, offres Supabase Pro et Netlify, ouverture du site).
- Compléter les `[À COMPLÉTER]` de privacy.html et terms.html (nom légal, pays, email, région Supabase), puis les faire relire.
- L'IA : le coach à qui poser des questions ; ensuite la monétisation (Stripe sur le web, achats intégrés sur l'App Store).
- L'appli iPhone / Android avec Capacitor : **décision du 3 décembre 2026**, on reste sur la version web (PWA installable) jusqu'à ce que Yogia soit terminée, puis on fabrique l'appli dans le cloud (Codemagic ou GitHub Actions, avec le compte Apple Developer pour TestFlight et l'App Store). Le Mac de Kevin (MacBook Pro 13 pouces 2017, Intel, macOS Ventura 13.7 maximum, peu d'espace disque) ne peut pas faire tourner Xcode 26, exigé par Apple depuis le 28 avril 2026 : ne pas proposer d'installer Xcode, CocoaPods ou Capacitor dessus. À préparer le moment venu : appId à confirmer (proposition : com.karmaandco.yogia), `capacitor://localhost` dans le CORS de `supprimer-compte` et dans les Redirect URLs de Supabase, NSCameraUsageDescription, et pas de service worker dans l'appli Capacitor ; les notifications natives (APNs) avec la demande d'autorisation au premier lancement (voir Conventions, rappels).
- Une version française de l'interface.

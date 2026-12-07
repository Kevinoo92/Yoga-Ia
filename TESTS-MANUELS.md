# Tests manuels de Yogia

Les tests automatiques (`tests.html`) vérifient les calculs et les données. Cette liste couvre ce qu'ils ne peuvent pas vérifier : la caméra, la voix, l'affichage, les clics. Coche chaque case quand le résultat attendu est bon.

**Avant de commencer :** dans le Terminal, dans le dossier Yoga-Ia, lance `npx serve`, puis ouvre les adresses ci-dessous (elles commencent toutes par `http://localhost:3000/`). Si une page montre une ancienne version, recharge avec Cmd + Maj + R.

## 0. Les tests automatiques

- [ ] `tests.html` → la page affiche « 115 tests passed, 0 failed ».

## Poses (`index.html`)

- [ ] V3 · `index.html` → la bannière Yogia, le menu et « Log in / Sign up » sont en haut.
- [ ] V5 · `index.html` → chaque carte montre des « Tips » coupés ; « More tips ▾ » les agrandit, « Less ▴ » les referme.
- [ ] V6 · `index.html` → un clic sur une carte ouvre sa fiche (Benefits, How to do it, Alignment points, Take care).
- [ ] V6 · `index.html` → le filtre « Movement : Dynamic » affiche 8 postures avec un ruban « Dynamic », dont le pantin alterne entre deux formes.
- [ ] V6 · `index.html?posture=cat-cow` → la fiche de Cat-Cow s'ouvre directement, avec les deux formes côte à côte.
- [ ] V7 · `index.html` → en tapant « zzz » dans la recherche, un pantin en lotus et un bouton « Clear filters » apparaissent.
- [ ] V9 · `index.html?posture=virabhadrasana-2` → le Guerrier II est dessiné de face ; « Side » le montre de profil, « Front » revient de face.
- [ ] V9 · `index.html` → les pantins ont un buste, des membres plus épais, des mains et une tête ; ceux de derrière sont plus clairs.

## Flows (`flow.html`)

- [ ] V4 · `flow.html` → le bouton ▾ replie un flow ; « Collapse all / Expand all » replie ou déplie tout, et l'appli s'en souvient au rechargement.
- [ ] V6 · `flow.html` → un clic sur la bannière d'un flow (pas sur le titre) le replie ou le déplie.
- [ ] V6 · `flow.html` → un clic sur le titre en gras d'un flow lance ce flow dans Practice.
- [ ] V6 · `flow.html` → un clic sur une posture du carrousel ouvre sa fiche.
- [ ] V5 · `flow.html` → « Create a new flow » : les postures défilent en carrousel, un clic en ajoute une au flow en cours.
- [ ] V5 · (l'onglet « Generate » a été retiré en V16 : la fenêtre de création n'a plus que « Pick poses » et « ✨ Ask AI ».)
- [ ] V6 · `flow.html` → ajoute Cobra Pose seule : la boîte « Flow advice » propose un échauffement et Child's Pose ; « + Add Child's Pose » l'insère juste après.
- [ ] V6 · `flow.html` → « 📚 Browse full library » → le sélecteur compact : un clic sur le dessin d'une posture ramène au flow, avec la posture ajoutée à la fin (elle s'allume un instant) ; le brouillon et son nom sont toujours là.
- [ ] V5 · `flow.html` → « Save flow » : le nouveau flow apparaît en bas de la liste, avec un bouton « Delete ».

## Practice (`seance.html`)

- [ ] V3 · `seance.html` → « Start » : le pantin s'anime d'une posture à l'autre, la barre avance, la voix annonce chaque posture.
- [ ] V5 · `seance.html` → sous le nom anglais : le nom sanskrit et 3 conseils ; en haut à droite, le cadre « NEXT » montre la posture suivante.
- [ ] V4 · `seance.html` → le carrousel « Up next » met en avant la posture en cours ; un clic sur une carte saute à cette étape.
- [ ] V6 · `seance.html` → pendant la séance, un clic sur le nom (ⓘ) ouvre la fiche et met le chrono en pause ; il repart à la fermeture.
- [ ] V6 · crée un flow avec Cat-Cow, puis lance-le → le pantin alterne Cow / Cat, la phase s'affiche en grand et la voix l'annonce.
- [ ] V9 · `seance.html?flow=ashtanga-standing` → le Triangle apparaît de face, avec un fondu (pas de déformation bizarre) ; « Side / Front » change la vue.
- [ ] V3 · `seance.html` → « 📷 Turn on camera » : la caméra s'allume après ton accord, le squelette se dessine par-dessus la vidéo.
- [ ] V8 · `seance.html?flow=ashtanga-standing`, caméra allumée, « Start » → pendant Chair Pose mal faite, la voix dit une correction (par exemple « Bend your knees more »), puis « Good, hold it there » une fois corrigé.
- [ ] V8 · même séance → sors de l'image 3 secondes : la voix dit une seule fois « Step back so I can see you ».
- [ ] V8 · `seance.html` → coupe la voix : le bouton « 🎯 Live coaching » se grise ; rallume-la, il redevient actif.

## Alignment (`camera.html`)

- [ ] V4 · `camera.html` → « Change pose » ouvre la bibliothèque avec seulement les postures vérifiables ; un clic ramène à la caméra avec cette posture.
- [ ] V3 · `camera.html` → « Turn on camera » : les conseils s'affichent en vert (bien) ou en rouge (à corriger).
- [ ] V8 · `camera.html`, caméra allumée → la voix corrige la posture comme dans Practice.

## Connexion et Dashboard

- [ ] V4 · n'importe quelle page → « Sign up » : crée un compte de test (pas un vrai mot de passe), tu es connecté et ton nom apparaît en haut à droite.
- [ ] V4 · « Log out », puis « Log in » avec un mauvais mot de passe → « Wrong email or password » ; avec le bon → connecté.
- [ ] V4 · « Continue with Google / Apple » → un message « Coming soon » s'affiche, rien d'autre ne se passe.
- [ ] V3 · `dashboard.html` → après une séance terminée, le nombre de séances, les minutes et la série augmentent.
- [ ] V3 · un autre compte → ses flows et son Dashboard sont séparés de ceux du premier compte.

## Affichage

- [ ] V7 · toutes les pages → couleurs Océan calme (bleu-vert et pêche), en-tête encadré avec une phrase et une vague.
- [ ] V7 · passe ton Mac en mode sombre (Réglages Système → Apparence) → Yogia passe en bleu nuit, tout reste lisible.
- [ ] V7 · sur ton téléphone (même Wi-Fi, avec l'adresse « Network » affichée par `npx serve`), ou en rétrécissant la fenêtre → aucune page ne défile sur le côté, le menu reste utilisable.
- [ ] V6 · dans Réglages Système → Accessibilité → Affichage → « Réduire les animations » → les postures dynamiques montrent leurs deux formes fixes, côte à côte.

## En ligne (Netlify)

- [ ] Netlify → le déploiement réussit : le journal affiche « 23 fichiers copiés dans dist/ ».
- [ ] L'adresse du site Netlify (en https://…netlify.app) → l'appli s'affiche comme en local, sans erreur.
- [ ] `/tests.html` sur le site en ligne → la page n'existe pas (les tests restent sur ton ordinateur).
- [ ] Alignment sur le site en ligne → la caméra s'allume après ton accord et le squelette apparaît (MediaPipe n'est pas bloqué).
- [ ] Sur ton téléphone, avec l'adresse du site en ligne → tout fonctionne, caméra comprise.

## Sur téléphone, comme une appli (V10)

- [ ] V10 · sur ton téléphone, l'adresse du site → une barre d'onglets en bas (Poses, Flows, Practice, Align, Profile) ; l'onglet de la page est en couleur.
- [ ] V10 · Poses sur téléphone → les postures sont en 2 colonnes ; les filtres défilent de côté avec le doigt ; toucher une carte ouvre la fiche, qui monte du bas de l'écran.
- [ ] V10 · Flows → « Create a new flow » s'ouvre aussi en feuille depuis le bas ; tout reste lisible.
- [ ] V10 · Practice → le gros bouton « Start » et les autres boutons restent en bas, au-dessus des onglets, même en faisant défiler.
- [ ] V10 · iPhone avec encoche → rien n'est caché sous l'encoche ni sous la barre d'accueil en bas.
- [ ] V10 · iPhone (Safari) : bouton Partager → « Sur l'écran d'accueil » → l'icône ◎ Yogia apparaît ; en l'ouvrant, Yogia s'affiche en plein écran, sans la barre de Safari.
- [ ] V10 · Android (Chrome) : menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil ») → même résultat.
- [ ] V10 · sur ordinateur → rien n'a changé : le menu est toujours en haut, pas de barre en bas.

## Les vrais comptes avec Supabase (V11)

Avant : le script `supabase/migrations/001_init.sql` a été exécuté dans Supabase, et les adresses de retour sont réglées (voir les explications de la version 11).

- [ ] V11 · « Sign up » avec ton vrai email → message « We sent a confirmation link… » ; l'email arrive (regarde aussi dans les spams).
- [ ] V11 · clique sur le lien de l'email → tu reviens sur Yogia, connecté : ton nom est en haut à droite.
- [ ] V11 · Supabase → Table Editor → profiles → une ligne avec ton nom.
- [ ] V11 · crée un flow → il apparaît dans Supabase → Table Editor → flows, et sur ton téléphone une fois connecté avec le même compte.
- [ ] V11 · termine une séance → une ligne dans seances, et le Dashboard la compte (sur l'ordinateur ET sur le téléphone).
- [ ] V11 · « Log out », puis « Log in » avec un mauvais mot de passe → « Wrong email or password » ; avec le bon → connecté.
- [ ] V11 · « Forgot password? » → un email arrive ; le lien ouvre Yogia avec la fenêtre « Choose a new password » ; le nouveau mot de passe marche.
- [ ] V11 · si tu avais des flows ou des séances sur cet appareil avant : à la première connexion, la fenêtre « Keep your progress? » les propose ; « Import » les ajoute au compte.
- [ ] V11 · menu du compte → « Export my data » → un fichier yogia-my-data.json se télécharge, avec tes flows et tes séances.
- [ ] V11 · déconnecté (invité) → tu peux toujours créer des flows ; ils restent sur cet appareil.
- [ ] V11 · deux comptes différents → chacun ne voit que ses propres flows et séances.

## Hors-ligne (V12)

Avant : la version 12 est poussée, et tu as ouvert Yogia une fois avec internet (c'est là que le service worker garde la copie).

- [ ] V12 · sur le site en ligne, menu du compte → tout en bas, « Version 2026-… » (et en bas de la page Dashboard).
- [ ] V12 · iPhone : ajoute Yogia à l'écran d'accueil, ouvre-la une fois avec internet, puis active le mode avion → Yogia s'ouvre quand même, avec la pastille « Offline » en haut.
- [ ] V12 · en mode avion → Poses, Flows, Practice et Dashboard s'ouvrent ; une séance Practice se lance et la voix fonctionne.
- [ ] V12 · ouvre une fois Alignment avec internet et allume la caméra ; ensuite, en mode avion, la caméra et les conseils marchent aussi.
- [ ] V12 · connecté et en mode avion : termine une séance → « your session is saved on this device and will sync later » ; crée un flow → « will sync when you're back online ».
- [ ] V12 · désactive le mode avion → la pastille « Offline » disparaît ; la séance et le flow apparaissent dans Supabase (Table Editor) et sur ton autre appareil, une seule fois.
- [ ] V12 · après un nouveau « Push origin », rouvre Yogia → le bandeau « A new version of Yogia is available » apparaît ; « Reload » affiche la nouvelle version (le numéro change dans le menu du compte).
- [ ] V12 · pendant une séance Practice, si le bandeau apparaît → « Reload » attend la fin de la séance.
- [ ] V12 · en local avec `npx serve` → la version affichée est « Development version » et tes changements apparaissent tout de suite (pas de copie gardée).

## RGPD : confidentialité et suppression du compte (V13)

Avant : la fonction `supprimer-compte` est déployée dans Supabase (voir les explications de la version 13). Utilise un **compte de test** (par exemple ton email avec « +test » : prenom+test@gmail.com), jamais ton vrai compte.

- [ ] V13 · en bas de chaque page → les liens « Privacy » et « Terms », et le numéro de version.
- [ ] V13 · `privacy.html` et `terms.html` → les textes s'affichent ; il ne reste plus aucun « [À COMPLÉTER] » (une fois que tu les as remplis).
- [ ] V13 · fenêtre « Create account » → la phrase « By creating an account, you agree to the Terms and the Privacy Policy », avec les deux liens.
- [ ] V13 · crée un compte de test, crée un flow et termine une séance.
- [ ] V13 · menu du compte → « Export my data » → le fichier contient le flow et la séance.
- [ ] V13 · menu du compte → « Delete my account » → le bouton rouge reste grisé tant que DELETE n'est pas tapé.
- [ ] V13 · tape DELETE → « Your account has been deleted » → retour à l'accueil, déconnecté.
- [ ] V13 · Supabase → Authentication → Users : le compte de test a disparu ; Table Editor → flows, seances et profiles : ses lignes aussi.
- [ ] V13 · essaie de te reconnecter avec ce compte de test → « Wrong email or password ».

## Connexion avec Google (V14)

Avant : `supabase/migrations/002_nom_google.sql` exécuté, l'identifiant OAuth créé dans Google Auth Platform, et Google activé dans Supabase (voir les explications de la version 14).

- [ ] V14 · avant d'activer Google dans Supabase : « Continue with Google » → message « Google sign-in isn't set up yet ».
- [ ] V14 · en local (`npx serve`, http://localhost:3000) : « Continue with Google » → la page de Google s'ouvre → choisis ton compte → retour sur Yogia, connecté, avec ton prénom en haut à droite.
- [ ] V14 · pareil sur le site Netlify.
- [ ] V14 · Supabase → Authentication → Users : le compte affiche « Google » comme fournisseur ; Table Editor → profiles : ton nom est rempli.
- [ ] V14 · des flows ou des séances sur cet appareil avant la connexion → la fenêtre « Keep your progress? » les propose.
- [ ] V14 · « Log out », puis « Continue with Google » à nouveau → reconnecté sans retaper de mot de passe.
- [ ] V14 · « Continue with Apple » → toujours « Coming soon ».
- [ ] V14 · « Delete my account » marche aussi pour un compte Google (avec un compte Google de test, si tu en as un).

## Notifications : les rappels de pratique (V15)

Avant : `003_rappels.sql` exécuté, la fonction `envoyer-rappels` déployée, ses 3 secrets rangés, le secret du réveil dans le coffre-fort (Vault), puis `004_cron_rappels.sql` exécuté (voir les explications de la version 15). Les notifications ne marchent **que sur le site Netlify** (en local, le service worker est coupé).

En local (`npx serve`) :
- [ ] V15 · Dashboard, déconnecté → la carte « Practice reminders » dit « Log in (top right) to turn on practice reminders ».
- [ ] V15 · Dashboard, connecté → la carte montre les réglages, avec le message « Reminders only work on the online version… » et le bouton grisé.
- [ ] V15 · aucune page ne demande la permission des notifications toute seule au chargement.

Sur Mac, Chrome (site Netlify) :
- [ ] V15 · Dashboard → « Turn on reminders » → Chrome demande la permission → Allow → « Reminders are on for this device ».
- [ ] V15 · Supabase → Table Editor → `push_abonnements` : une ligne, avec ton fuseau (par exemple Europe/Paris).
- [ ] V15 · « Send a test notification » → la notification « Yogia » arrive en quelques secondes (vérifie que les notifications de Chrome sont autorisées dans Réglages Système → Notifications).
- [ ] V15 · clic sur la notification → Yogia s'ouvre sur la page Practice.
- [ ] V15 · change l'heure (par exemple dans 30 minutes, arrondie à la demi-heure), décoche un jour, « Save settings » → « Saved ».
- [ ] V15 · à l'heure choisie (sans avoir pratiqué aujourd'hui), le rappel arrive (à 15 minutes près) ; `rappels_envois` a une nouvelle ligne.
- [ ] V15 · fais une séance, puis attends l'heure le lendemain : pas de 2ᵉ rappel le même jour, et aucun rappel un jour où tu as déjà pratiqué.
- [ ] V15 · « Turn off » → « Reminders are off » ; la ligne a disparu de `push_abonnements`.
- [ ] V15 · bloque les notifications de Yogia dans Chrome → la carte explique comment les autoriser à nouveau.
- [ ] V15 · « Log out » → la ligne de cet appareil disparaît de `push_abonnements`.

L'invitation de fin de séance (site Netlify, connecté, rappels pas encore activés) :
- [ ] V15 · termine une séance Practice → la carte « Nice practice! Want a gentle reminder tomorrow around this time? » apparaît sous le lecteur.
- [ ] V15 · « Yes, remind me » → le navigateur demande la permission → Allow → « Done! See you tomorrow on the mat. » ; le lendemain, le rappel arrive vers la même heure (ou à 18:00 si c'était pendant les heures calmes).
- [ ] V15 · avec un autre compte : « Not now » → la carte disparaît et ne revient pas à la séance suivante (elle reviendra dans 14 jours, et plus jamais après 2 « Not now »).
- [ ] V15 · rappels déjà activés → plus d'invitation à la fin des séances.

Sur Mac, Safari (site Netlify) :
- [ ] V15 · « Turn on reminders » → Safari demande la permission → « Send a test notification » → la notification arrive.

Sur iPhone (iOS 16.4 ou plus) :
- [ ] V15 · dans Safari, sans installer → la carte explique « Add to Home Screen ».
- [ ] V15 · installée sur l'écran d'accueil, ouverte depuis l'icône → « Turn on reminders » → Allow → « Send a test notification » → la notification arrive, même appli fermée.
- [ ] V15 · toucher la notification → Yogia s'ouvre.

Le bandeau de mise à jour :
- [ ] V15 · publie une nouvelle version, ouvre le site avec une fenêtre ouverte (par exemple « Log in ») → le bandeau « A new version of Yogia is available » reste visible **au-dessus** de la fenêtre, et « Reload » marche.

## Le créateur de flow par IA (V16)

Avant : `005_ia.sql` exécuté, la fonction `creer-flow-ia` déployée (coller `supabase/functions/creer-flow-ia/index.ts`), et le secret `ANTHROPIC_API_KEY` rangé dans Supabase → Edge Functions → Secrets (voir les explications de la version 16). Marche en local et sur Netlify.

- [ ] V16 · déconnecté : Flows → « Create a new flow » → onglet « ✨ Ask AI » → le message « Log in (top right) to create flows with AI… ».
- [ ] V16 · connecté : l'onglet montre la zone « Your wish », 4 idées, Level, Duration et « ✨ Create my flow ».
- [ ] V16 · clique une idée, puis « Create my flow » → « The AI is designing your flow… » → après environ 20 s, le flow remplit le brouillon, avec un nom et la boîte « ✨ Tips from the AI ».
- [ ] V16 · le flow commence par Equal Standing et finit par Corpse Pose ; les postures à deux côtés ont « Right side » puis « Left side » ; la durée affichée est proche de celle choisie.
- [ ] V16 · un flow Beginner ne contient aucune posture Intermediate ou Advanced.
- [ ] V16 · modifie le flow (retire une posture), puis « Save flow » → il apparaît dans la liste, et se lance dans Practice.
- [ ] V16 · une demande qui parle d'une douleur (« my knee hurts ») → des postures douces, et un conseil qui dit d'arrêter si ça fait mal / de demander à un professionnel de santé.
- [ ] V16 · une demande hors sujet (« write me a poem ») → soit un flow normal, soit un message clair : jamais un poème.
- [ ] V16 · la 6ᵉ création en 24 heures → « You've used your 5 AI flows for today. Come back tomorrow! ».
- [ ] V16 · Supabase → Table Editor → `ia_utilisations` : une ligne par création, sans le texte de la demande.
- [ ] V16 · console.anthropic.com → Usage : le coût par création (quelques centimes).
- [ ] V16 · glisser-déposer (ordinateur) : dans la fenêtre de création, attrape une posture à la souris et pose-la ailleurs → un trait bleu-vert montre où elle va, puis l'ordre et les numéros changent.
- [ ] V16 · glisser-déposer (téléphone) : un glissement rapide fait défiler les postures ; un appui long (un tiers de seconde) attrape la posture, puis on la glisse ; près du bord, la bande défile toute seule.
- [ ] V16 · glisser-déposer : pendant qu'on glisse, les autres postures s'écartent en douceur pour faire de la place ; au lâcher, la posture glisse jusqu'à sa place.
- [ ] V16 · glisser depuis la liste « Pick poses » jusqu'au flow (le flow s'entoure de pointillés) → la posture est ajoutée à l'endroit du lâcher ; lâchée ailleurs → rien n'est ajouté ; un simple clic l'ajoute toujours à la fin.
- [ ] V16 · glisser-déposer : les boutons ‹ ✕ › et la case des respirations marchent toujours ; l'ordre est gardé après un passage par le sélecteur.
- [ ] V16 · côtés : les postures « Right side » / « Left side » ont une pastille pêche R ou L (vitrine des flows, Practice, créateur) ; dans le créateur, une posture à deux côtés a un bouton « R/L » qui passe à R, puis L, puis sans côté.
- [ ] V16 · côté gauche : le pantin est dessiné en miroir (cartes, aperçu « Next ») ; dans Practice (Sun Salutation B), il se retourne en douceur au passage de « right leg forward » à « left leg forward ».
- [ ] V16 · sélecteur (`index.html?pour=flow`) : cartes compactes (dessin, nom, niveau), 3 par ligne sur téléphone ; un clic sur le nom ouvre la fiche, avec « + Add to my flow » (et sans « Check alignment ») ; en fermant la fiche, on revient au sélecteur.

## Le bilan d'alignement par IA (V17)

Avant : `006_ia_alignement.sql` exécuté, la fonction `conseil-alignement-ia` déployée (coller `supabase/functions/conseil-alignement-ia/index.ts`), et `creer-flow-ia/index.ts` recollé. Même secret `ANTHROPIC_API_KEY`. Marche en local et sur Netlify.

- [ ] V17 · déconnecté : Alignment → la carte « ✨ AI feedback » dit « Log in (top right) to get AI feedback on your pose. », sans bouton.
- [ ] V17 · connecté, caméra éteinte : le bouton « ✨ Turn on the camera first » est grisé ; caméra allumée → « ✨ Check my pose with AI ».
- [ ] V17 · tiens la posture : « Hold still… 8 s » descend jusqu'à 0, puis « The AI is reading your angles… N s », puis « ✨ Your AI summary » (un résumé, au plus 3 points, une phrase d'encouragement) et « N AI checks left today. ».
- [ ] V17 · « What was sent to the AI » : seulement des nombres (angles en degrés), aucune image.
- [ ] V17 · hors du cadre pendant le compte à rebours → « I couldn't see you well enough… », et rien n'est compté.
- [ ] V17 · voix allumée : le bilan est lu à voix haute ; le coach vocal en direct marche toujours pendant la vérification.
- [ ] V17 · les conseils sont prudents (pas de diagnostic, jamais « va plus loin si ça fait mal »).
- [ ] V17 · le 11ᵉ bilan en 24 heures → « You've used your 10 AI checks for today. Come back tomorrow! » ; les flows par IA restent possibles (limites séparées).
- [ ] V17 · Supabase → Table Editor → `ia_utilisations` : une ligne de type « alignement » par bilan, sans les angles ni la réponse.

## Avant le lancement public

À faire avant d'ouvrir Yogia à tout le monde (et avant de la faire payer) :
- [ ] Google : une adresse email d'assistance dédiée (pas ton adresse personnelle) dans Google Auth Platform → Branding.
- [ ] Google : publier l'écran de consentement (« Publish app », passer de « Testing » à « In production »).
- [ ] Faire relire Privacy et Terms par un professionnel du droit, puis retirer le bandeau « Draft » des deux pages.
- [ ] Un vrai service d'emails (par exemple Resend) branché sur Supabase : l'envoi par défaut est limité à quelques emails par heure.
- [ ] Les offres payantes : Supabase Pro (pas de mise en pause du projet, sauvegardes) et une offre Netlify adaptée au trafic.
- [ ] L'adresse de contact des notifications (secret `VAPID_CONTACT`) : une adresse dédiée à Yogia.
- [ ] Anthropic : un plafond de dépense mensuel dans console.anthropic.com (Limits), et vérifier le coût réel par création d'un flow par IA.
- [ ] Ouvrir le site au public (retirer l'accès privé de Netlify).

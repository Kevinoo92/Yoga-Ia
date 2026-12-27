# Tests manuels de YogaVela

Les tests automatiques (`tests.html`) vérifient les calculs et les données. Cette liste couvre ce qu'ils ne peuvent pas vérifier : la caméra, la voix, l'affichage, les clics. Coche chaque case quand le résultat attendu est bon.

**Avant de commencer :** dans le Terminal, dans le dossier Yoga-Ia, lance `npx serve`, puis ouvre les adresses ci-dessous (elles commencent toutes par `http://localhost:3000/`). Si une page montre une ancienne version, recharge avec Cmd + Maj + R.

## À tester dès que possible

Ce qui est installé mais pas encore essayé pour de vrai (à cocher, puis à retirer de cette liste) :
- [ ] V17 · le bilan d'alignement par IA, avec la vraie caméra et le vrai Claude (en local, connecté) : voir la section « Le bilan d'alignement par IA (V17) » plus bas. Avant : `006_ia_alignement.sql` exécuté, `conseil-alignement-ia` déployée, `creer-flow-ia` recollée.
- [ ] V17 · les conseils sont-ils justes pour la posture ? Essayer Chair Pose, Warrior II et Downward-Facing Dog, une fois bien placé et une fois exprès mal placé.
- [ ] V17 · Supabase → `ia_utilisations` : les lignes « alignement » apparaissent, et les flows par IA marchent toujours.
- [ ] Côtés R/L · sur téléphone : les pastilles R / L, le bouton R/L du créateur, et dans Practice le pantin qui change de jambe (sans se retourner) au côté gauche.
- [ ] V18 · sur ton vrai téléphone : l'écran ne s'éteint plus pendant une séance, et le mode « focus » (voir la section V18).
- [ ] Une fois tout bon en local : un seul push, puis un coup d'œil à Netlify → Usage (les crédits).

## 0. Les tests automatiques

- [ ] `tests.html` → la page affiche « 450 tests passed, 0 failed ».

## Poses (`index.html`)

- [ ] V3 · `index.html` → la bannière YogaVela, le menu et « Log in / Sign up » sont en haut.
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
- [ ] V7 · passe ton Mac en mode sombre (Réglages Système → Apparence) → YogaVela passe en bleu nuit, tout reste lisible.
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
- [ ] V10 · iPhone (Safari) : bouton Partager → « Sur l'écran d'accueil » → l'icône YogaVela (un lotus) apparaît ; en l'ouvrant, YogaVela s'affiche en plein écran, sans la barre de Safari.
- [ ] V10 · Android (Chrome) : menu ⋮ → « Installer l'application » (ou « Ajouter à l'écran d'accueil ») → même résultat.
- [ ] V10 · sur ordinateur → rien n'a changé : le menu est toujours en haut, pas de barre en bas.

## Les vrais comptes avec Supabase (V11)

Avant : le script `supabase/migrations/001_init.sql` a été exécuté dans Supabase, et les adresses de retour sont réglées (voir les explications de la version 11).

- [ ] V11 · « Sign up » avec ton vrai email → message « We sent a confirmation link… » ; l'email arrive (regarde aussi dans les spams).
- [ ] V11 · clique sur le lien de l'email → tu reviens sur YogaVela, connecté : ton nom est en haut à droite.
- [ ] V11 · Supabase → Table Editor → profiles → une ligne avec ton nom.
- [ ] V11 · crée un flow → il apparaît dans Supabase → Table Editor → flows, et sur ton téléphone une fois connecté avec le même compte.
- [ ] V11 · termine une séance → une ligne dans seances, et le Dashboard la compte (sur l'ordinateur ET sur le téléphone).
- [ ] V11 · « Log out », puis « Log in » avec un mauvais mot de passe → « Wrong email or password » ; avec le bon → connecté.
- [ ] V11 · « Forgot password? » → un email arrive ; le lien ouvre YogaVela avec la fenêtre « Choose a new password » ; le nouveau mot de passe marche.
- [ ] V11 · si tu avais des flows ou des séances sur cet appareil avant : à la première connexion, la fenêtre « Keep your progress? » les propose ; « Import » les ajoute au compte.
- [ ] V11 · menu du compte → « Export my data » → un fichier yogavela-my-data.json se télécharge, avec tes flows et tes séances.
- [ ] V11 · déconnecté (invité) → tu peux toujours créer des flows ; ils restent sur cet appareil.
- [ ] V11 · deux comptes différents → chacun ne voit que ses propres flows et séances.

## Hors-ligne (V12)

Avant : la version 12 est poussée, et tu as ouvert YogaVela une fois avec internet (c'est là que le service worker garde la copie).

- [ ] V12 · sur le site en ligne, menu du compte → tout en bas, « Version 2026-… » (et en bas de la page Dashboard).
- [ ] V12 · iPhone : ajoute YogaVela à l'écran d'accueil, ouvre-la une fois avec internet, puis active le mode avion → YogaVela s'ouvre quand même, avec la pastille « Offline » en haut.
- [ ] V12 · en mode avion → Poses, Flows, Practice et Dashboard s'ouvrent ; une séance Practice se lance et la voix fonctionne.
- [ ] V12 · ouvre une fois Alignment avec internet et allume la caméra ; ensuite, en mode avion, la caméra et les conseils marchent aussi.
- [ ] V12 · connecté et en mode avion : termine une séance → « your session is saved on this device and will sync later » ; crée un flow → « will sync when you're back online ».
- [ ] V12 · désactive le mode avion → la pastille « Offline » disparaît ; la séance et le flow apparaissent dans Supabase (Table Editor) et sur ton autre appareil, une seule fois.
- [ ] V12 · après un nouveau « Push origin », rouvre YogaVela → le bandeau « A new version of YogaVela is available » apparaît ; « Reload » affiche la nouvelle version (le numéro change dans le menu du compte).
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
- [ ] V14 · en local (`npx serve`, http://localhost:3000) : « Continue with Google » → la page de Google s'ouvre → choisis ton compte → retour sur YogaVela, connecté, avec ton prénom en haut à droite.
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
- [ ] V15 · « Send a test notification » → la notification « YogaVela » arrive en quelques secondes (vérifie que les notifications de Chrome sont autorisées dans Réglages Système → Notifications).
- [ ] V15 · clic sur la notification → YogaVela s'ouvre sur la page Practice.
- [ ] V15 · change l'heure (par exemple dans 30 minutes, arrondie à la demi-heure), décoche un jour, « Save settings » → « Saved ».
- [ ] V15 · à l'heure choisie (sans avoir pratiqué aujourd'hui), le rappel arrive (à 15 minutes près) ; `rappels_envois` a une nouvelle ligne.
- [ ] V15 · fais une séance, puis attends l'heure le lendemain : pas de 2ᵉ rappel le même jour, et aucun rappel un jour où tu as déjà pratiqué.
- [ ] V15 · « Turn off » → « Reminders are off » ; la ligne a disparu de `push_abonnements`.
- [ ] V15 · bloque les notifications de YogaVela dans Chrome → la carte explique comment les autoriser à nouveau.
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
- [ ] V15 · toucher la notification → YogaVela s'ouvre.

Le bandeau de mise à jour :
- [ ] V15 · publie une nouvelle version, ouvre le site avec une fenêtre ouverte (par exemple « Log in ») → le bandeau « A new version of YogaVela is available » reste visible **au-dessus** de la fenêtre, et « Reload » marche.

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
- [ ] V16 (revu en V19) · côté gauche : de profil, le pantin regarde toujours du même côté, la jambe de devant devient celle de derrière (cartes, aperçu « Next ») ; dans Practice (Sun Salutation B), il change de jambe en douceur de « right leg forward » à « left leg forward ». De face (Triangle…), il est dessiné en miroir.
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

## Une interface plus agréable et complète (V18)

**Practice**
- [ ] V18 · `seance.html?flow=sun-a&tours=3` → « 3 rounds » est choisi, le compteur dit « Round 1 of 3 · Step 1 of 31 · … · 1:48 left ».
- [ ] V18 · pendant la séance, un cercle derrière le pantin gonfle et dégonfle au rythme de la respiration ; il ne bouge pas avec « Réduire les animations » (réglages d'accessibilité).
- [ ] V18 · ⏮ et ⏭ passent à la posture précédente ou suivante ; sur ordinateur, Espace = Start / Pause, flèches ← → = posture précédente / suivante.
- [ ] V18 · sur téléphone, Start → la bannière, la barre d'onglets et « Up next » disparaissent, le pantin grandit ; Pause → tout revient.
- [ ] V18 · sur téléphone, une tenue longue (Savasana) : l'écran ne se met pas en veille.
- [ ] V18 · à la fin : 🎉, « Well done! », les minutes et les postures, la série (dès 2 jours), les nouveaux badges, « How do you feel? » (3 choix), « ↻ Practice again », « Back to flows », « See my progress → ».
- [ ] V18 · une fiche ouverte pendant la séance n'a pas de bouton qui fait quitter la page.

**Flows**
- [ ] V18 · la page Flows (groupes changés en V34, voir à la fin) contient les séances complètes (Morning Wake-Up 10 min, Evening Unwind 12 min, Gentle Back Care 10 min, Strong & Steady 18 min).
- [ ] V18 · chaque carte a le niveau (pêche), la durée, le nombre d'étapes et 2 parties du corps ; sur téléphone, ▶ Play est à droite du titre.
- [ ] V18 · avec un ancien brouillon, « Create a new flow » → « You have an unsaved draft… » avec « Continue » et « Start fresh ».
- [ ] V18 · au téléphone, les boutons ‹ ✕ › du créateur sont faciles à toucher (42 px).

**Poses**
- [ ] V18 · le filtre « Level » (Beginner, Intermediate, Advanced) marche avec les autres.
- [ ] V18 · recherche : « hips », « back », « hamstring », « a pose for my legs » trouvent des postures ; « warior » propose « Did you mean Warrior? ».
- [ ] V18 · sur téléphone, les filtres sont rangés derrière « Filters » (« Filters (2) » quand 2 sont choisis) et la recherche reste en haut en défilant.
- [ ] V18 · les conseils d'une carte montrent le premier conseil sur 2 lignes entières.
- [ ] V18 · fiche : ‹ 3 / 70 › (et les flèches du clavier) passe à la posture voisine ; « ▶ Practice this pose » lance le lecteur avec cette posture (des deux côtés si besoin) ; « + Add to a new flow » ouvre le créateur avec la posture.
- [ ] V18 · la croix ✕ des fenêtres fait 44 px.

**Progress et connexion**
- [ ] V18 · le menu et l'onglet du bas disent « Progress », la page « Your progress ».
- [ ] V18 · sans séance : « Welcome to your practice 🌿 », deux séances conseillées et « ▶ Start your first practice », sans cartes vides.
- [ ] V18 · après des séances : le calendrier (12 semaines, aujourd'hui entouré en pêche), « This month » avec l'objectif réglable (30 à 300 min), les ressentis, les badges (gagnés en couleur, les autres en gris avec la façon de les gagner).
- [ ] V18 · la fenêtre de connexion n'a plus de bouton « Continue with Apple ».

## Les idées inventives (V19)

**Today (la page d'accueil)**
- [ ] V19 · l'adresse du site (`/`) et le logo ouvrent Today ; sur téléphone, la barre d'onglets montre Today, Poses, Flows, Align, Progress.
- [ ] V19 · premier passage : le quiz pose 3 questions (une à la fois) ; « Skip » le ferme ; « Change my answers » le rouvre.
- [ ] V19 · le titre dit « Good morning / afternoon / evening » selon l'heure (avec ton prénom si tu es connecté), et ta série.
- [ ] V19 · « Today's session » change selon ton but, ton temps et l'heure ; un débutant ne se voit jamais proposer une séance Advanced ; « ▶ Start » ouvre Practice avec le bon flow et le bon nombre de tours.
- [ ] V19 · « Today's pose » : la même toute la journée, une autre demain ; « Learn more » ouvre la fiche, « ▶ Practise it » ouvre Practice.
- [ ] V19 · un programme : « ▶ Start day 1 » → à la fin de la séance, « ✓ Day 1 of 7… done » ; de retour sur Today, le rond 1 est plein et « Done for today ✓ » s'affiche.

**Flows et Practice**
- [ ] V19 · Flows → « Traditional series » → « Ashtanga Primary Series » (environ 88 min, toute la série dans l'ordre traditionnel : elle utilise la respiration Ashtanga de 8 s ; dans Practice, la liste du rythme passe à « Ashtanga breath (8 s) » pour ce flow, et revient à ton réglage pour les autres) ; « Hamstring Release » est dans « Complete sessions ».
- [ ] V19 · Practice → « Calm breath (4 s) » : le temps restant s'allonge, le cercle respire plus lentement ; le choix reste après un rechargement.
- [ ] V19 · « 🔕 Bell off » → « 🔔 Bell on » : une cloche douce tout de suite, puis à chaque posture tenue 3 respirations ou plus (pas pendant les salutations rapides) et à la fin.
- [ ] V19 · fond sonore « Ocean waves » ou « Soft rain » : il démarre avec Start, s'arrête en douceur avec Pause et à la fin ; il n'empêche pas d'entendre la voix.
- [ ] V19 · la liste « Voice » : « automatic » choisit la plus belle voix anglaise de l'appareil ; en changer fait entendre une phrase d'essai. Sur iPhone : Réglages → Accessibilité → Contenu énoncé → Voix → Anglais → télécharger une voix « Premium » ou « Enhanced » (par exemple Ava), puis la choisir dans YogaVela.
- [ ] V19 · Savasana : à la fin d'une séance, une musique douce démarre (réglage « 🌙 Savasana: soft music », par défaut), s'arrête en douceur avec Pause et à la fin ; « silence » la coupe.
- [ ] V19 · « 🌙 Savasana: guided + music » (voix allumée) : la voix guide la détente (bras, respiration, jambes, ventre, épaules, visage), sans parler par-dessus l'annonce, puis « Slowly deepen your breath… » avant la fin.
- [ ] V19 · Flows → « Guided Relaxation » (5 min) : toujours guidée, même si le réglage est sur « soft music ».
- [ ] V19 · Poses : 141 postures (« 141 of 141 poses »). Les 42 dernières (Bird of Paradise, Crescent Lunge, Standing Bow, Gate, Fire Log, Thunderbolt, Banana, Frog, Tabletop, Lizard, Rabbit, Tiger, Wild Thing, Firefly, Flying Pigeon, Forearm Stand, Peacock, Rooster, Tripod Headstand…) ont un dessin lisible.
- [ ] V19 · Les 29 premières ajoutées : Les nouvelles (Marichyasana B et D, Kurmasana, Garbha Pindasana, Supta Konasana, Karnapidasana, Pindasana, Uttana Padasana, Yoga Mudra, Utpluthih…, puis Easy Pose, Hero, Happy Baby, Legs Up the Wall, Reverse Warrior, Goddess, Half Splits, Splits, Dolphin, Puppy, Sphinx, Thread the Needle…) ont un dessin lisible, en profil et de face quand il y en a une.
- [ ] V19 · le pantin : les parties qui travaillent sont en pêche (Practice, fiche avec « Targeted area(s): … », Today), en clair et en sombre.

## Les variantes des postures (V20)

- [ ] Poses : 245 postures (« 245 of 245 poses ») ; les cartes d'une posture qui a une famille affichent « ↕ 2 variations » (par exemple).
- [ ] Fiche de Tree Pose : en bas, « Variations · Tree » avec « Easier » (Kickstand Tree) et « More challenging » (Half Bound Lotus Forward Bend) ; un clic ouvre la fiche de la variante dans la même fenêtre, et on peut revenir par la variante.
- [ ] Fiche de Plank Pose : Plank on the Knees en « Easier », Forearm Plank, Knees-Chest-Chin et Four-Limbed Staff en « More challenging ».
- [ ] Sur téléphone : la rangée de variantes défile au doigt, les cartes se touchent facilement.
- [ ] Dans le créateur de flow (« Pick poses ») : ouvrir la fiche d'une posture, passer à une variante, puis « + Add to my flow » ajoute bien la variante.
- [ ] Les 42 nouvelles variantes (Revolved Chair, Figure Four, Ragdoll Fold, Downward Dog with Bent Knees, Three-Legged Dog, Plank on the Knees, Forearm Plank, Side Plank on the Knee, Low Cobra, Half Locust, Supported Camel, One-Legged Bridge, One-Legged Wheel, Equestrian Lunge, Revolved Crescent Lunge, Lizard on the Knee, Humble Warrior, Airplane Warrior III, Sugarcane Pose, Kickstand Tree, Standing Knee to Chest, Half Boat, Reclining Hero, Easy Seated Twist, Half Lotus, Reclining Pigeon, Sleeping Pigeon, Mermaid Pose, Wide Child's Pose, Half Shoulder Stand, Headstand Preparation, One-Legged Dolphin, Side Crow, Balancing Table, Half Happy Baby, One Knee to Chest, Reverse Table, Supported Side Angle…) ont un dessin lisible, en profil et de face quand il y en a une.
- [ ] Après avoir recollé `creer-flow-ia/index.ts` dans Supabase : « ✨ Ask AI » peut proposer les nouvelles variantes (par exemple « an easy flow for beginners » → Plank on the Knees, Half Boat…).

## Pantin, profil de pratique, Vinyasa et Hatha (V21)

- [ ] Premier lancement (navigateur vidé) : Today envoie vers la page « Welcome to YogaVela » (bienvenue.html), barre de progression, pas de barre d'onglets sur téléphone. « Skip for now » ramène à Today, qui ne renvoie plus jamais au questionnaire. Today n'affiche plus de questionnaire. Fin : « You're all set », « ▶ Start day 1 », « Go to Today ».
- [ ] La séance du jour change si on a fait ce flow hier (le profil n'est qu'un point de départ).
- [ ] Dans le questionnaire : « ‹ Back » revient en arrière ; les questions à plusieurs choix (buts, zones) ont « Next » ; « Skip this question » pour les zones ; « Skip the rest » termine.
- [ ] Question du temps : 15 minutes, 30 minutes, 1 hour, More than an hour. Avec « 1 hour », la séance du jour et le plan enchaînent plusieurs flows (« Morning Wake-Up + Strong & Steady + Evening Unwind ») ; Practice les joue à la suite, avec une seule position de départ et Savasana seulement à la fin.
- [ ] Chaque carte de programme montre, sous la phrase du jour, les flows qui vont s'ouvrir et leur vraie durée ; Practice affiche le même titre et la même durée.
- [ ] Un programme commencé (ou le plan du profil) apparaît en petit sous le bonjour de Today (« 📅 Back care week · Day 2 of 5 ») ; un clic descend jusqu'aux programmes ; après la séance du jour : « 1 of 5 days done ✓ ».
- [ ] À la fin : la carte « Your first 2 weeks » apparaît en premier dans les programmes (2, 3 ou 5 séances par semaine selon la réponse), avec « ▶ Start day 1 » ; finir la séance dans Practice coche le jour.
- [ ] Le questionnaire ne se refait pas : plus de lien « Edit my practice profile » ni « My practice profile » ; ouvrir bienvenue.html après avoir répondu ramène à Today.
- [ ] Crédits (V22, après 007_credits.sql) : invité → « Turn on camera » ouvre « Unlock YogaVela » avec « Create my free account ». Nouveau compte → « ✦ 20 credits » dans la bannière. Allumer la caméra (Alignment ou Practice) → 17. Un bilan IA → 14 ; un flow IA → 12. Avec moins de 3 crédits : la caméra ne s'allume pas, « Unlock YogaVela » s'ouvre (Premium annuel mis en avant, packs), un clic sur une offre affiche « test mode: nothing is charged ». Premium (SQL en bas de 007) → « ✦ Premium » et plus rien n'est décompté.
- [ ] Practice (V23) : les postures s'enchaînent en tournant (le corps se plie aux hanches, les bras et les jambes ne rétrécissent plus) ; ⏮ ⏭ en ronds, « ▶ Start » / « ❚❚ Pause » ; Restart, Voice, Live coaching et Bell dans un seul plateau (2 × 2 sur téléphone) ; « ⚙️ Session settings » déplie le rythme, les tenues, l'interrupteur et les listes (son, voix, personnage) ; sur téléphone, le haut de la page ne garde que le flow et les tours. Le bouton du flow ouvre « Choose a flow » : groupes, niveau, style, durée et premières postures ; un clic change de flow (1 round).
- [ ] Flows (V23) : la fenêtre « New flow » est plus grande sur ordinateur.
- [ ] Revue mobile (V23), sur téléphone : le haut de Practice ne montre que « 🌊 Vinyasa », le flow et les tours ; les commandes ne cachent plus le personnage avant « Start ».
- [ ] Practice (V23) : ⏭ sur la dernière posture d'une séance commencée affiche le bilan ; moins d'une minute pratiquée : « Sessions shorter than a minute aren't added to your progress ».
- [ ] Today (V23) : après avoir commencé une séance puis quitté Practice, « ▶ Continue … · Step 7 of 35 » ; un clic reprend à cette étape (« Resume »). La carte disparaît après la fin de la séance ou « Restart ».
- [ ] Align et Practice (V23) : au-dessus de « Turn on camera », le coût (invité : « needs a free account » ; connecté : « 3 credits per camera session · you have 17. » ; Premium : « included »).
- [ ] Poses (V23) : « warior » montre les postures Warrior avec « Showing results for “Warrior” ».
- [ ] Flows (V23), téléphone : les flows sont repliés au premier passage ; un flow déplié reste déplié ; les deux styles en deux petites cartes.
- [ ] Today (V23) : la séance conseillée montre ses premières postures en petit.
- [ ] Flows, création (V23), téléphone : « Pick poses » en grille de 3 colonnes ; « ✨ Ask AI » pour un invité : 3 exemples et « Create a free account ».
- [ ] Téléphone (V23) : la feuille « Unlock YogaVela » (pastille des crédits) commence bien en bas de l'écran, la croix est visible.
- [ ] Practice (V23) : dans le rythme, « Custom… » ouvre un curseur (2 à 10 s, « 6 s per breath · 10 breaths a minute ») ; « Use this pace » change le temps restant et ajoute « Custom: 6 s » dans la liste (gardé après un rechargement) ; « Cancel » remet le choix d'avant. Pour l'Ashtanga, « Auto » dit « recommended for this flow (8 s) ».
- [ ] Practice (V23) : l'interrupteur « Longer holds on key poses » (dans « ⚙️ Session settings ») : allumé, le Pigeon, les inversions et les étirements profonds durent 1,5 fois plus longtemps (« Hold for 12 breaths · key pose »), pas Savasana ni les postures de repos ; le temps restant augmente ; gardée après un rechargement.
- [ ] Practice (V23) : liste « Holds » sous le rythme : « as planned » ou 3, 5, 8, 10, 15 breaths. Les tenues changent (le temps restant aussi), les transitions d'une respiration et Savasana non ; on reste sur la même étape ; le choix revient après un rechargement.
- [ ] Personnage (V23) : dans Poses, une femme habillée (débardeur, legging, queue de cheval) ; dans Practice, liste « 🧍 Figure » : Woman / Man seulement, et changer redessine tout de suite le personnage (et ceux de la page). Liste « 💇 Hair » juste en dessous : par défaut cheveux longs (femme) et courts (homme) ; ses choix changent avec le personnage, et la coiffure choisie revient après un rechargement. Vérifier Crow (mains au sol, genoux sur les bras, pieds levés), la Chandelle et la Charrue (visage vers le haut), en mode sombre, et les zones travaillées en corail (fiche, Practice).
- [ ] Listes déroulantes (V22) : dans Practice, chaque liste (flow, tours, rythme, son, Savasana, voix, pantin) s'ouvre à nos couleurs, avec ✓ sur le choix actuel ; au clavier (Tab, flèches, Entrée, Échap, taper « ka » pour Karen) ; sur téléphone, la liste monte du bas ; un choix change bien la séance. Plus de voix « Bulles », « Bouffon », « Mauvaises nouvelles »… dans la liste Voice. Les listes des rappels (Progress) et de « ✨ Ask AI » aussi.
- [ ] Stripe (V22, mode test, après 008_stripe.sql et le déploiement des 2 fonctions) : « Unlock YogaVela » → « 10 credits » ouvre la page Stripe ; carte de test 4242 4242 4242 4242 (date future, CVC au choix) → retour « Thank you! » et +10 crédits en quelques secondes. Premium annuel → « ✦ Premium » ; rouvrir « Unlock YogaVela » → « Manage my subscription » ouvre le portail Stripe ; annuler l'abonnement → Premium jusqu'à la fin de la période (ou aussitôt si annulé tout de suite). « Cancel » sur la page Stripe → « Payment cancelled », rien de facturé. Stripe → Webhooks : les messages sont en 200.
- [ ] Stripe Managed Payments (V25, après 010_remboursements_stripe.sql ; webhook abonné à `checkout.session.completed`, `checkout.session.async_payment_succeeded`, `customer.subscription.created`, `customer.subscription.updated`, `customer.subscription.deleted`, `charge.refunded`) : le prix affiché par Stripe est exactement celui de YogaVela, TVA comprise ; rembourser un pack de test depuis le tableau de bord → ses crédits sont repris ; rembourser Premium en entier (sans annuler avant) → Premium s'arrête, et l'abonnement est « Annulé » dans Stripe.
- [ ] Alignment (V21) : Tree Pose, Warrior 2, Triangle, Goddess… se vérifient **de face** ; les autres **de profil**. De face pour une posture de profil → « Turn sideways to the camera for this pose. » (et l'inverse).
- [ ] Alignment : pieds cachés → « Step back a little: I need to see your feet. » ; trop loin → « Come a little closer » ; au bord → « Move back to the middle ».
- [ ] Alignment : la note « Alignment 86% · best 92% » s'affiche ; un petit écart est en orange (« Almost: … ») et le coach vocal ne le dit pas ; les points du squelette sont verts, orange ou rouges ; les mesures ne sautent plus d'une image à l'autre.
- [ ] Alignment : la page « Change pose » propose 142 postures (42 avant la version 41, 67 en version 42).
- [ ] Practice, Savasana (par exemple le flow « Guided Relaxation ») : l'écran devient un paysage calme en fondu, avec la musique douce, une phrase, un rond qui respire et le temps qui reste ; le paysage change toutes les 45 s. « Pause » met la séance en pause et ferme l'écran ; « Hide » (ou Échap) le ferme, la séance continue. Sur téléphone, il couvre tout l'écran. Avec « réduire les animations », rien ne bouge.
- [ ] Practice : la liste « 🧍 Figure » change le pantin (neutral, woman, man), et le choix reste après un rechargement.
- [ ] Flows → Complete sessions : les 7 nouvelles séances à thème (Hips & Lower Back, Shoulders & Neck Release, Deep Rest for Sleep, Gentle Flow, Heart-Opening Backbends, Core & Balance, Full Body Flow), de 24 à 40 min, avec des étapes « Counter pose » après les flexions arrière et les efforts.
- [ ] Pantin « Woman » : chignon, hanches plus larges ; « Man » : cheveux courts, épaules plus larges ; « Neutral » : comme avant. Le choix vaut sur toutes les pages (Poses, Flows, Practice, Today), en clair et en sombre, de profil et de face.
- [ ] Le dos du pantin se courbe dans les flexions arrière (Wheel, Camel, Cobra, Upward Dog, Bow, Bridge) et s'arrondit dans Cat, Child's Pose, Forward Fold.
- [ ] Zones à ménager « Knees » : la fiche de Reclining Hero affiche la note « 💛 You asked to go easy on your knees… » ; la posture du jour évite les genoux. « Pregnancy » : la note conseille de demander à son médecin ou sa sage-femme. Rien de cela n'est envoyé en ligne (onglet Réseau des outils du navigateur).
- [ ] La main tient vraiment le pied (Dancer, Bow, Hand to Big Toe, Reclining Hand to Big Toe, Happy Baby, Camel, Seated Forward Bend…), aussi sur le côté gauche ; sur le dos, la tête et les épaules touchent le sol (Supine Twist, Bridge, Happy Baby) ; dans la Charrue, les jambes passent au-dessus de la tête.
- [ ] Flows : le bandeau « 🌊 Vinyasa / 🪷 Hatha » en haut, et un badge de style sur chaque flow.
- [ ] Création d'un flow : à partir de 2 postures, le bandeau « This flow is Vinyasa / Hatha » change quand on modifie les respirations.
- [ ] Création d'un flow Vinyasa de 6 postures ou plus, toutes à 1 respiration : « Flow advice » conseille de tenir quelques postures 3 à 5 respirations ; le conseil disparaît quand Downward Dog et un guerrier passent à 5 respirations, et le flow reste « Vinyasa ».
- [ ] Practice : sous le titre, le style du flow ; la liste du rythme commence par « Auto: Hatha breath (4 s) » ou « Auto: Vinyasa breath (2.5 s) » (un flow créé : « …, holds 4 s ») ; choisir un autre rythme le garde pour la suite ; Ashtanga reste à 8 s ; Guided Relaxation dure 5 min.

## YogaVela, le nouveau décor (version 27)

- [ ] Le nom « YogaVela » et le logo (un lotus) sur toutes les pages, dans l'onglet du navigateur et sur l'écran d'accueil du téléphone (supprimer l'ancienne icône puis l'ajouter de nouveau).
- [ ] Le lotus flotte dans les en-têtes, devant le chakra de la page (chaque page a le sien) ; le ciel change : matin, jour, soir (dès 17 h), nuit avec la lune et les étoiles (dès 21 h).
- [ ] Les sept chakras en bas de chaque page ; sur un grand écran, aussi dans la marge de gauche, et le Om à droite.
- [ ] Today : la bannière « Today's yoga fact » change chaque jour ; « Another one » en montre une autre, avec le chakra ou le Om qui correspond.
- [ ] Appuyer sur un bouton fait un rond dans l'eau ; avec « Réduire les animations », plus rien ne bouge.
- [ ] Flows et Practice sur téléphone : le chakra ne cache aucun bouton. Tout reste lisible en clair et en sombre.
- [ ] Align et Practice : caméra éteinte, un viseur dessiné ; allumée, la vidéo le recouvre entièrement.

## La bibliothèque revue et agrandie (version 28)

- [ ] Poses : chercher « lion », « frog », « scorpion », « side bend » : les nouvelles postures sortent.
- [ ] Filtre Movement : 19 postures en mouvement ; leurs deux formes s'alternent sans saut.
- [ ] Fiche de Low Lunge : les variantes « Low Lunge Twist » et « Low Lunge Quad Stretch » apparaissent.
- [ ] Practice : lancer une nouvelle posture seule (« ▶ Practice this pose »), côté droit puis côté gauche.
- [ ] Warrior II, Half Moon, Triangle, Child's Pose : les pieds et les mains touchent le sol.
- [ ] Après le redéploiement de `creer-flow-ia` : demander un flow à l'IA ; il peut contenir une nouvelle posture.

## Les postures à risque (version 29)

- [ ] Poses → Filters → Safety « ⚠️ High risk » : 36 postures, toutes avec la mention rouge.
- [ ] Fiche de Headstand : l'encadré rouge explique pourquoi ; celle de Child's Pose n'en a pas.
- [ ] Practice, une posture à risque seule : la phrase rouge est sous le nom, et disparaît pour une autre posture.
- [ ] Créer un flow avec Headstand : « Flow advice » prévient.
- [ ] Après le redéploiement de `creer-flow-ia` : l'IA ne propose jamais de posture à risque.

## Revue complète de l'expérience (version 30)

- [ ] Practice : pendant une séance, changer d'onglet 30 s, revenir : le temps a continué normalement
- [ ] Passer presque toutes les postures avec ⏭, puis finir : seul le temps vraiment pratiqué est compté
- [ ] À la fin (« Well done! »), changer le rythme ou les tours : pas de plantage
- [ ] Commencer un jour de programme, quitter, « ▶ Continue » sur Today, finir : le jour est noté comme fait
- [ ] Flows : « Edit » sur un de tes flows, changer le nom, « Save changes » : pas de deuxième flow
- [ ] Flows : « ✎ Make my own version » sur Morning Wake-Up : une copie, l'original ne change pas
- [ ] « Delete » et « Cancel » posent une question avant d'effacer
- [ ] Création : chercher « hips » puis « warior » dans « Pick poses » : des résultats
- [ ] Align (connecté) : « Turn off camera », puis la rallumer : 3 crédits en tout, pas 6
- [ ] Refuser la caméra : un message simple, aucun crédit dépensé
- [ ] Compte de test : « Edit » un flow en ligne, le retrouver sur un autre appareil

## L'appli iPhone et Android (version 24)

Sur un vrai téléphone (le `.apk` d'essai de GitHub Actions, puis TestFlight) :
- [ ] L'icône (un lotus) est nette, l'écran de démarrage est bleu-vert avec le logo, puis Today s'ouvre.
- [ ] Rien n'est caché par l'encoche ou la barre du bas, en clair et en sombre.
- [ ] Practice : la voix parle (aussi avec le bouton silencieux de l'iPhone), la liste « Voice » marche, l'écran ne s'éteint pas pendant une tenue longue.
- [ ] Align : l'autorisation de la caméra s'affiche avec notre phrase, le squelette suit le corps, 3 crédits sont dépensés.
- [ ] Mode avion : l'appli démarre, une séance se lance.
- [ ] Android : le bouton retour ferme d'abord la fenêtre ouverte.
- [ ] « Continue with Google » : le navigateur s'ouvre, puis on revient connecté. Annuler → un message, pas de blocage.
- [ ] « Export my data » : la feuille de partage s'ouvre.
- [ ] Premier lancement : les notifications sont demandées une seule fois. Une fois connecté : Progress → « Send a test notification » arrive, et la toucher ouvre YogaVela.
- [ ] Sans clé RevenueCat : « Purchases aren't open yet ». Avec : le prix du magasin, un achat d'essai ajoute les crédits, « Restore purchases » marche.

## Avant le lancement public

À faire avant d'ouvrir YogaVela à tout le monde (et avant de la faire payer) :
- [ ] Google : une adresse email d'assistance dédiée (pas ton adresse personnelle) dans Google Auth Platform → Branding.
- [ ] Google : publier l'écran de consentement (« Publish app », passer de « Testing » à « In production »).
- [ ] Faire relire Privacy et Terms par un professionnel du droit, puis retirer le bandeau « Draft » des deux pages.
- [ ] Un vrai service d'emails (par exemple Resend) branché sur Supabase : l'envoi par défaut est limité à quelques emails par heure.
- [ ] Les offres payantes : Supabase Pro (pas de mise en pause du projet, sauvegardes) et une offre Netlify adaptée au trafic.
- [ ] L'adresse de contact des notifications (secret `VAPID_CONTACT`) : une adresse dédiée à YogaVela.
- [ ] Anthropic : un plafond de dépense mensuel dans console.anthropic.com (Limits), et vérifier le coût réel par création d'un flow par IA.
- [ ] Retirer le secret Supabase `REVENUECAT_ESSAIS` (sinon les faux achats donnent de vrais crédits).
- [ ] Ouvrir le site au public (retirer l'accès privé de Netlify).

## Postures expertes (version 31)

- [ ] Poses : le filtre « Safety » → « ⚠️ Expert » montre 40 postures, chacune avec le badge violet et la ligne « With a teacher only. Start with: … »
- [ ] Poses : Splits, Lotus Pose, Handstand, King Pigeon, Eight-Angle Pose et Foot Behind the Head ont le badge « ⚠️ Expert »
- [ ] Fiche d'une posture experte : l'encadré violet dit exactement « Practice with a qualified teacher. Warm up first and never force. »
- [ ] Fiche : un clic sur un bouton « Start with: » ouvre la variante plus facile dans la même fenêtre
- [ ] Fiche de Handstand : les deux badges (Expert et High risk) et les deux encadrés
- [ ] Mode sombre : le badge et l'encadré violets se lisent bien
- [ ] Practice d'une posture experte : la phrase violette avec la variante plus facile (rouge si elle est aussi à risque)
- [ ] Créateur de flow : « · ⚠️ Expert » sous le nom dans « Pick poses », et un conseil « ⚠️ Expert pose » dans « Flow advice »
- [ ] Today : profil « More than 2 years », plusieurs jours de suite : jamais la Série 1 ni une posture experte comme posture du jour
- [ ] ✨ Ask AI (connecté) : demander « splits and lotus » : l'IA propose des variantes plus faciles, jamais Splits ni Lotus

## Cadre de la caméra en couleur (version 32)

- [ ] Align, sur téléphone posé au sol : caméra allumée, personne devant → cadre rouge et « No one in view »
- [ ] On entre à moitié dans l'image (pieds cachés) → cadre orange, « ⚠️ Step back », et les points des pieds clignotent en bas de l'image
- [ ] Trop loin → « ⚠️ Come closer » ; coupé sur le bord gauche de l'écran → « ⚠️ Move right » (et l'inverse) : vérifier que le sens est le bon en se regardant
- [ ] Lumière éteinte → cadre rouge et « More light needed »
- [ ] Tout le corps visible → cadre vert, « ✓ Whole body in view », deux notes douces, la voix « You're in frame » (si la voix est allumée) et une petite vibration (Android)
- [ ] Sur iPhone : le son et la voix marchent aussi
- [ ] On sort et on revient tout de suite : pas de nouvelle annonce avant 8 secondes
- [ ] La couleur ne clignote pas quand on bouge un peu
- [ ] Practice avec la caméra : le même cadre, aussi pendant le mode « focus » sur téléphone
- [ ] « Turn off camera » : le cadre coloré et la pastille disparaissent


## Correction personnalisée (version 33)

- [ ] Align, compte connecté : tenir une posture qui a des règles (Warrior II) au moins 3 secondes, puis changer de posture ou éteindre la caméra : Progress → « 🎯 My alignment » montre la posture, « 1 check » et la note
- [ ] Après 3 vérifications avec le même défaut : « Your usual point: … » dans My alignment, l'encadré 🎯 au-dessus de la caméra dans Align, la pastille « Your usual point » sur le conseil, et le coach dit « Remember: … »
- [ ] Profil de pratique débutant : moins de corrections à la voix, petites erreurs en orange plutôt qu'en rouge ; avancé : corrections plus fréquentes
- [ ] « ✨ AI feedback » : « What was sent to the AI » mentionne le niveau, les dernières notes et le point habituel ; le bilan en tient compte (après le redéploiement de conseil-alignement-ia)
- [ ] « Save it in my account too » (après la migration 011) : se connecter sur un autre appareil → l'historique arrive ; décocher → confirmation, la copie du compte est effacée, l'appareil garde tout
- [ ] Sans la migration 011 : cocher la case → message « Syncing isn't set up on the server yet », la case se décoche
- [ ] « Delete my alignment history » → confirmation, la section est vide
- [ ] « Export my data » contient `alignmentHistory` ; « Delete my account » efface l'historique de l'appareil
- [ ] Privacy : le paragraphe « Your alignment history » est là

## Page Flows et salutations au soleil (version 34)

- [ ] Flows : dans l'ordre « Your flows », « Recommended flows », « Traditional flows » ; les boutons du haut (All, Your flows…) ne montrent que leur groupe
- [ ] Avec un profil de pratique : les flows conseillés sont classés, « ★ For you » sur les 3 premiers ; sans profil, l'ordre habituel
- [ ] Sans flow créé : « Your flows (0) » → « Create my first flow » ouvre la création
- [ ] Traditional flows : Sun Salutation A, B, Hatha Sun Salutation (23 étapes, fentes basses des deux côtés), puis Ashtanga
- [ ] Create a new flow : un clic sur une vignette de salutation ajoute toutes ses postures ; « Undo » les retire ; avant Savasana si le flow finit par Savasana
- [ ] Créer un flow : il apparaît dans « Your flows » et la page défile jusqu'à lui
- [ ] Practice → « Choose a flow » : les mêmes groupes, dans le même ordre

## Alignment Check-up (version 35)

Avant : migration 012 lancée et `conseil-alignement-ia` redéployée dans Supabase.

- [ ] Align → « Alignment Check-up » : 3 ou 4 postures du niveau, jamais « Expert » ni « High risk » ; « Other poses » en propose d'autres
- [ ] Avec un point habituel dans « My alignment » : une de ces postures est proposée, avec « Your usual point »
- [ ] Start, sur un vrai téléphone posé au sol : la voix annonce la posture, la tenue démarre quand le corps est bien vu, « Switch sides » à 15 s, puis la suivante ; l'écran reste allumé
- [ ] Sortir de l'image : le temps attend
- [ ] 5 crédits en moins une seule fois ; rien en Premium ; « Stop » avant la fin d'une posture : on recommence sans repayer
- [ ] Récapitulatif : note par posture, « Work on this first » ; les postures passées ne sont pas notées
- [ ] « Get my AI summary » : compris (aucun crédit en plus), un seul bilan pour tout le check-up
- [ ] Progress → My alignment : les postures du circuit y sont, à la date du jour

## Durée des flows (version 36)

- [ ] Créer un flow de 12 postures : la durée affichée est celle du chronomètre « left » de Practice
- [ ] Ajouter des postures courtes (Cat Pose, Cow Pose…) : la durée ne baisse plus
- [ ] Practice → Session settings → Holds « 10 breaths » : les durées des cartes de Flows augmentent aussi

## Deux côtés, installation et visuel (version 37)

- [ ] New flow : choisir Tree Pose ajoute deux étapes, « Right side » puis « Left side » ; pareil en la faisant glisser ou depuis la bibliothèque
- [ ] Practice, un flow créé : « Get into the pose » pendant 5 s, puis le cercle de respiration démarre ; rien de tel dans les flows de YogaVela
- [ ] Mode sombre : la fiche d'une posture et « New flow » sont bleu-vert, pas noires
- [ ] « Contact us » (bas de page et menu du compte) ouvre un email vers la bonne adresse
- [ ] En ligne : une adresse au hasard (/abc) montre « Page not found »
- [ ] Après l'ouverture du site au public : partager le lien dans WhatsApp montre l'image et le texte

## Bienvenue, page publique, aide et erreurs (version 38)

- [ ] Dans une fenêtre privée, l'adresse du site montre la page publique ; « Start for free » ouvre la bienvenue.
- [ ] Les 3 pages de bienvenue défilent avec « Next » et « ‹ Back » ; « Skip intro » va aux questions.
- [ ] Après le questionnaire, l'adresse du site ouvre directement Today.
- [ ] Align → « 📱 How to place your phone » ouvre la bonne question de l'aide.
- [ ] Installer le téléphone comme sur le dessin : le cadre passe au vert (le vrai test du guide).
- [ ] Sur un vieux téléphone, Poses et Flows défilent sans attendre ; les personnages apparaissent à temps.
- [ ] Au clavier, la première touche Tab montre « Skip to content ».
- [ ] VoiceOver (iPhone) ou TalkBack (Android) : Today, une séance et Align sont compréhensibles.
- [ ] Après la migration 013 : la requête en haut de `013_erreurs.sql` montre les erreurs reçues.

## Sur un vrai iPhone (version 39)

- [ ] Align, téléphone droit : tout le corps se voit dans le cadre, de la tête aux pieds, quand il passe au vert.
- [ ] Tourner le téléphone pendant la vérification : le cadre et le squelette suivent.
- [ ] Practice : la consigne, le nom et le temps restant se voient au-dessus de Pause ; pareil téléphone couché.
- [ ] Practice avec la caméra : la vidéo est en haut, avec son cadre de couleur.
- [ ] ▶ ⏮ ⏭ sont des dessins à nos couleurs, pas des carrés bleus.
- [ ] La voix parle dès « Start » ; essayer aussi avec le bouton silencieux.
- [ ] Verrouiller puis rouvrir le téléphone pendant Savasana : la musique revient.
- [ ] L'écran reste allumé pendant une tenue longue, dans Safari puis depuis l'icône de l'écran d'accueil.
- [ ] Depuis l'icône : rien ne passe sous l'encoche ; la caméra s'allume ; les rappels s'activent.
- [ ] New flow : le clavier ouvert ne cache pas le champ ; « Save flow » reste visible en bas.

## Préparation du lancement (version 40)

- [ ] Page publique : la section « Follow YogaVela » est cachée ; après avoir rempli `RESEAUX_YOGAVELA` (config.js), elle montre un bouton par compte, qui ouvre le bon profil dans un nouvel onglet
- [ ] Pied de page : « Legal notice » ouvre les mentions légales ; tous les `[À COMPLÉTER]` sont remplis avant le lancement (mentions légales, Privacy, Terms)
- [ ] Premium (compte de test) : « ✦ Premium » → « Cancel my subscription » ouvre la page Stripe de résiliation (après le redéploiement de `paiement-stripe`)
- [ ] Menu du compte d'une personne Premium : la ligne « Cancel my subscription » est là ; elle n'y est pas sans Premium
- [ ] Appli : « Cancel my subscription » ouvre les abonnements d'Apple ou de Google ; se déconnecter puis acheter avec un autre compte crédite le bon compte
- [ ] Apple activé dans Supabase : le bouton « Continue with Apple » apparaît (au-dessus de Google), la connexion revient sur YogaVela, sur le site et dans l'appli iPhone
- [ ] Emails : créer un compte de test et demander « Forgot password? » : les deux emails sont aux couleurs de YogaVela, boutons qui marchent sur téléphone (Gmail, Mail d'Apple)
- [ ] Today : le programme « Calm evenings » (5 soirs) se lance et coche ses jours
- [ ] Série 1 d'Ashtanga : Supta Kurmasana arrive juste après Tortoise, avec la note « Only if Tortoise is easy for you »

## Version 41 (idées du comparatif)

- [ ] Progress, après quelques vérifications à la caméra sur plusieurs semaines : la carte « My alignment score » montre le score, « … a month ago, … today (+…) » et 12 barres ; « 📤 Share my progress » partage une image carrée (téléphone) ou la télécharge (ordinateur)
- [ ] Today et Flows : « 🎲 Surprise me » ouvre la fenêtre ; 10 / 20 / 30 min, une zone, un style : la séance s'ouvre dans Practice avec la bonne durée environ ; la même adresse redonne la même séance
- [ ] Surprise me avec des zones à ménager dans le profil : aucune posture sur ces zones
- [ ] Align : les nouvelles postures avec règles (Sphinx, Bow, Half Splits, Tabletop…) donnent des conseils ; Legs Up the Wall n'est jamais dans un Check-up
- [ ] Après la migration 014 : un nouveau compte voit « ✦ Free trial · 7 days left » ; la caméra et l'IA ne coûtent rien ; « Cancel my subscription » n'apparaît pas ; s'abonner pendant l'essai est possible (après le redéploiement de `paiement-stripe`) ; à la fin de l'essai, retour aux 20 crédits
- [ ] Practice : « 📺 TV view » met la séance en grand (personnage à gauche, texte à droite) ; la première fois, l'aide dit comment partager l'écran ; « ✕ Exit TV view » et Échap en sortent ; essayer avec AirPlay (iPhone) et « Caster » (Chrome)
- [ ] Appli (après l'installation du plugin santé) : Progress → « ❤️ Apple Health » ; l'allumer demande la permission ; une séance terminée apparaît dans Santé → Pleine conscience
- [ ] Voix enregistrée (après `node scripts/creer-voix.js --fournisseur …`) : la liste Voice propose « 🎙️ YogaVela voice (recorded) » ; une annonce entière est dite par la voix enregistrée, jamais un mélange ; sans réseau, une phrase déjà entendue est redite
- [ ] Pied de page : « 🌐 Français (beta) » passe l'interface en français, « 🌐 English » revient ; les onglets, Today, Practice, Flows et Progress sont en français ; les noms et textes des postures restent en anglais (deuxième étape)
- [ ] En français, la voix est française pour « Inspire », les tenues, Savasana guidée et le coach habituel ; les noms des postures sont dits en sanskrit

## Version 42 (français complet, programmes sur Flows, point habituel, santé)

- [ ] Petit iPhone (SE, 375 × 667) : pendant une séance, rien ne dépasse et on n'a pas besoin de défiler ; le temps restant reste visible au-dessus des boutons
- [ ] Flows : la section « Programs » montre les programmes (le plan « Your first 2 weeks » s'il existe) ; « ▶ Start day 1 » ouvre la bonne séance ; un jour fait se coche aussi dans Today
- [ ] Practice avec la caméra, sur une posture où tu as un point habituel (3 vérifications sur 5) : « 🎯 Your usual point in … » s'affiche pendant la tenue, et la voix dit « Remember: … » ; rien pendant les transitions ; caché sur téléphone pendant la séance si la place manque
- [ ] Appli (iPhone puis Android) : Progress → « Save my sessions to Apple Health / Health Connect » demande la permission ; une séance terminée apparaît dans Santé → Pleine conscience (Android : Health Connect → Pleine conscience)
- [ ] « 🌐 Français » : les postures (noms, conseils, bienfaits, précautions, variantes), les flows, les programmes et les faits yoga sont en français ; les noms sanskrits ne changent pas
- [ ] En français : Help, Privacy, Terms et Legal notice sont entièrement en français (bannière « Traduction de la version anglaise » sur Privacy et Terms) ; `help.html#camera` ouvre toujours la bonne question
- [ ] En français : le bilan d'alignement (Check-up), « Comment poser le téléphone », le questionnaire, la fin de séance, les rappels, l'écran « Unlock YogaVela » (dates en français), la page publique et la page introuvable
- [ ] Revenir en anglais (« 🌐 English ») : tout revient en anglais, y compris les pages de texte
- [ ] Relecture du français par une personne francophone (tutoiement, termes de yoga) avant le lancement

### Version 42 (suite, 26 décembre 2026) : le Yin et la voix en deux tons

- [ ] Les 7 postures Yin (Seal, Ankle Stretch, Cat Pulling Its Tail, Supported Fish avec son coussin lilas, Winged Dragon, Twisted Dragon, Shoelace Forward Fold) : fiche, côté gauche, dans les séances Yin, en français
- [ ] « ✨ Ask AI » peut proposer ces nouvelles postures (creer-flow-ia redéployée le 26 décembre 2026)
- [ ] Practice → « ⚙️ Session settings » : avec la voix YogaVela, la liste « Tone » (automatique, doux, dynamique) ; le ton choisi s'entend dans tous les flows ; la liste est cachée en français ou avec une voix du téléphone
- [ ] Revue du 26 décembre : sur iPhone SE, le bouton « Next » de la bienvenue reste visible en bas ; dans une séance Yin, « Next » montre le nom Yin (Butterfly, Dragon…) ; en français, les compteurs de la bienvenue, la pastille du programme et les noms lus par le lecteur d'écran sont traduits

- [ ] Flows : trois styles en haut (Vinyasa 2,5 s, Hatha 4 s, Yin 5 s) ; puce « Yin flows (4) » ; le groupe « Yin flows » montre 4 séances (Short Yin Reset, Yin for the Spine, Yin Before Sleep, Yin for Deep Hips)
- [ ] Profil de pratique avec « 🌙 Slow and deep, long holds (Yin) » : sur Flows, le groupe Yin passe juste après « Your flows » ; Today propose plus souvent une séance Yin
- [ ] Practice d'un flow Yin : « 🌙 Yin » sous le titre, « Hold for 3 minutes », le nom Yin dans la ligne du nom sanskrit (« Butterfly », « Dragon · Right side »), le rebond de 30 s, le réglage « Holds » ne raccourcit pas les tenues ; rythme « Auto : recommended (5 s) »
- [ ] Surprise me : style « 🌙 Yin » ; « Core » se grise en Yin ; la séance commence assise, ne contient aucune posture debout, finit par une torsion et Savasana
- [ ] Créer un flow avec 3 postures au sol tenues 20 respirations ou plus : le bandeau dit « This flow is Yin »
- [ ] Recherche : « butterfly », « dragon », « swan », « caterpillar » trouvent la bonne posture
- [ ] Programme « Yin week » (Today et Flows) : 5 jours, uniquement des séances Yin ; un jour fait se coche
- [ ] Français : « Tiens 3 minutes », « Repos, 30 secondes », « Papillon », « Cygne endormi · Côté gauche », « Flows Yin »
- [ ] Voix enregistrée (après l'enregistrement complet) : ton doux en Hatha, Yin et relaxation ; ton dynamique en Vinyasa et Ashtanga ; la relaxation reste douce dans tous les styles

## Version 43 : plus de postures vérifiées à la caméra

- [ ] Sur un vrai téléphone, quelques nouvelles postures : Humble Warrior, Revolved Chair, Standing Crescent Moon (de face), Marichyasana C, Half Locust : les corrections sont justes et pas trop bavardes.
- [ ] Cacher une jambe (derrière un meuble, ou sortie de l'image) : le coach ne dit rien sur cette jambe, la note ne baisse pas.
- [ ] Mauvaise lumière : le coach se tait plutôt que de donner une fausse correction.
- [ ] Le bilan « ✨ AI feedback » marche sur une nouvelle posture (`conseil-alignement-ia` redéployé le 26 décembre 2026).
- [ ] En français : les nouvelles corrections sont dites en français (« Penche-toi un peu plus sur le côté »).
- [ ] Surprise me : le choix « 60 min » donne une séance d'environ une heure (Vinyasa, Hatha et Yin).
- [ ] Practice, voix allumée, posture tenue 5 respirations ou plus : d'abord comment se placer, « Get into the pose » quelques secondes, puis le nom et « Hold for … breaths » ; pendant la tenue, les conseils un par un, sans couper le coach de la caméra.
- [ ] Enchaînement rapide (salutation, Vinyasa) : seulement le nom ; côté gauche et 2e tour : les consignes redites seulement pour une tenue de 8 respirations ou plus.
- [ ] Pause pendant « Get into the pose » puis reprise : les consignes sont redites ; reprise après : le nom et les respirations, une seule fois.
- [ ] En français : la description et les conseils sont dits en français.
- [ ] Dessins : dans Lizard, Malasana, Crow et Wide-Legged Forward Fold, les bras passent derrière la jambe la plus proche (mains à l'intérieur des pieds).

### Audit du 27 décembre 2026

- [ ] Practice sur téléphone, avant la séance : ⏮ Start ⏭ collé au-dessus de la barre d'onglets ; les options restent en dessous.
- [ ] « Get into the pose » : la description de la posture s'affiche sous le nom, puis le nom sanskrit revient ; rien ne défile (iPhone SE, couché).
- [ ] Align : posture choisie compacte, vidéo éteinte en petit bandeau, bouton juste dessous ; allumée, la vidéo reprend sa taille ; la carte du Check-up est en bas.
- [ ] Invité : un essai de 60 s du coach caméra par appareil (Align ou Practice, pas le Check-up) ; à la fin, caméra éteinte, message et fenêtre « Unlock YogaVela ».
- [ ] Today en français : la raison de la séance conseillée est traduite (« Pour te détendre et mieux dormir… »).

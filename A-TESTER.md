# À tester (plan du 28 décembre 2026)

Le plan des prochains tests, du plus important au moins important. La liste complète, page par page,
reste dans `TESTS-MANUELS.md` ; ce fichier dit seulement par où commencer.

Avant de commencer, dans le Terminal (une commande à la fois) :
```bash
cd ~/Documents/GitHub/Yoga-Ia
```
```bash
npx serve
```
Puis ouvrir Google Chrome sur `http://localhost:3000`.

---

## 1. La caméra sur ton vrai corps : le banc d'essai (environ 30 min, LE plus important)

C'est l'argument de vente principal, et elle n'a jamais été essayée sur une vraie personne.

- [ ] Ouvrir `http://localhost:3000/banc/index.html`, autoriser la caméra, cliquer sur « 📷 Webcam ».
- [ ] Se placer : Mac posé bas, à 2 ou 3 m, lumière devant toi, tout le corps visible (le « Score » affiche
      une note).
- [ ] Enregistrer les 42 prises de la liste (`banc/LISEZ-MOI.md`, partie 4) : pour chaque posture, une
      bien faite et une avec l'erreur indiquée.
- [ ] Dire à Claude « les vidéos sont dans Téléchargements ».

Ensuite, sans toi, Claude range les vidéos, lance `node scripts/banc-camera.mjs`, puis corrige les règles
jusqu'à ce que tout passe.

**À noter pendant la séance** (une phrase suffit, Claude s'en servira) :
- une correction fausse (le coach dit de plier le genou alors qu'il est plié) ;
- une correction qui arrive trop tard ou trop souvent ;
- une posture où le squelette « décroche » (bras ou jambes qui sautent).

## 2. La voix enregistrée (environ 10 min)

L'enregistrement tourne dans l'onglet « Enregistrement voix 3 » de l'appli Claude. Claude vérifie d'abord
que les 4 voix sont complètes.

- [ ] Practice, **Morning Wake-Up** (Vinyasa), personnage femme : la voix de Sage, ton dynamique.
- [ ] Practice, **Evening Unwind** (Hatha) : ton doux. Pour une posture tenue longtemps : d'abord comment
      se placer, « Get into the pose », puis le nom et « Hold for … breaths », puis les conseils un par un.
- [ ] Changer le personnage pour l'homme : la voix de Ballad.
- [ ] « ⚙️ Session settings » → « Tone » : Soft, puis Dynamic, s'entendent bien.
- [ ] Savasana guidée : voix douce, calme.
- [ ] Une phrase qui sonne faux ou robotique ? Noter la phrase exacte : Claude la refait (quelques centimes).

## 3. La caméra dans l'appli (environ 15 min, sur le Mac puis sur l'iPhone)

Avec ton compte (le coach caméra a besoin d'un compte).

- [ ] **Align** → Warrior II, puis Chair Pose : le cadre passe au vert, les conseils sont justes.
- [ ] **Practice** → un flow avec la caméra allumée : le coach corrige pendant les longues tenues, jamais
      par-dessus l'annonce de la posture.
- [ ] **Correction visuelle** : faire une erreur exprès (genoux tendus dans Chair Pose, bras bas dans
      Warrior II) : le membre devient rouge, le bon placement apparaît en pointillés verts, avec une flèche
      qui montre le geste. C'est lisible de loin ? Ça ne clignote pas trop ?
- [ ] Cacher une jambe derrière un meuble : le coach ne dit rien sur cette jambe.
- [ ] **Alignment Check-up** (en haut d'Align) : 3 ou 4 postures, puis le récapitulatif et le résumé IA.
- [ ] « ✨ AI feedback » sur une posture : le bilan arrive et il est sensé.

### Après le test du 28 décembre 2026 (remarques de Kevin)
- [ ] Align, caméra allumée, téléphone au sol : la voix dit de reculer, puis « Get ready », le nom et comment se placer, puis « Now hold the pose… » et les conseils un par un.
- [ ] « ✨ Check my pose with AI » : 10 s de décompte (« Get back on your mat… ») avant la mesure, puis « Hold still for 8 seconds », puis « Done ».
- [ ] « 🌬️ Breathe » (carte de Today) : un exercice de 3 min, la voix (Inhale / Hold the breath / Exhale), la cloche, puis la séance dans Progress.
- [ ] « 🔗 Connect a TV » : ouvrir yoga-ia-yvkl.netlify.app/tv.html sur la télé ou l'ordinateur, « Show my code », taper le code sur le téléphone (Practice, Align, Check-up) ; la séance en grand et la voix sur la télé, le squelette et les corrections ; « Disconnect », puis la télé redonne un code.
- [ ] QR code (30 décembre 2026) : sur la page télé (yoga-ia-yvkl.netlify.app/tv), viser le QR code avec l'appareil photo de l'iPhone, toucher le lien : Practice s'ouvre et se relie tout seul (« 📺 Connected to your TV »).
- [ ] Mémoire : après une première liaison (QR ou code), fermer la page télé, la rouvrir (« Show my code ») avec Practice ouvert sur le téléphone : ils se relient tout seuls, sans compte ni code.
- [ ] Même compte : connecté·e à YogaVela sur l'ordi ET le téléphone, ouvrir /tv sur l'ordi (« Show my code »), puis Practice sur le téléphone : la liaison se fait toute seule, sans code.
- [ ] Sur l'ordi, dans Chrome ou Edge : « ⬇️ Install YogaVela TV on this computer » (page télé) et « ⬇️ Install YogaVela » (bas de page) ouvrent la fenêtre d'installation ; l'appli installée s'ouvre en fenêtre à part. (Pas de bouton dans Safari : c'est normal.)
- [ ] « 📺 TV view » dans Align et le Check-up, avec la recopie de l'écran sur une télé : la vidéo et les conseils en grand, la voix sur la télé.
- [ ] En haut d'Align : « 🎯 One pose / 🔁 Check-up » ; la carte « Alignment Check-up » sous le bouton de la caméra.

## 4. Sur ton iPhone (quand le site sera en ligne, ou avec l'appli de test)

La liste « Sur un vrai iPhone (version 39) » de `TESTS-MANUELS.md` :
- [ ] Align, téléphone debout : tout le corps visible dans le cadre.
- [ ] Practice : tout tient à l'écran, sans défiler ; la voix marche, même avec le bouton silencieux.
- [ ] L'écran reste allumé pendant une longue tenue.
- [ ] Les rappels s'activent depuis l'icône de l'écran d'accueil.

Pour cela, il faudra mettre la nouvelle version en ligne : relancer les builds Netlify et pousser (Claude te
guidera), ou construire l'appli de test.

## 5. Les nouveautés récentes (quand tu as le temps)

Dans `TESTS-MANUELS.md`, les sections :
- « Version 42 (suite) : le Yin et la voix en deux tons » ;
- « Version 43 : plus de postures vérifiées à la caméra ».
- « Audit du 27 décembre 2026 » (ci-dessous en résumé) :
  - [ ] Practice sur iPhone, avant de commencer : la ligne ⏮ Start ⏭ reste visible au-dessus des onglets.
  - [ ] Pendant « Get into the pose » : les consignes pour se placer s'affichent aussi à l'écran (utile son coupé).
  - [ ] Align : le bouton « Turn on camera » se voit sans défiler, juste sous la vidéo.
  - [ ] Sans compte (navigation privée) : « Try the camera coach free for 60 seconds » ; la caméra s'éteint au bout d'une minute et propose de créer un compte ; un 2e essai demande un compte.
  - [ ] Les durées : la carte d'un flow, Today et le temps restant de Practice disent la même chose.

---

## Ce qui reste à faire de ton côté (pas des tests)

- Les mentions légales : l'adresse, le SIRET, le téléphone, le médiateur (à voir avec le juriste).
- La relecture de Privacy et Terms par un juriste.
- Les comptes Apple Developer (99 $/an) et Google Play (25 $), quand tu es prêt à lancer.
- Relier les domaines au site : le guide est dans `DOMAINES-LISEZ-MOI.md`.
- Le commit dans GitHub Desktop.

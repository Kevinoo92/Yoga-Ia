# Les réseaux sociaux de YogaVela

Ce dossier ne fait pas partie de l'appli : `scripts/construire.js` ne le met pas en ligne.

## Les images (`images/`)

| Fichier | Taille | Où |
|---|---|---|
| `profil.png` | 1080 × 1080 | Photo de profil : TikTok, Instagram, YouTube, X, Facebook (ils la coupent en rond : le logo est fait pour) |
| `banniere-youtube.png` | 2560 × 1440 | Bannière YouTube (sur ordinateur, seule la bande du milieu se voit : le texte y est) |
| `banniere-x.png` | 1500 × 500 | Bannière X ; aussi utilisable en couverture Facebook ou LinkedIn |
| `post-camera.png` | 1080 × 1350 | Publication Instagram (format portrait 4:5) : la caméra. C'est une **illustration**, la mention est écrite dessus |
| `post-practice.png` | 1080 × 1350 | Publication : une séance guidée |
| `post-poses.png` | 1080 × 1350 | Publication : la fiche d'une posture |
| `post-today.png` | 1080 × 1350 | Publication : la séance du jour |
| `post-savasana.png` | 1080 × 1350 | Publication : la relaxation finale |
| `story.png` | 1080 × 1920 | Story Instagram, couverture de vidéo TikTok ou Reels |

Les publications utilisent de vraies captures de l'appli (`captures/`, prises en taille iPhone).

**Pour les refaire** (par exemple après un changement de l'appli) : lancer `npx serve` à la racine, ouvrir
`http://localhost:3000/reseaux/modeles.html?modele=post-camera` (le nom de l'image, sans `.png`), et capturer
la page à la taille du tableau. Je peux le refaire en une minute.

## Bio (à copier)

**TikTok** (80 caractères au plus) :

> Yoga that sees your alignment 🪷 Guided flows · 247 poses · camera coach

**Instagram** (150 caractères au plus) :

> Yoga at home, with a coach that sees your pose 🪷
> Guided flows · 247 poses · live alignment tips
> Your video never leaves your phone ↓

**En français**, si tu vises d'abord la France :

> Le yoga qui voit ta posture 🪷 Flows guidés · 247 postures · coach caméra

> Ton yoga à la maison, avec un coach qui voit ta posture 🪷
> Flows guidés · 247 postures · conseils d'alignement en direct
> Ta vidéo ne quitte jamais ton téléphone ↓

Attention : l'appli est en anglais pour l'instant. Une bio en français pour une appli en anglais peut surprendre.

## Idées de premières publications

1. **« Pose ton téléphone comme ça »** : le dessin du guide caméra, puis le cadre qui passe du rouge au vert.
2. **Une posture par semaine** : la posture, sa variante plus facile et 3 points d'alignement (ils sont déjà dans l'appli).
3. **« L'erreur qu'on fait tous en Warrior II »** : le genou qui dépasse la cheville, la correction de l'appli.
4. **Vinyasa ou Hatha ?** La différence en 15 secondes (le bandeau des styles de la page Flows).
5. **Un flow du matin de 10 min**, filmé avec l'enregistrement d'écran de l'iPhone.
6. **Savasana** : l'écran apaisant et sa musique, 20 secondes sans parler.
7. **Le saviez-vous ?** Une info de la bannière « Today's yoga fact » (ce sont nos textes).
8. **Les coulisses** : « Je construis une appli de yoga », ce qui marche, ce qui ne marche pas encore.

TikTok et Reels préfèrent la **vidéo** : l'enregistrement d'écran d'une vraie séance vaut mieux qu'une image.

## Règles à garder

- Jamais de promesse de santé (« soigne le mal de dos », « fait maigrir »…), comme dans l'appli.
- Pas de faux avis ni de faux chiffres d'utilisateurs.
- Si une image n'est pas une vraie capture, l'écrire (« Illustration »).
- La page Privacy dit « no ads, no tracking, no analytics » : **ne jamais ajouter de pixel Meta ou TikTok
  au site** (pour mesurer les publicités) sans changer d'abord cette page.

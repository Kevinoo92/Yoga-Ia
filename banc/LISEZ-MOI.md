# Le banc d'essai de la caméra

Le but : vérifier la caméra de YogaVela sur un vrai corps, et la régler avec des chiffres. Les règles
des 142 postures n'ont été vérifiées que sur nos dessins.

Le banc n'est jamais mis en ligne. Les vidéos restent sur ce Mac : le dossier `banc/videos/` est
ignoré par Git, donc elles ne partent ni sur GitHub ni sur Netlify.

## 1. Ouvrir le banc

1. Dans le Terminal :
   ```bash
   cd ~/Documents/GitHub/Yoga-Ia
   ```
   ```bash
   npx serve
   ```
2. Dans **Google Chrome**, ouvrir `http://localhost:3000/banc/index.html` et autoriser la caméra.
3. Choisir une posture, puis cliquer sur « 📷 Webcam ». La première fois, le modèle met quelques
   secondes à se charger.

En direct, le banc montre :
- le squelette ;
- chaque règle avec son angle, sa cible et son état (ok, presque, à corriger, invisible) ;
- la note ;
- ce que dirait le coach.

## 2. Bien se placer

- **Le Mac posé bas**, sur une chaise ou au sol, l'écran incliné vers toi, à 2 ou 3 m : on doit voir
  tout le corps, mains et pieds compris. Le cadre « Score » affiche une note quand c'est bon.
- **De la lumière devant toi**, pas de fenêtre derrière toi.
- **Des vêtements près du corps**, de couleur différente du fond si possible.
- **De profil ou de face**, comme indiqué dans la liste (« View » se règle tout seul).

## 3. Enregistrer une prise

1. Choisir la posture, « Take » (*Done well*, ou *With a deliberate mistake* avec le nom de l'erreur),
   et la vue.
2. Cliquer sur « ⏺ Record ».
3. Pendant les 5 s du compte à rebours, aller se placer et prendre la posture. Puis la tenir pendant
   les 12 s de l'enregistrement.
4. La vidéo arrive dans **Téléchargements**, avec un nom qui dit tout, par exemple
   `utkatasana__erreur-knees-straight__profil__20261227153000.webm`.

À la fin, il suffit de dire à Claude « les vidéos sont dans Téléchargements » : il les range dans
`banc/videos/`.

## 4. La liste des prises (environ 30 minutes)

Pour chaque posture : une prise **bien faite**, et une prise avec **l'erreur** indiquée, faite exprès
mais sans forcer. Si une posture est inconfortable, passe-la.

### De profil (le côté du corps vers le Mac)

| Posture (liste « Pose ») | L'erreur à faire exprès | Nom de l'erreur |
|---|---|---|
| Equal Standing | bassin poussé en avant, buste penché en arrière | `leaning` |
| Chair Pose | genoux presque tendus | `knees-straight` |
| Upward Salute | bras pliés, pas au-dessus de la tête | `arms-bent` |
| Downward-Facing Dog | genoux très pliés | `knees-bent` |
| Plank Pose | hanches qui tombent vers le sol | `hips-low` |
| Cobra Pose | bras complètement tendus, épaules aux oreilles | `arms-straight` |
| Sphinx Pose | coudes loin devant les épaules | `elbows-forward` |
| Low Lunge | genou avant à peine plié | `knee-straight` |
| Warrior I | genou avant à peine plié | `knee-straight` |
| Staff Pose | dos très arrondi | `back-round` |
| Standing Forward Bend | genoux très pliés | `knees-bent` |
| Half Standing Forward Bend | dos arrondi, buste vers le bas | `back-round` |
| Boat Pose | genoux pliés, buste en arrière | `knees-bent` |
| Bridge Pose | hanches à peine levées | `hips-low` |
| Warrior III | buste trop relevé | `chest-high` |

### De face (le ventre vers le Mac)

| Posture (liste « Pose ») | L'erreur à faire exprès | Nom de l'erreur |
|---|---|---|
| Warrior II | genou avant à peine plié | `knee-straight` |
| Warrior II | bras qui tombent | `arms-low` |
| Extended Triangle | bras du haut penché, pas vertical | `arm-tilted` |
| Extended Side Angle | genou avant à peine plié | `knee-straight` |
| Tree Pose | hanche de la jambe pliée qui remonte | `hip-high` |
| Goddess Pose | genoux à peine pliés | `knees-straight` |

Bonus si tu as le temps : une prise **bien faite** de l'autre côté (jambe gauche devant) pour
Warrior II, Triangle et Low Lunge, et une prise où tu sors à moitié de l'image (`erreur-cadrage`).

## 5. Ce que Claude en fait

`node scripts/banc-camera.mjs` rejoue toutes les vidéos dans les règles de l'appli, sans fenêtre, sur
le processeur. Le site doit tourner en local (`npx serve`). Pour chaque vidéo, il vérifie :

- **Prise bien faite :** le corps est détecté au moins 80 % du temps, la note médiane est d'au moins
  70, et le coach n'invente aucune correction.
- **Prise avec erreur :** au moins une règle est « à corriger » au moins 30 % du temps, et le coach le
  dit.

Le rapport complet va dans `banc/videos/rapport.json`. Claude ajuste ensuite les règles, les marges et
les messages, puis relance jusqu'à ce que tout passe. Les vidéos servent alors de tests permanents :
on les relance après chaque changement de la caméra.

# Le Chromecast pour YogaVela

Le code est prêt (30 décembre 2026) mais **éteint** : tant que `CHROMECAST_APP_ID` est vide
dans `config.js`, aucun bouton n'apparaît et rien n'est chargé de chez Google.

## Comment ça marche

1. Sur un téléphone Android ou un ordinateur, **dans Chrome** (ou Edge), Practice, Align et le
   Check-up montrent « 📡 Cast to a TV » quand un Chromecast est sur le même Wi-Fi.
2. La personne choisit son Chromecast. Il ouvre la page `tv.html?cast=1` (l'appli
   « YogaVela TV » enregistrée chez Google).
3. Le téléphone envoie au Chromecast une séance secrète tirée au hasard ; ensuite, tout passe
   comme avec « 🔗 Connect a TV » (`ecran-tele.js`) : le téléphone filme, la télé affiche et
   parle. Jamais d'image ni de vidéo.

Limites : l'iPhone ne sait pas « caster » depuis Safari (Apple utilise AirPlay : « 📺 TV view »
et la recopie de l'écran, ou le QR code de la page télé). L'appli iPhone / Android n'a pas
encore le Cast (il demanderait un plugin à part).

Fichiers : `cast.js` (le téléphone), la fin de `tv.js` (`demarrerRecepteurCast`), `config.js`
(`CHROMECAST_APP_ID`), `netlify.toml` (`www.gstatic.com` dans la Content-Security-Policy).

## Pour l'allumer (Kevin)

1. **Le site doit être public** : un Chromecast ne peut pas se connecter à Netlify. Tant que la
   protection « Team protection » de Netlify est allumée, le Chromecast verra une page de
   connexion. À faire au moment du lancement.
2. Créer un compte sur la **Google Cast SDK Developer Console**
   (https://cast.google.com/publish) avec le compte Google de YogaVela. Google demande
   **5 $ une fois** pour ouvrir le compte de développeur.
3. « Add new application » → **Custom Receiver**. Nom : `YogaVela TV`. Adresse :
   `https://yogavela.app/tv.html?cast=1` (ou l'adresse Netlify tant que le domaine n'est pas
   relié). Google donne un **Application ID** (8 caractères, par exemple `A1B2C3D4`).
4. Pour essayer avant la publication : « Add new device » avec le numéro de série du
   Chromecast (au dos de l'appareil), puis débrancher et rebrancher le Chromecast. Compter
   15 minutes.
5. Coller l'identifiant dans `config.js` :
   `const CHROMECAST_APP_ID = "A1B2C3D4";` (ce n'est pas un secret : il est public par
   conception).
6. Commit, push, puis tester (Android + Chrome, Chromecast sur le même Wi-Fi).
7. Quand tout marche : « Publish » dans la console Google, pour que tous les Chromecast
   puissent ouvrir YogaVela TV.

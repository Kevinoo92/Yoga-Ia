// Fabrique l'icône et l'écran de démarrage des applis iPhone et Android, avec le même
// logo que le site (voir creer-icones.js). Aucun module à installer.
//
// Lancement (seulement si on change le logo) : node scripts/creer-icones-appli.js

const { ACCENT, couleurLogo, dessinerIcone, ecrirePng } = require("./creer-icones.js");

const IOS = "appli/ios/App/App/Assets.xcassets/";
const ANDROID = "appli/android/app/src/main/res/";

// Le logo seul, sur fond uni ou transparent, au centre d'une image.
// rayon : la taille du logo, en pixels.
function dessinerLogo(largeur, hauteur, rayon, fond) {
    const pixels = Buffer.alloc(largeur * hauteur * 4);
    const N = 4; // 4 × 4 points par pixel : des bords lisses
    for (let py = 0; py < hauteur; py++) {
        for (let px = 0; px < largeur; px++) {
            const i = (py * largeur + px) * 4;
            const loin = Math.hypot(px + 0.5 - largeur / 2, py + 0.5 - hauteur / 2) > rayon + 2;
            let touches = 0, somme = [0, 0, 0];
            if (!loin) {
                for (let s = 0; s < N * N; s++) {
                    const x = px + ((s % N) + 0.5) / N - largeur / 2;
                    const y = py + (Math.floor(s / N) + 0.5) / N - hauteur / 2;
                    // Le logo tient dans un rond de 39 autour du point (50, 50) de son dessin.
                    const couleur = couleurLogo(50 + (x / rayon) * 39, 50 + (y / rayon) * 39);
                    if (couleur) { touches++; somme = somme.map((v, c) => v + couleur[c]); }
                }
            }
            const part = touches / (N * N);
            for (let c = 0; c < 3; c++) {
                const logo = touches ? somme[c] / touches : 255;
                pixels[i + c] = Math.round(fond ? fond[c] + (logo - fond[c]) * part : logo);
            }
            pixels[i + 3] = fond ? 255 : Math.round(255 * part);
        }
    }
    return pixels;
}

// --- iPhone ---
// Apple arrondit lui-même les coins, et refuse la transparence.
ecrirePng(IOS + "AppIcon.appiconset/AppIcon-512@2x.png", 1024, dessinerIcone(1024, true), { transparence: false });
const demarrage = dessinerLogo(2732, 2732, 240, ACCENT);
for (const nom of ["splash-2732x2732.png", "splash-2732x2732-1.png", "splash-2732x2732-2.png"]) {
    ecrirePng(IOS + "Splash.imageset/" + nom, 2732, demarrage, { transparence: false });
}

// --- Android ---
// « foreground » : le logo seul ; Android ajoute le fond et découpe la forme. Le logo reste
// dans la zone centrale, jamais coupée.
for (const [densite, echelle] of [["mdpi", 1], ["hdpi", 1.5], ["xhdpi", 2], ["xxhdpi", 3], ["xxxhdpi", 4]]) {
    const dossier = ANDROID + "mipmap-" + densite + "/";
    ecrirePng(dossier + "ic_launcher.png", 48 * echelle, dessinerIcone(48 * echelle, false));
    ecrirePng(dossier + "ic_launcher_round.png", 48 * echelle, dessinerIcone(48 * echelle, false));
    ecrirePng(dossier + "ic_launcher_foreground.png", 108 * echelle, dessinerLogo(108 * echelle, 108 * echelle, 20 * echelle, null));
}
const TAILLES = { mdpi: [320, 480], hdpi: [480, 800], xhdpi: [720, 1280], xxhdpi: [960, 1600], xxxhdpi: [1280, 1920] };
for (const [densite, [petit, grand]] of Object.entries(TAILLES)) {
    const rayon = Math.round(petit * 0.14);
    ecrirePng(ANDROID + "drawable-port-" + densite + "/splash.png", petit, dessinerLogo(petit, grand, rayon, ACCENT), { hauteur: grand, transparence: false });
    ecrirePng(ANDROID + "drawable-land-" + densite + "/splash.png", grand, dessinerLogo(grand, petit, rayon, ACCENT), { hauteur: petit, transparence: false });
}
ecrirePng(ANDROID + "drawable/splash.png", 480, dessinerLogo(480, 320, 45, ACCENT), { hauteur: 320, transparence: false });

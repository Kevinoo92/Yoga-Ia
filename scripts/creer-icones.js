// Fabrique les icônes de l'appli (le logo de YogaVela : un lotus posé sur une vague) en PNG, pour l'écran
// d'accueil des téléphones. Aucun module à installer : on calcule chaque pixel
// nous-mêmes, puis on écrit le fichier PNG avec zlib (fourni avec Node).
//
// Lancement (seulement si on change le logo) : node scripts/creer-icones.js

const fs = require("fs");
const path = require("path");
const zlib = require("zlib");

const RACINE = path.join(__dirname, "..");

// Les couleurs du thème « Océan calme »
const ACCENT = [47, 111, 115];   // #2f6f73
const HAUT = [36, 90, 102];      // #245a66, le haut du dégradé
const BAS = [93, 156, 151];      // #5d9c97, le bas du dégradé
const PECHE = [246, 205, 187];   // #f6cdbb, les pétales du milieu
const BLANC = [255, 255, 255];

function melanger(a, b, t) {
    return a.map((valeur, i) => Math.round(valeur + (b[i] - valeur) * t));
}

// --- Le logo, dans un carré de 100 × 100 (les mêmes courbes que icone.svg et decor.js) ---

// Une courbe de Bézier, transformée en petits segments. points : 3 ou 4 points [x, y].
function tracerCourbe(points, pas = 24) {
    const trace = [];
    for (let i = 0; i <= pas; i++) {
        let reste = points;
        while (reste.length > 1) {
            reste = reste.slice(1).map((p, k) => [0, 1].map((c) => reste[k][c] + (p[c] - reste[k][c]) * (i / pas)));
        }
        trace.push(reste[0]);
    }
    return trace;
}

// Un pétale : deux courbes qui se rejoignent. « miroir » : le même, de l'autre côté.
function petale(premiere, seconde) {
    return [...tracerCourbe(premiere), ...tracerCourbe(seconde)];
}
const miroir = (forme) => forme.map(([x, y]) => [100 - x, y]);

const PETALE_BAS = petale([[50, 69], [58, 56], [71, 50], [88, 51]], [[88, 51], [83, 65], [68, 73], [50, 69]]);
const PETALE_MILIEU = petale([[50, 69], [51, 50], [60, 38], [76, 32]], [[76, 32], [81, 49], [69, 65], [50, 69]]);
const PETALE_HAUT = petale([[50, 20], [63, 34], [63, 55], [50, 69]], [[50, 69], [37, 55], [37, 34], [50, 20]]);
// Du premier plan vers le fond.
const PETALES = [[PETALE_HAUT, BLANC], [PETALE_MILIEU, PECHE], [miroir(PETALE_MILIEU), PECHE], [PETALE_BAS, BLANC], [miroir(PETALE_BAS), BLANC]]
    .map(([forme, couleur]) => {
        const xs = forme.map((p) => p[0]), ys = forme.map((p) => p[1]);
        return [forme, couleur, [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]];
    });
const VAGUE = [...tracerCourbe([[30, 80], [40, 74], [50, 80]], 14), ...tracerCourbe([[50, 80], [60, 86], [70, 80]], 14)];

// Est-ce que le point est dans la forme ? On compte les bords croisés vers la droite.
function estDans(forme, x, y) {
    let dedans = false;
    for (let i = 0, j = forme.length - 1; i < forme.length; j = i++) {
        const [xi, yi] = forme[i], [xj, yj] = forme[j];
        if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dedans = !dedans;
    }
    return dedans;
}

// Est-ce que le point est sur le trait (largeur : la moitié de son épaisseur) ?
function estSurTrait(trait, x, y, largeur) {
    for (let i = 1; i < trait.length; i++) {
        const [ax, ay] = trait[i - 1], [bx, by] = trait[i];
        const longueur = (bx - ax) ** 2 + (by - ay) ** 2 || 1;
        const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / longueur));
        if (Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)) < largeur) return true;
    }
    return false;
}

// La couleur du logo à cet endroit (x, y de 0 à 100), ou null en dehors.
function couleurLogo(x, y) {
    if (x < 11 || x > 89 || y < 19 || y > 86) return null;
    if (y > 73) return estSurTrait(VAGUE, x, y, 2) ? BLANC : null;
    // D'abord un test rapide : le point est-il dans le rectangle autour du pétale ?
    const trouve = PETALES.find(([forme, , [gauche, droite, haut, bas]]) =>
        x >= gauche && x <= droite && y >= haut && y <= bas && estDans(forme, x, y));
    return trouve ? trouve[1] : null;
}

// La couleur d'un point (x, y entre 0 et 1) : un dégradé bleu-vert, et le logo au centre.
// « fondPlein » : un carré plein (icône « maskable » et Apple) ou un rond.
function couleurPoint(x, y, fondPlein) {
    const dx = x - 0.5, dy = y - 0.5;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (!fondPlein && distance > 0.5) return null; // en dehors du rond : transparent
    return couleurLogo(x * 100, y * 100) || melanger(HAUT, BAS, (x + y) / 2);
}

// On calcule 4 × 4 points par pixel et on fait la moyenne : les bords sont lisses.
function dessinerIcone(taille, fondPlein) {
    const pixels = Buffer.alloc(taille * taille * 4);
    const N = 4;
    for (let py = 0; py < taille; py++) {
        for (let px = 0; px < taille; px++) {
            let r = 0, v = 0, b = 0, a = 0;
            for (let sy = 0; sy < N; sy++) {
                for (let sx = 0; sx < N; sx++) {
                    const c = couleurPoint((px + (sx + 0.5) / N) / taille, (py + (sy + 0.5) / N) / taille, fondPlein);
                    if (c) { r += c[0]; v += c[1]; b += c[2]; a += 1; }
                }
            }
            const i = (py * taille + px) * 4;
            pixels[i] = a ? Math.round(r / a) : 0;
            pixels[i + 1] = a ? Math.round(v / a) : 0;
            pixels[i + 2] = a ? Math.round(b / a) : 0;
            pixels[i + 3] = Math.round(255 * a / (N * N));
        }
    }
    return pixels;
}

// --- L'écriture d'un fichier PNG ---
function morceau(type, donnees) {
    const longueur = Buffer.alloc(4);
    longueur.writeUInt32BE(donnees.length);
    const typeEtDonnees = Buffer.concat([Buffer.from(type, "ascii"), donnees]);
    const crc = Buffer.alloc(4);
    crc.writeUInt32BE(zlib.crc32(typeEtDonnees));
    return Buffer.concat([longueur, typeEtDonnees, crc]);
}

// « transparence » : false pour l'App Store, qui refuse une icône avec transparence.
function ecrirePng(fichier, taille, pixels, { hauteur = taille, transparence = true } = {}) {
    const canaux = transparence ? 4 : 3;
    const entete = Buffer.alloc(13);
    entete.writeUInt32BE(taille, 0);
    entete.writeUInt32BE(hauteur, 4);
    entete[8] = 8;  // 8 bits par couleur
    entete[9] = transparence ? 6 : 2;  // rouge, vert, bleu (+ transparence)
    // Chaque ligne commence par un octet « filtre » (0 = aucun).
    const longueurLigne = taille * canaux + 1;
    const lignes = Buffer.alloc(hauteur * longueurLigne);
    for (let y = 0; y < hauteur; y++) {
        for (let x = 0; x < taille; x++) {
            const i = (y * taille + x) * 4;
            pixels.copy(lignes, y * longueurLigne + 1 + x * canaux, i, i + canaux);
        }
    }
    const png = Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), // la signature PNG
        morceau("IHDR", entete),
        morceau("IDAT", zlib.deflateSync(lignes, { level: 9 })),
        morceau("IEND", Buffer.alloc(0)),
    ]);
    fs.writeFileSync(path.join(RACINE, fichier), png);
    console.log(fichier + " (" + taille + " × " + hauteur + ")");
}

function creerIconesSite() {
    ecrirePng("icone-192.png", 192, dessinerIcone(192, false));
    ecrirePng("icone-512.png", 512, dessinerIcone(512, false));
    // « maskable » : le téléphone découpe lui-même la forme (rond, carré arrondi…),
    // donc le fond doit remplir tout le carré. Le logo reste dans la zone centrale.
    ecrirePng("icone-maskable-512.png", 512, dessinerIcone(512, true));
    // Apple arrondit lui-même les coins de l'icône.
    ecrirePng("apple-touch-icon.png", 180, dessinerIcone(180, true));
}

// Lancé directement : on fabrique les icônes du site. Appelé par creer-icones-appli.js :
// on lui prête seulement les outils de dessin.
if (require.main === module) creerIconesSite();

module.exports = { ACCENT, couleurLogo, couleurPoint, dessinerIcone, ecrirePng };

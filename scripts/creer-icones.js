// Fabrique les icônes de l'appli (le logo ◎ de Yogia) en PNG, pour l'écran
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
const PECHE = [232, 180, 160];   // #e8b4a0
const BLANC = [255, 255, 255];

function melanger(a, b, t) {
    return a.map((valeur, i) => Math.round(valeur + (b[i] - valeur) * t));
}

// La couleur d'un point (x, y entre 0 et 1) : un dégradé bleu-vert, et le
// logo ◎ en blanc au centre (un anneau et un point).
// « fondPlein » : un carré plein (icône « maskable » et Apple) ou un rond.
function couleurPoint(x, y, fondPlein) {
    const dx = x - 0.5, dy = y - 0.5;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (!fondPlein && distance > 0.5) return null; // en dehors du rond : transparent
    const fond = melanger(ACCENT, melanger(ACCENT, PECHE, 0.55), (x + y) / 2);
    const dansAnneau = distance > 0.2 && distance < 0.27;
    const dansPoint = distance < 0.085;
    return dansAnneau || dansPoint ? BLANC : fond;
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

module.exports = { ACCENT, BLANC, couleurPoint, dessinerIcone, ecrirePng };

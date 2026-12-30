// Les QR codes (30 décembre 2026, demande de Kevin) : la page télé montre un QR code ; le
// téléphone le scanne avec son appareil photo et se relie tout seul, sans rien taper.
// Fabriqués ici, sans bibliothèque ni service en ligne : rien ne quitte l'appareil.
// Fonctions pures, testées. Mode « octets », correction d'erreurs « M » (15 % du code peut
// être abîmé ou caché), versions 1 à 10 (jusqu'à 213 caractères : largement assez pour une
// adresse). Suit la norme ISO/IEC 18004.

// Pour chaque version (1 à 10), en correction M : codes de correction par bloc, et la taille
// des blocs de données.
const BLOCS_QR_M = [
    null,
    { correction: 10, blocs: [16] },
    { correction: 16, blocs: [28] },
    { correction: 26, blocs: [44] },
    { correction: 18, blocs: [32, 32] },
    { correction: 24, blocs: [43, 43] },
    { correction: 16, blocs: [27, 27, 27, 27] },
    { correction: 18, blocs: [31, 31, 31, 31] },
    { correction: 22, blocs: [38, 38, 39, 39] },
    { correction: 22, blocs: [36, 36, 36, 37, 37] },
    { correction: 26, blocs: [43, 43, 43, 43, 44] },
];

// Les centres des petits carrés d'alignement, par version.
const ALIGNEMENTS_QR = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34],
    [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50]];

const VERSION_QR_MAX = 10;

// --- Le corps fini GF(256), pour les codes de correction (Reed-Solomon) ---
const EXP_QR = new Array(512);
const LOG_QR = new Array(256);
(() => {
    let x = 1;
    for (let i = 0; i < 255; i += 1) {
        EXP_QR[i] = x;
        LOG_QR[x] = i;
        x <<= 1;
        if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i += 1) EXP_QR[i] = EXP_QR[i - 255];
})();

function multiplierQr(a, b) {
    if (a === 0 || b === 0) return 0;
    return EXP_QR[LOG_QR[a] + LOG_QR[b]];
}

// Les codes de correction d'un bloc de données (nombre de codes : « taille »).
function correctionQr(donnees, taille) {
    // Le polynôme générateur : (x - α^0)(x - α^1)…(x - α^(taille-1)).
    let generateur = [1];
    for (let i = 0; i < taille; i += 1) {
        const suivant = new Array(generateur.length + 1).fill(0);
        for (let j = 0; j < generateur.length; j += 1) {
            suivant[j] ^= generateur[j];
            suivant[j + 1] ^= multiplierQr(generateur[j], EXP_QR[i]);
        }
        generateur = suivant;
    }
    const reste = new Array(taille).fill(0);
    for (const octet of donnees) {
        const facteur = octet ^ reste[0];
        reste.shift();
        reste.push(0);
        for (let j = 0; j < taille; j += 1) reste[j] ^= multiplierQr(generateur[j + 1], facteur);
    }
    return reste;
}

// Le texte en octets (UTF-8).
function octetsQr(texte) {
    return Array.from(new TextEncoder().encode(String(texte)));
}

// La plus petite version qui contient ce texte, ou null s'il est trop long.
function versionQrPour(nombreOctets) {
    for (let version = 1; version <= VERSION_QR_MAX; version += 1) {
        const capacite = BLOCS_QR_M[version].blocs.reduce((a, b) => a + b, 0) * 8;
        const bitsCompteur = version < 10 ? 8 : 16;
        if (4 + bitsCompteur + nombreOctets * 8 <= capacite) return version;
    }
    return null;
}

// Les codes de données (avant correction) : mode, longueur, octets, fin, remplissage.
function donneesQr(octets, version) {
    const capacite = BLOCS_QR_M[version].blocs.reduce((a, b) => a + b, 0);
    const bits = [];
    const ajouter = (valeur, longueur) => {
        for (let i = longueur - 1; i >= 0; i -= 1) bits.push((valeur >>> i) & 1);
    };
    ajouter(0b0100, 4);
    ajouter(octets.length, version < 10 ? 8 : 16);
    for (const octet of octets) ajouter(octet, 8);
    ajouter(0, Math.min(4, capacite * 8 - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    const codes = [];
    for (let i = 0; i < bits.length; i += 8) codes.push(parseInt(bits.slice(i, i + 8).join(""), 2));
    for (let remplissage = 0; codes.length < capacite; remplissage += 1) codes.push(remplissage % 2 === 0 ? 0xec : 0x11);
    return codes;
}

// Les blocs, leurs corrections, puis tout entrelacé, comme le veut la norme.
function codesFinauxQr(donnees, version) {
    const { correction, blocs } = BLOCS_QR_M[version];
    const blocsDonnees = [];
    let debut = 0;
    for (const taille of blocs) {
        blocsDonnees.push(donnees.slice(debut, debut + taille));
        debut += taille;
    }
    const blocsCorrection = blocsDonnees.map((bloc) => correctionQr(bloc, correction));
    const resultat = [];
    const plusLong = Math.max(...blocs);
    for (let i = 0; i < plusLong; i += 1) {
        for (const bloc of blocsDonnees) if (i < bloc.length) resultat.push(bloc[i]);
    }
    for (let i = 0; i < correction; i += 1) {
        for (const bloc of blocsCorrection) resultat.push(bloc[i]);
    }
    return resultat;
}

// Les 8 masques : un module (x = colonne, y = ligne) est inversé quand la condition est vraie.
const MASQUES_QR = [
    (x, y) => (x + y) % 2 === 0,
    (x, y) => y % 2 === 0,
    (x) => x % 3 === 0,
    (x, y) => (x + y) % 3 === 0,
    (x, y) => (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0,
    (x, y) => ((x * y) % 2) + ((x * y) % 3) === 0,
    (x, y) => (((x * y) % 2) + ((x * y) % 3)) % 2 === 0,
    (x, y) => (((x + y) % 2) + ((x * y) % 3)) % 2 === 0,
];

// Les 15 bits d'information de format (correction M = 00, puis le masque), protégés.
function bitsFormatQr(masque) {
    const donnees = (0b00 << 3) | masque;
    let reste = donnees;
    for (let i = 0; i < 10; i += 1) reste = (reste << 1) ^ ((reste >>> 9) * 0x537);
    return ((donnees << 10) | reste) ^ 0x5412;
}

// Les 18 bits de version (versions 7 et plus).
function bitsVersionQr(version) {
    let reste = version;
    for (let i = 0; i < 12; i += 1) reste = (reste << 1) ^ ((reste >>> 11) * 0x1f25);
    return (version << 12) | reste;
}

function grilleQr(version, codes, masque) {
    const taille = version * 4 + 17;
    const modules = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const fixe = Array.from({ length: taille }, () => new Array(taille).fill(false));
    const poser = (x, y, noir) => {
        if (x < 0 || y < 0 || x >= taille || y >= taille) return;
        modules[y][x] = noir;
        fixe[y][x] = true;
    };
    // Les lignes de synchronisation.
    for (let i = 0; i < taille; i += 1) {
        poser(6, i, i % 2 === 0);
        poser(i, 6, i % 2 === 0);
    }
    // Les trois grands carrés des coins (avec leur bord blanc).
    for (const [cx, cy] of [[3, 3], [taille - 4, 3], [3, taille - 4]]) {
        for (let dy = -4; dy <= 4; dy += 1) {
            for (let dx = -4; dx <= 4; dx += 1) {
                const distance = Math.max(Math.abs(dx), Math.abs(dy));
                poser(cx + dx, cy + dy, distance !== 2 && distance !== 4);
            }
        }
    }
    // Les petits carrés d'alignement.
    const centres = ALIGNEMENTS_QR[version];
    const dernier = centres.length - 1;
    for (let i = 0; i < centres.length; i += 1) {
        for (let j = 0; j < centres.length; j += 1) {
            if ((i === 0 && j === 0) || (i === 0 && j === dernier) || (i === dernier && j === 0)) continue;
            for (let dy = -2; dy <= 2; dy += 1) {
                for (let dx = -2; dx <= 2; dx += 1) {
                    poser(centres[i] + dx, centres[j] + dy, Math.max(Math.abs(dx), Math.abs(dy)) !== 1);
                }
            }
        }
    }
    // Le format (posé une première fois pour réserver sa place) et la version.
    const poserFormat = (bits) => {
        const bit = (i) => ((bits >>> i) & 1) === 1;
        for (let i = 0; i <= 5; i += 1) poser(8, i, bit(i));
        poser(8, 7, bit(6));
        poser(8, 8, bit(7));
        poser(7, 8, bit(8));
        for (let i = 9; i < 15; i += 1) poser(14 - i, 8, bit(i));
        for (let i = 0; i < 8; i += 1) poser(taille - 1 - i, 8, bit(i));
        for (let i = 8; i < 15; i += 1) poser(8, taille - 15 + i, bit(i));
        poser(8, taille - 8, true);
    };
    poserFormat(0);
    if (version >= 7) {
        const bits = bitsVersionQr(version);
        for (let i = 0; i < 18; i += 1) {
            const noir = ((bits >>> i) & 1) === 1;
            const a = taille - 11 + (i % 3);
            const b = Math.floor(i / 3);
            poser(a, b, noir);
            poser(b, a, noir);
        }
    }
    // Les données, en zigzag de droite à gauche, deux colonnes à la fois.
    let indice = 0;
    for (let droite = taille - 1; droite >= 1; droite -= 2) {
        if (droite === 6) droite = 5;
        for (let pas = 0; pas < taille; pas += 1) {
            for (let j = 0; j < 2; j += 1) {
                const x = droite - j;
                const monte = ((droite + 1) & 2) === 0;
                const y = monte ? taille - 1 - pas : pas;
                if (fixe[y][x]) continue;
                let noir = false;
                if (indice < codes.length * 8) {
                    noir = ((codes[indice >>> 3] >>> (7 - (indice & 7))) & 1) === 1;
                    indice += 1;
                }
                modules[y][x] = noir !== MASQUES_QR[masque](x, y);
            }
        }
    }
    poserFormat(bitsFormatQr(masque));
    return modules;
}

// La pénalité d'une grille (la norme garde le masque qui gêne le moins la lecture).
function penaliteQr(modules) {
    const taille = modules.length;
    let penalite = 0;
    const lignes = [];
    for (let y = 0; y < taille; y += 1) lignes.push(modules[y]);
    for (let x = 0; x < taille; x += 1) lignes.push(modules.map((ligne) => ligne[x]));
    for (const ligne of lignes) {
        let suite = 1;
        for (let i = 1; i <= taille; i += 1) {
            if (i < taille && ligne[i] === ligne[i - 1]) {
                suite += 1;
            } else {
                if (suite >= 5) penalite += 3 + (suite - 5);
                suite = 1;
            }
        }
        const texte = ligne.map((noir) => (noir ? "1" : "0")).join("");
        for (const motif of ["10111010000", "00001011101"]) {
            for (let i = texte.indexOf(motif); i !== -1; i = texte.indexOf(motif, i + 1)) penalite += 40;
        }
    }
    for (let y = 0; y < taille - 1; y += 1) {
        for (let x = 0; x < taille - 1; x += 1) {
            const c = modules[y][x];
            if (c === modules[y][x + 1] && c === modules[y + 1][x] && c === modules[y + 1][x + 1]) penalite += 3;
        }
    }
    const noirs = modules.reduce((somme, ligne) => somme + ligne.filter(Boolean).length, 0);
    const total = taille * taille;
    penalite += Math.max(0, Math.ceil(Math.abs(noirs * 20 - total * 10) / total) - 1) * 10;
    return penalite;
}

// Le QR code d'un texte : un tableau de lignes de booléens (true = module noir), ou null
// si le texte est trop long. « masque » permet de l'imposer (les tests).
function creerQr(texte, masqueImpose = null) {
    const octets = octetsQr(texte);
    const version = versionQrPour(octets.length);
    if (!version) return null;
    const codes = codesFinauxQr(donneesQr(octets, version), version);
    if (masqueImpose !== null) return grilleQr(version, codes, masqueImpose);
    let meilleure = null;
    let meilleurePenalite = Infinity;
    for (let masque = 0; masque < 8; masque += 1) {
        const grille = grilleQr(version, codes, masque);
        const penalite = penaliteQr(grille);
        if (penalite < meilleurePenalite) {
            meilleure = grille;
            meilleurePenalite = penalite;
        }
    }
    return meilleure;
}

// Le chemin SVG des modules noirs (un carré par module), avec une marge blanche de 4 modules.
function cheminSvgQr(modules) {
    const morceaux = [];
    modules.forEach((ligne, y) => {
        ligne.forEach((noir, x) => {
            if (noir) morceaux.push("M" + (x + 4) + " " + (y + 4) + "h1v1h-1z");
        });
    });
    return morceaux.join("");
}


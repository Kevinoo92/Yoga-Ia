// Prépare la version en ligne de YogaVela : copie seulement les fichiers de
// l'appli dans le dossier « dist/ », que Netlify publie (voir netlify.toml).
//
// Pourquoi ? Pour ne pas mettre en ligne ce qui ne sert qu'à nous : les tests,
// les notes (CLAUDE.md, TESTS-MANUELS.md), ce script...
// Le dossier du projet continue de marcher tel quel avec « npx serve ».
//
// Lancement : node scripts/construire.js
// Aucun module à installer : on n'utilise que ce qui est fourni avec Node.

const fs = require("fs");
const path = require("path");
const crypto = require("crypto");

const RACINE = path.join(__dirname, "..");
const DESTINATION = path.join(RACINE, "dist");

// Les types de fichiers de l'appli, et ceux qu'on garde pour nous.
const EXTENSIONS_APPLI = [".html", ".js", ".css", ".webmanifest", ".png", ".svg"];
const FICHIERS_EXCLUS = ["tests.html", "tests.js"];

// On repart d'un dossier vide, pour ne pas garder d'anciens fichiers.
fs.rmSync(DESTINATION, { recursive: true, force: true });
fs.mkdirSync(DESTINATION);

const copies = [];
for (const nom of fs.readdirSync(RACINE)) {
    const chemin = path.join(RACINE, nom);
    const estUnFichier = fs.statSync(chemin).isFile();
    const estDeLAppli = EXTENSIONS_APPLI.includes(path.extname(nom));
    if (estUnFichier && estDeLAppli && !FICHIERS_EXCLUS.includes(nom)) {
        fs.copyFileSync(chemin, path.join(DESTINATION, nom));
        copies.push(nom);
    }
}

// Version 41 : la voix enregistrée (dossier voix/). Les catalogues sont gardés hors-ligne avec
// l'appli ; les fichiers audio, seulement quand ils sont joués (le service worker les garde alors).
const VOIX = path.join(RACINE, "voix");
if (fs.existsSync(VOIX)) {
    fs.cpSync(VOIX, path.join(DESTINATION, "voix"), { recursive: true, filter: (source) => !/\.(md|json)$/.test(source) });
    for (const langue of fs.readdirSync(VOIX)) {
        if (fs.existsSync(path.join(VOIX, langue, "catalogue.js"))) copies.push("voix/" + langue + "/catalogue.js");
    }
}

// --- L'aperçu des liens partagés ---
// L'image doit avoir une adresse complète. Netlify donne celle du site dans « URL » : si on
// change un jour de nom de domaine, les pages suivent toutes seules.
const ADRESSE_ECRITE = "https://yoga-ia-yvkl.netlify.app/partage.png";
if (/^https:\/\/[a-z0-9.-]+$/i.test(process.env.URL || "")) {
    for (const nom of copies.filter((n) => n.endsWith(".html"))) {
        const page = path.join(DESTINATION, nom);
        fs.writeFileSync(page, fs.readFileSync(page, "utf8").replaceAll(ADRESSE_ECRITE, process.env.URL + "/partage.png"));
    }
}

// --- Le mode hors-ligne : la version et la liste des fichiers ---
// L'« empreinte » (hash SHA-256) de tous les fichiers change dès qu'un seul
// fichier change : c'est notre numéro de version automatique. Le service
// worker (sw.js) voit alors qu'il a changé, et l'appli propose la mise à jour.
const empreinte = crypto.createHash("sha256");
for (const nom of [...copies].sort()) {
    empreinte.update(nom);
    empreinte.update(fs.readFileSync(path.join(DESTINATION, nom)));
}
const aujourdhui = new Date().toISOString().slice(0, 10);
const version = aujourdhui + "-" + empreinte.digest("hex").slice(0, 8);

// version.js : le numéro affiché dans l'appli.
fs.writeFileSync(path.join(DESTINATION, "version.js"),
    "// Fichier créé par scripts/construire.js\nconst VERSION_APPLI = " + JSON.stringify(version) + ";\n");

// sw.js : on remplit la version et la liste des fichiers à garder hors-ligne
// (« ./ » est la page d'accueil ; sw.js ne se garde pas lui-même).
const fichiersHorsLigne = ["./", ...copies.filter((nom) => nom !== "sw.js")];
const sw = fs.readFileSync(path.join(DESTINATION, "sw.js"), "utf8")
    .replace('const VERSION = "dev";', "const VERSION = " + JSON.stringify(version) + ";")
    .replace("const FICHIERS_APPLI = [];", "const FICHIERS_APPLI = " + JSON.stringify(fichiersHorsLigne) + ";");
if (!sw.includes(version)) {
    console.error("Erreur : la version n'a pas pu être écrite dans sw.js.");
    process.exit(1);
}
fs.writeFileSync(path.join(DESTINATION, "sw.js"), sw);

// Petite vérification : la page d'accueil doit être là.
if (!copies.includes("index.html")) {
    console.error("Erreur : index.html est introuvable.");
    process.exit(1);
}

console.log(copies.length + " fichiers copiés dans dist/, version " + version + " :");
console.log(copies.join(", "));

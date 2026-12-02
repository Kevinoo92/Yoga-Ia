// Prépare la version en ligne de Yogia : copie seulement les fichiers de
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

// Petite vérification : la page d'accueil doit être là.
if (!copies.includes("index.html")) {
    console.error("Erreur : index.html est introuvable.");
    process.exit(1);
}

console.log(copies.length + " fichiers copiés dans dist/ :");
console.log(copies.join(", "));

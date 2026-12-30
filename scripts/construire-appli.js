// Prépare les pages de l'appli iPhone / Android, dans appli/www/ (refait à chaque fois).
//
// Ce sont les pages du site (dossier dist/), avec trois différences :
// 1. MediaPipe et supabase-js sont DANS l'appli, au lieu de venir d'internet : Apple
//    n'aime pas qu'une appli télécharge du code, et l'appli démarre même sans réseau ;
// 2. on ajoute le « pont » vers le téléphone (appli/pont/pont-appli.js) à chaque page ;
// 3. pas de service worker : l'appli contient déjà tous ses fichiers.
//
// Lancement, dans le dossier appli/ : npm run preparer
// (fait aussi « cap sync », qui range ces pages dans les projets iPhone et Android).

const fs = require("fs");
const path = require("path");

const RACINE = path.join(__dirname, "..");
const SITE = path.join(RACINE, "dist");
const APPLI = path.join(RACINE, "appli");
const WWW = path.join(APPLI, "www");
const MODULES = path.join(APPLI, "node_modules");

function arreter(message) {
    console.error("Erreur : " + message);
    process.exit(1);
}

if (!fs.existsSync(MODULES)) arreter("lancer d'abord « npm ci » dans le dossier appli/.");

// Le site d'abord (même version, mêmes fichiers).
require("./construire.js");

fs.rmSync(WWW, { recursive: true, force: true });
fs.cpSync(SITE, WWW, { recursive: true });
// La page publique (avec les prix du site) ne sert pas dans l'appli.
for (const nom of ["sw.js", "manifest.webmanifest", "manifest-tv.webmanifest", "presentation.html", "presentation.js", "redirection.js"]) fs.rmSync(path.join(WWW, nom), { force: true });
// Dans l'appli, pas de page publique : on retire aussi le script qui y envoie (index.html).
{
    const index = path.join(WWW, "index.html");
    fs.writeFileSync(index, fs.readFileSync(index, "utf8").replace(/\s*<script src="redirection\.js"><\/script>/, ""));
}

// Version 43 : les fichiers de voix (près de 250 Mo) restent sur le site : l'appli les lit
// en ligne (adresseFichierVoix, voix-humaine.js). On garde seulement les catalogues.
const VOIX_APPLI = path.join(WWW, "voix");
if (fs.existsSync(VOIX_APPLI)) {
    for (const langue of fs.readdirSync(VOIX_APPLI)) {
        const dossier = path.join(VOIX_APPLI, langue);
        if (!fs.statSync(dossier).isDirectory()) continue;
        for (const nom of fs.readdirSync(dossier)) {
            if (fs.statSync(path.join(dossier, nom)).isDirectory()) fs.rmSync(path.join(dossier, nom), { recursive: true });
        }
    }
}

// --- 1. Les bibliothèques ---
const EXTERNE = path.join(WWW, "externe");
fs.mkdirSync(EXTERNE);
const copier = (depuis, vers) => fs.cpSync(path.join(MODULES, depuis), path.join(EXTERNE, vers), { recursive: true });
copier("@supabase/supabase-js/dist/umd/supabase.js", "supabase.js");
copier("@mediapipe/tasks-vision/vision_bundle.mjs", "tasks-vision/vision_bundle.mjs");
copier("@mediapipe/tasks-vision/wasm", "tasks-vision/wasm");
copier("@capacitor/core/dist/capacitor.js", "capacitor.js");

function remplacer(texte, avant, apres, fichier) {
    if (!texte.includes(avant)) arreter("« " + avant + " » est introuvable dans " + fichier + ".");
    return texte.replaceAll(avant, apres);
}

const MEDIAPIPE = "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@" +
    JSON.parse(fs.readFileSync(path.join(MODULES, "@mediapipe/tasks-vision/package.json"), "utf8")).version;
const correcteur = path.join(WWW, "correcteur.js");
let texteCorrecteur = fs.readFileSync(correcteur, "utf8");
texteCorrecteur = remplacer(texteCorrecteur, '"' + MEDIAPIPE + '/wasm"', '"./externe/tasks-vision/wasm"', "correcteur.js");
texteCorrecteur = remplacer(texteCorrecteur, '"' + MEDIAPIPE + '"', '"./externe/tasks-vision/vision_bundle.mjs"', "correcteur.js");
fs.writeFileSync(correcteur, texteCorrecteur);

// --- 2. Le pont ---
for (const nom of ["revenuecat-regles.js", "pont-appli.js"]) fs.copyFileSync(path.join(APPLI, "pont", nom), path.join(WWW, nom));

// Les notifications Android ont besoin du fichier de Firebase : sans lui, les demander
// ferait planter l'appli. On ne les propose que s'il est là.
const notificationsAndroid = fs.existsSync(path.join(APPLI, "android", "app", "google-services.json"));
// Version 41 : Apple Santé / Health Connect, seulement si le plugin est installé.
const sante = fs.existsSync(path.join(APPLI, "node_modules", "@capgo", "capacitor-health"));
const clesRevenueCat = fs.readFileSync(path.join(RACINE, "config.js"), "utf8").match(/const CLES_REVENUECAT = (\{.*\});/);
if (!clesRevenueCat) arreter("CLES_REVENUECAT est introuvable dans config.js.");
if (/["']sk_/.test(clesRevenueCat[1])) arreter("une clé SECRÈTE de RevenueCat est dans config.js : la retirer et la changer.");
fs.writeFileSync(path.join(WWW, "reglages-appli.js"), "// Fichier créé par scripts/construire-appli.js\n" +
    "const REGLAGES_APPLI = { notificationsAndroid: " + notificationsAndroid + ", sante: " + sante + ", clesRevenueCat: " + clesRevenueCat[1] + " };\n");

const balise = (fichier) => '<script src="' + fichier + '"></script>\n    ';
const PONT = ["externe/capacitor.js", "reglages-appli.js", "revenuecat-regles.js", "pont-appli.js"].map(balise).join("");
for (const page of fs.readdirSync(WWW).filter((nom) => nom.endsWith(".html"))) {
    const chemin = path.join(WWW, page);
    let html = fs.readFileSync(chemin, "utf8");
    html = html.replace(/<script src="https:\/\/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js@[^>]*><\/script>/, '<script src="externe/supabase.js"></script>');
    html = html.replace(/\s*<link rel="manifest"[^>]*>/, "");
    // Avant config.js : il a besoin de savoir si on est dans l'appli.
    html = remplacer(html, '<script src="config.js"></script>', PONT + '<script src="config.js"></script>', page);
    // Les rappels se préparent dès le premier écran, pas seulement sur Progress et Practice.
    if (!html.includes('src="rappels.js"')) {
        html = remplacer(html, '<script src="version.js"></script>',
            balise("rappels-regles.js") + balise("rappels.js") + '<script src="version.js"></script>', page);
    }
    if (/<script[^>]*src="https?:/.test(html)) arreter(page + " charge encore du code depuis internet.");
    fs.writeFileSync(chemin, html);
}

console.log("appli/www/ est prêt. Notifications Android : " + (notificationsAndroid ? "oui" : "non (google-services.json absent)") +
    ". Achats : " + (/"(appl|goog)_/.test(clesRevenueCat[1]) ? "oui" : "non (CLES_REVENUECAT vide)") +
    ". Santé : " + (sante ? "oui" : "non (@capgo/capacitor-health pas installé)") + ".");

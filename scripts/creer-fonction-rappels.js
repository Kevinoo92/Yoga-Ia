// Fabrique supabase/functions/envoyer-rappels/index.ts, le fichier à coller
// dans Supabase : c'est source.ts, avec une copie EXACTE des règles des
// rappels (rappels-regles.js) et de l'envoi vers l'appli iPhone / Android
// (appli/pont/push-regles.js) à l'endroit marqué « @@REGLES@@ ».
// Ainsi, l'appli et la fonction utilisent les mêmes règles, écrites une seule fois.
//
// À relancer après chaque changement de l'un de ces fichiers ou de source.ts :
//   node scripts/creer-fonction-rappels.js
// puis recoller index.ts dans Supabase (Edge Functions → envoyer-rappels → Code).

const fs = require("fs");
const path = require("path");

const RACINE = path.join(__dirname, "..");
const DOSSIER = path.join(RACINE, "supabase", "functions", "envoyer-rappels");

const regles = fs.readFileSync(path.join(RACINE, "rappels-regles.js"), "utf8");
const reglesPush = fs.readFileSync(path.join(RACINE, "appli", "pont", "push-regles.js"), "utf8");
const source = fs.readFileSync(path.join(DOSSIER, "source.ts"), "utf8");
if (!source.includes("// @@REGLES@@")) {
    console.error("Erreur : le repère « // @@REGLES@@ » est introuvable dans source.ts.");
    process.exit(1);
}

const debut = "// ----- Copie de rappels-regles.js (ne pas modifier ici : modifier rappels-regles.js) -----\n";
const fin = "// ----- Fin de la copie de rappels-regles.js -----\n";
const resultat = source
    .replace("⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par", "Fichier fabriqué par scripts/creer-fonction-rappels.js à partir de source.ts :")
    .replace("//    « node scripts/creer-fonction-rappels.js », qui ajoute ici une copie", "//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie")
    .replace("//    exacte des règles (rappels-regles.js et appli/pont/push-regles.js).", "//    exacte des règles (rappels-regles.js et appli/pont/push-regles.js). Ne pas le modifier à la main.")
    .replace("// @@REGLES@@", () => debut + regles.trim() + "\n" + fin +
        "\n// ----- Copie de appli/pont/push-regles.js (ne pas modifier ici) -----\n" + reglesPush.trim() +
        "\n// ----- Fin de la copie de appli/pont/push-regles.js -----\n");

fs.writeFileSync(path.join(DOSSIER, "index.ts"), resultat);
console.log("index.ts fabriqué (" + resultat.split("\n").length + " lignes).");

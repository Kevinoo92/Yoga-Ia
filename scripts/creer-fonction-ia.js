// Fabrique supabase/functions/creer-flow-ia/index.ts, le fichier à coller dans
// Supabase : c'est source.ts, avec
// - une copie EXACTE des règles de l'IA (ia-regles.js) à l'endroit « @@REGLES@@ » ;
// - la liste des postures, lue dans donnees.js, à l'endroit « @@POSTURES@@ ».
// Ainsi, l'appli et la fonction utilisent les mêmes règles et les mêmes postures.
//
// À relancer après chaque changement de ia-regles.js, de donnees.js ou de source.ts :
//   node scripts/creer-fonction-ia.js
// puis recoller index.ts dans Supabase (Edge Functions → creer-flow-ia → Code).

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const DOSSIER = path.join(RACINE, "supabase", "functions", "creer-flow-ia");

// On lit donnees.js comme le ferait le navigateur, puis on garde seulement
// ce dont l'IA a besoin pour chaque posture.
const contexte = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(RACINE, "donnees.js"), "utf8") + "\n;this.__POSTURES = POSTURES;", contexte);
const postures = contexte.__POSTURES.map((p) => ({
    id: p.id,
    nom: p.nom,
    niveau: p.niveau,
    position: p.position,
    types: p.types,
    zones: p.zones,
    tenue: p.tenue,
    deuxCotes: p.deuxCotes === true,
    dynamique: p.dynamique === true,
    precautions: p.precautions || [],
}));

const regles = fs.readFileSync(path.join(RACINE, "ia-regles.js"), "utf8");
const source = fs.readFileSync(path.join(DOSSIER, "source.ts"), "utf8");
for (const repere of ["// @@REGLES@@", "// @@POSTURES@@"]) {
    if (!source.includes(repere)) {
        console.error("Erreur : le repère « " + repere + " » est introuvable dans source.ts.");
        process.exit(1);
    }
}

const resultat = source
    .replace("⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par", "Fichier fabriqué par scripts/creer-fonction-ia.js à partir de source.ts :")
    .replace("//    « node scripts/creer-fonction-ia.js », qui ajoute ici une copie", "//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie")
    .replace("//    exacte des règles (ia-regles.js) et la liste des postures (donnees.js).", "//    des règles (ia-regles.js) et des postures (donnees.js). Ne pas le modifier à la main.")
    .replace("// @@REGLES@@", "// ----- Copie de ia-regles.js (ne pas modifier ici : modifier ia-regles.js) -----\n" +
        regles.trim() + "\n// ----- Fin de la copie de ia-regles.js -----")
    .replace("// @@POSTURES@@", "// ----- Les " + postures.length + " postures, lues dans donnees.js -----\n" +
        "const POSTURES_IA = " + JSON.stringify(postures) + ";");

fs.writeFileSync(path.join(DOSSIER, "index.ts"), resultat);
console.log("index.ts fabriqué (" + postures.length + " postures, " + resultat.split("\n").length + " lignes).");

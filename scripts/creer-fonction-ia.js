// Fabrique les fichiers index.ts des deux Edge Functions de l'IA, à coller dans Supabase :
// - supabase/functions/creer-flow-ia/index.ts (V16, le créateur de flow) ;
// - supabase/functions/conseil-alignement-ia/index.ts (V17, le bilan d'alignement).
// Chacun est son source.ts, avec :
// - une copie EXACTE de ses règles (ia-regles.js ou ia-alignement-regles.js) à l'endroit « @@REGLES@@ » ;
// - les postures, lues dans donnees.js, à l'endroit « @@POSTURES@@ ».
// Ainsi, l'appli et les fonctions utilisent les mêmes règles et les mêmes postures.
//
// À relancer après chaque changement des règles, de donnees.js ou d'un source.ts :
//   node scripts/creer-fonction-ia.js
// puis recoller le ou les index.ts dans Supabase (Edge Functions → la fonction → Code).

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");

// On lit donnees.js comme le ferait le navigateur.
const contexte = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(RACINE, "donnees.js"), "utf8") + "\n;this.__POSTURES = POSTURES; this.__jamaisProposee = jamaisProposee;", contexte);
const toutesLesPostures = contexte.__POSTURES;

// Pour le créateur de flow : ce dont l'IA a besoin pour choisir et ordonner les postures.
// Les postures à risque (version 29) n'y sont pas : l'IA ne peut donc jamais les proposer.
const posturesFlow = toutesLesPostures.filter((p) => !contexte.__jamaisProposee(p)).map((p) => ({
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

// Pour le bilan d'alignement : seulement les postures qui ont des règles d'alignement.
const posturesAlignement = toutesLesPostures.filter((p) => Array.isArray(p.alignement)).map((p) => ({
    id: p.id,
    nom: p.nom,
    alignement: p.alignement.map((r) => ({ mesure: r.mesure, min: r.min, max: r.max })),
    alignementCles: p.alignementCles || [],
    precautions: p.precautions || [],
}));

function fabriquer(nomFonction, fichierRegles, nomListe, postures) {
    const dossier = path.join(RACINE, "supabase", "functions", nomFonction);
    const regles = fs.readFileSync(path.join(RACINE, fichierRegles), "utf8");
    const source = fs.readFileSync(path.join(dossier, "source.ts"), "utf8");
    for (const repere of ["// @@REGLES@@", "// @@POSTURES@@"]) {
        if (!source.includes(repere)) {
            console.error("Erreur : le repère « " + repere + " » est introuvable dans " + nomFonction + "/source.ts.");
            process.exit(1);
        }
    }
    const resultat = source
        .replace("⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par", "Fichier fabriqué par scripts/creer-fonction-ia.js à partir de source.ts :")
        .replace("//    « node scripts/creer-fonction-ia.js », qui ajoute ici une copie", "//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie")
        .replace(/\/\/    exacte des règles \(([^)]*)\) et (la liste des postures|les règles des postures) \(donnees\.js\)\./,
            "//    des règles ($1) et des postures (donnees.js). Ne pas le modifier à la main.")
        .replace("// @@REGLES@@", "// ----- Copie de " + fichierRegles + " (ne pas modifier ici : modifier " + fichierRegles + ") -----\n" +
            regles.trim() + "\n// ----- Fin de la copie de " + fichierRegles + " -----")
        .replace("// @@POSTURES@@", "// ----- Les " + postures.length + " postures, lues dans donnees.js -----\n" +
            "const " + nomListe + " = " + JSON.stringify(postures) + ";");
    fs.writeFileSync(path.join(dossier, "index.ts"), resultat);
    console.log(nomFonction + "/index.ts fabriqué (" + postures.length + " postures, " + resultat.split("\n").length + " lignes).");
}

fabriquer("creer-flow-ia", "ia-regles.js", "POSTURES_IA", posturesFlow);
fabriquer("conseil-alignement-ia", "ia-alignement-regles.js", "POSTURES_ALIGNEMENT_IA", posturesAlignement);

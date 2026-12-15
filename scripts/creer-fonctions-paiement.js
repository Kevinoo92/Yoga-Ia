// Fabrique les index.ts des Edge Functions de paiement (« paiement-stripe »,
// « webhook-stripe » et « webhook-revenuecat ») : source.ts + une copie EXACTE des règles
// (paiement-regles.js, et appli/pont/revenuecat-regles.js pour la troisième).
// C'est index.ts qu'on colle dans Supabase. À relancer après chaque changement :
//     node scripts/creer-fonctions-paiement.js

const fs = require("fs");
const path = require("path");

const RACINE = path.join(__dirname, "..");

function fabriquer(nomFonction, fichiersRegles = ["paiement-regles.js"]) {
    const dossier = path.join(RACINE, "supabase", "functions", nomFonction);
    const regles = fichiersRegles.map((fichier) =>
        "// ----- Copie de " + fichier + " (ne pas modifier ici : modifier " + fichier + ") -----\n" +
        fs.readFileSync(path.join(RACINE, fichier), "utf8").trim() + "\n// ----- Fin de la copie de " + fichier + " -----").join("\n\n");
    const source = fs.readFileSync(path.join(dossier, "source.ts"), "utf8");
    if (!source.includes("// @@REGLES@@")) {
        console.error("Erreur : le repère « // @@REGLES@@ » est introuvable dans " + nomFonction + "/source.ts.");
        process.exit(1);
    }
    const resultat = source
        .replace("⚠️ Ne pas coller CE fichier dans Supabase : coller index.ts, fabriqué par", "Fichier fabriqué par scripts/creer-fonctions-paiement.js à partir de source.ts :")
        .replace("//    « node scripts/creer-fonctions-paiement.js », qui ajoute ici une copie", "//    c'est CE fichier qu'on colle dans Supabase. Il contient une copie")
        .replace("//    exacte des règles (paiement-regles.js).", "//    des règles (paiement-regles.js). Ne pas le modifier à la main.")
        .replace("// @@REGLES@@", () => regles);
    fs.writeFileSync(path.join(dossier, "index.ts"), resultat);
    console.log(nomFonction + "/index.ts fabriqué (" + resultat.split("\n").length + " lignes).");
}

fabriquer("paiement-stripe");
fabriquer("webhook-stripe");
fabriquer("webhook-revenuecat", ["paiement-regles.js", "appli/pont/revenuecat-regles.js"]);

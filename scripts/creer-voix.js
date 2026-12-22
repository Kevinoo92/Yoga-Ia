// La voix enregistrée de YogaVela (version 41).
//
// Deux voix, qui suivent le personnage choisi dans Practice (choix de Kevin, 22 décembre 2026) :
// « femme » = Sage, « homme » = Ballad (voix d'OpenAI ; à écouter sur openai.fm).
//
// 1. Faire la liste des phrases fixes (aucun compte nécessaire) :
//      node scripts/creer-voix.js
//    → voix/en/phrases.json (chaque phrase avec son type), le nombre de phrases et de caractères.
//
// 2. Les enregistrer (compte OpenAI de Kevin, payé au caractère) :
//      OPENAI_API_KEY=… node scripts/creer-voix.js --fournisseur openai --essai 5
//    écrit 5 phrases de chaque voix, pour écouter avant de tout payer ; puis sans « --essai »
//    pour tout faire. « --voix femme » ou « --voix homme » : une seule des deux voix.
//    Avec ElevenLabs : ELEVENLABS_API_KEY, ELEVENLABS_VOIX_FEMME, ELEVENLABS_VOIX_HOMME (ids des voix).
//    La clé est lue dans le terminal seulement : jamais écrite dans un fichier ni dans le dépôt.
//    Les fichiers déjà faits sont gardés (on peut relancer après une coupure : seuls les
//    manquants sont refaits).
//
// 3. À la fin, voix/en/catalogue.js liste les fichiers prêts : l'appli les utilise toute seule.
//    Une phrase changée dans l'appli = un nouveau fichier (son nom vient de son texte) ; l'ancienne
//    phrase reste dite par la voix du téléphone tant qu'on n'a pas relancé ce script.
//    Une consigne changée ci-dessous ne refait PAS les fichiers existants : effacer le dossier
//    de la voix (voix/en/femme ou voix/en/homme) pour tout réenregistrer.

const fs = require("fs");
const path = require("path");
const vm = require("vm");

const RACINE = path.join(__dirname, "..");
const LANGUE = "en";
const DOSSIER = path.join(RACINE, "voix", LANGUE);
const lire = (nom) => fs.readFileSync(path.join(RACINE, nom), "utf8");

// Les deux voix (dossier → voix chez le fournisseur).
const VOIX = {
    femme: { openai: "sage", elevenlabs: process.env.ELEVENLABS_VOIX_FEMME },
    homme: { openai: "ballad", elevenlabs: process.env.ELEVENLABS_VOIX_HOMME },
};

// --- Les consignes de ton (la « vibe ») ---
// La même base pour tout, puis une précision selon le type de phrase.
const CONSIGNE_BASE = [
    "Voice: a calm, warm yoga teacher. Soft, gentle and soothing, with a quiet smile in the voice.",
    "Pace: slow and unhurried. Leave a short, peaceful pause between sentences.",
    "Delivery: gently lengthen the end of each sentence and let the last word fade out softly, like a long exhale. Never rushed, never loud, never sharp.",
    "Tone: kind and reassuring, never commanding. Breathe naturally between phrases.",
].join("\n");

const CONSIGNES_PAR_TYPE = {
    annonce: "This is the name of a yoga pose or a breathing cue. Say it clearly and calmly, pronouncing Sanskrit words carefully, syllable by syllable, then let it settle.",
    conseil: "This is guidance for a yoga pose. Speak warmly and slowly, as if guiding one person on the mat.",
    coach: "This is a gentle correction during a pose. Sound kind and encouraging, never strict: a soft invitation to adjust.",
    savasana: "This is a guided relaxation at the end of class. Speak even slower and softer, almost a whisper, with long pauses and a very soft, drawn-out ending.",
    message: "This is a short, friendly message. Calm, warm and simple.",
};

// Les règles (les mêmes que dans l'appli).
const regles = vm.createContext({});
vm.runInContext(lire("voix-humaine.js") + "\n;this.r = { decouperPhrasesVoix, cleFichierVoix, normaliserPhraseVoix };", regles);
const { decouperPhrasesVoix, cleFichierVoix, normaliserPhraseVoix } = regles.r;

// --- 1. La liste des phrases, avec leur type ---
function listerPhrases() {
    const contexte = vm.createContext({});
    vm.runInContext(lire("donnees.js") + "\n;this.__p = POSTURES; this.__f = FLOWS_DE_BASE;", contexte);
    const types = new Map(); // phrase → type (le premier type trouvé gagne : voir l'ordre ci-dessous)
    const ajouter = (texte, type) => decouperPhrasesVoix(texte).forEach((phrase) => {
        const propre = normaliserPhraseVoix(phrase);
        if (propre && !types.has(propre)) types.set(propre, type);
    });
    const minuscule = (texte) => texte.charAt(0).toLowerCase() + texte.slice(1);
    const chaines = (fichier, nom) => {
        const bloc = lire(fichier).match(new RegExp("const " + nom + " = (\\[[\\s\\S]*?\\]|\"[^\"]*\");"));
        return bloc ? [...bloc[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]) : [];
    };

    // Dans cet ordre : une phrase qui sert à deux endroits garde le ton le plus doux.
    [...chaines("sons.js", "PHRASES_SAVASANA"), ...chaines("sons.js", "PHRASE_FIN_SAVASANA")].forEach((t) => ajouter(t, "savasana"));
    [...chaines("coach.js", "FELICITATIONS"), ...chaines("coach.js", "PHRASE_ABSENCE")].forEach((t) => ajouter(t, "coach"));
    for (const posture of contexte.__p) {
        for (const regle of posture.alignement || []) {
            for (const message of [regle.siTropPetit, regle.siTropGrand].filter(Boolean)) {
                ajouter(message, "coach");
                ajouter("Remember: " + minuscule(message), "coach"); // le défaut habituel (coach.js)
            }
        }
    }
    for (const posture of contexte.__p) {
        ajouter(posture.nom, "annonce");
    }
    // Les respirations : celles des flows, et toutes les tenues possibles (1 à 30, « key pose »).
    const modeles = new Set(["Hold for 0 breaths", "Rest for 0 breaths", "Repeat 0 times"]);
    for (const flow of contexte.__f) {
        for (const etape of flow.etapes) {
            if (/\d+ (breaths|times)/.test(etape.respiration)) modeles.add(etape.respiration.replace(/\d+ (breaths|times)/, "0 $1"));
            else ajouter(etape.respiration, "annonce");
        }
    }
    for (const modele of modeles) {
        for (let n = 2; n <= 30; n++) {
            const texte = modele.replace(/0 (breaths|times)/, n + " $1");
            ajouter(texte, "annonce");
            if (/breaths/.test(texte)) ajouter(texte + " · key pose", "annonce");
        }
    }
    ajouter("1 breath", "annonce");
    for (const posture of contexte.__p) {
        ajouter(posture.description, "conseil");
        (posture.phases || []).forEach((phase) => ajouter(phase, "conseil"));
    }
    // Les phrases écrites directement dans le code (fin de séance, cadre de la caméra…).
    for (const fichier of ["seance.js", "circuit.js", "correcteur.js", "camera.js", "seance-camera.js", "voix.js"]) {
        for (const m of lire(fichier).matchAll(/parler(?:SiLibre)?\("([^"]+)"\)/g)) ajouter(m[1], "message");
    }
    return [...types].sort((a, b) => a[0].localeCompare(b[0]))
        .map(([texte, type]) => ({ cle: cleFichierVoix(texte), type, texte }));
}

function consignePour(type) {
    return CONSIGNE_BASE + "\n" + CONSIGNES_PAR_TYPE[type];
}

// --- 2. L'enregistrement ---
async function enregistrer(fournisseur, personnage, phrase) {
    if (fournisseur === "openai") {
        const reponse = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST",
            headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: VOIX[personnage].openai, input: phrase.texte,
                instructions: consignePour(phrase.type), response_format: "mp3" }),
        });
        if (!reponse.ok) throw new Error("OpenAI " + reponse.status + " " + (await reponse.text()).slice(0, 200));
        return Buffer.from(await reponse.arrayBuffer());
    }
    if (fournisseur === "elevenlabs") {
        // ElevenLabs ne lit pas de consigne écrite : le ton vient de la voix choisie et de ces réglages.
        const reponse = await fetch("https://api.elevenlabs.io/v1/text-to-speech/" + encodeURIComponent(VOIX[personnage].elevenlabs) +
            "?output_format=mp3_44100_64", {
            method: "POST",
            headers: { "xi-api-key": process.env.ELEVENLABS_API_KEY, "Content-Type": "application/json" },
            body: JSON.stringify({ text: phrase.texte, model_id: process.env.ELEVENLABS_MODEL || "eleven_multilingual_v2",
                voice_settings: { stability: 0.7, similarity_boost: 0.75, style: 0.1, speed: phrase.type === "savasana" ? 0.85 : 0.92 } }),
        });
        if (!reponse.ok) throw new Error("ElevenLabs " + reponse.status + " " + (await reponse.text()).slice(0, 200));
        return Buffer.from(await reponse.arrayBuffer());
    }
    throw new Error("Fournisseur inconnu : " + fournisseur + " (openai ou elevenlabs).");
}

function ecrireCatalogue() {
    const voix = {};
    for (const personnage of Object.keys(VOIX)) {
        const dossier = path.join(DOSSIER, personnage);
        voix[personnage] = {};
        if (!fs.existsSync(dossier)) continue;
        for (const nom of fs.readdirSync(dossier).filter((n) => /^[0-9a-f]{8}\.mp3$/.test(n)).sort()) voix[personnage][nom.slice(0, 8)] = 1;
    }
    fs.writeFileSync(path.join(DOSSIER, "catalogue.js"),
        "// Les phrases enregistrées en anglais (version 41) : fabriqué par scripts/creer-voix.js, ne pas\n" +
        "// modifier à la main. Une liste par voix : « femme » (Sage) et « homme » (Ballad), qui suivent le\n" +
        "// personnage de Practice. Vide tant que les fichiers audio n'ont pas été créés : la voix du\n" +
        "// téléphone est alors utilisée partout, comme avant.\n" +
        "const CATALOGUE_VOIX = { langue: \"" + LANGUE + "\", format: \"mp3\", voix: " + JSON.stringify(voix) + " };\n");
    return Object.fromEntries(Object.entries(voix).map(([personnage, liste]) => [personnage, Object.keys(liste).length]));
}

async function principal() {
    fs.mkdirSync(DOSSIER, { recursive: true });
    const phrases = listerPhrases();
    fs.writeFileSync(path.join(DOSSIER, "phrases.json"), JSON.stringify(phrases, null, 1) + "\n");
    const caracteres = phrases.reduce((total, p) => total + p.texte.length, 0);
    const parType = {};
    phrases.forEach((p) => { parType[p.type] = (parType[p.type] || 0) + 1; });
    console.log(phrases.length + " phrases, " + caracteres + " caractères par voix → voix/" + LANGUE + "/phrases.json " + JSON.stringify(parType));

    const argument = (nom) => { const i = process.argv.indexOf(nom); return i > 0 ? process.argv[i + 1] : null; };
    const fournisseur = argument("--fournisseur");
    if (!fournisseur) return;
    const cle = fournisseur === "openai" ? process.env.OPENAI_API_KEY : process.env.ELEVENLABS_API_KEY;
    if (!cle) {
        console.error("Il manque la clé du fournisseur (variable d'environnement, voir en haut du fichier).");
        process.exit(1);
    }
    const personnages = argument("--voix") ? [argument("--voix")] : Object.keys(VOIX);
    if (personnages.some((p) => !VOIX[p] || (fournisseur === "elevenlabs" && !VOIX[p].elevenlabs))) {
        console.error("Voix inconnue, ou id de voix ElevenLabs manquant (--voix femme ou homme).");
        process.exit(1);
    }
    // Pour l'essai : des phrases de chaque type, pour entendre toutes les consignes.
    const essai = Number(argument("--essai")) || 0;
    const ordreEssai = (liste) => {
        if (!essai) return liste;
        const choisies = [];
        for (const type of ["annonce", "conseil", "coach", "savasana", "message"]) {
            const une = liste.find((p) => p.type === type && !choisies.includes(p));
            if (une) choisies.push(une);
        }
        return [...choisies, ...liste.filter((p) => !choisies.includes(p))].slice(0, essai);
    };
    for (const personnage of personnages) {
        const dossier = path.join(DOSSIER, personnage);
        fs.mkdirSync(dossier, { recursive: true });
        const restantes = ordreEssai(phrases.filter((p) => !fs.existsSync(path.join(dossier, p.cle + ".mp3"))));
        let faites = 0;
        for (const phrase of restantes) {
            try {
                fs.writeFileSync(path.join(dossier, phrase.cle + ".mp3"), await enregistrer(fournisseur, personnage, phrase));
                faites++;
                if (essai) console.log("  " + personnage + " · " + phrase.type + " : voix/" + LANGUE + "/" + personnage + "/" + phrase.cle + ".mp3 « " + phrase.texte + " »");
                else if (faites % 25 === 0) console.log(personnage + " : " + faites + " / " + restantes.length);
            } catch (erreur) {
                console.error("Arrêt : " + erreur.message + " (relancer : les phrases déjà faites sont gardées).");
                break;
            }
        }
        console.log(personnage + " : " + faites + " fichiers créés.");
    }
    console.log("Catalogue : " + JSON.stringify(ecrireCatalogue()) + " phrases prêtes.");
}

principal();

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
//    de la voix (par exemple voix/en/femme-doux) pour tout réenregistrer.
//
// Version 42 (demande de Kevin) : deux tons par voix, selon le style du flow : « doux » (Hatha,
// Yin, relaxation) et « dynamique » (Vinyasa, Ashtanga) → 4 dossiers : femme-doux, femme-dynamique,
// homme-doux, homme-dynamique. La relaxation (Savasana) n'est enregistrée qu'en ton doux.
// « --ton doux » ou « --ton dynamique » : un seul ton. Les fichiers sont convertis en AAC (.m4a,
// 48 kb/s, mono) par afconvert (fourni avec macOS) : deux fois plus légers que le mp3 d'OpenAI.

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
// V42 : moins robotique (remarque de Kevin) : une vraie personne qui parle, pas une lecture ;
// la fin des phrases s'adoucit, un peu plus longue, sans traîner. Puis le ton du style, puis le
// type de phrase.
const CONSIGNE_BASE = [
    "Voice: a real yoga teacher talking to one student in a quiet room. Natural, human and warm, with a gentle smile in the voice.",
    "Delivery: speak as if you were talking, not reading. Use natural, slightly varied intonation; never flat, never monotone, never sing-song or theatrical.",
    "Endings: let the end of each sentence soften and lengthen a little, like a relaxed exhale, without dragging and without fading into a whisper.",
    "Pronunciation: say Sanskrit names calmly and correctly, like a teacher who knows them well.",
].join("\n");

const CONSIGNES_PAR_TON = {
    doux: "Tone: soft, slow and soothing, as in a gentle Hatha or Yin class. Unhurried pace, relaxed pauses between sentences, low and calm energy.",
    dynamique: "Tone: bright, grounded and motivating, as in a flowing Vinyasa or Ashtanga class. A steady, slightly quicker rhythm that follows the breath; clear and confident, still warm and kind; never rushed, never shouting.",
};

const CONSIGNES_PAR_TYPE = {
    annonce: "This is the name of a yoga pose or a breathing cue: say it simply and clearly, then let it land.",
    conseil: "This is guidance for a pose: explain it simply, as if guiding the student on the mat.",
    coach: "This is a correction during a pose: kind and encouraging, an invitation to adjust, never strict.",
    savasana: "This is the guided relaxation at the end of class: slower and quieter than usual, with long pauses, but still a natural speaking voice, not a whisper.",
    message: "This is a short, friendly message: simple and warm.",
};

const TONS = Object.keys(CONSIGNES_PAR_TON);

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
    chaines("guide-alignement.js", "PHRASES_GUIDE_ALIGNEMENT").forEach((t) => ajouter(t, "coach"));
    chaines("respiration-regles.js", "PHRASES_VOIX_RESPIRATION").forEach((t) => ajouter(t, "savasana"));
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
    // 27 décembre 2026 : Savasana et les séances composées (arrondies avec un Savasana plus
    // long) dépassent 30 respirations ; les tenues Yin se disent en minutes (Surprise me aussi).
    for (let n = 31; n <= 250; n++) ajouter("Rest for " + n + " breaths", "annonce");
    for (let n = 31; n <= 60; n++) {
        ajouter("Hold for " + n + " breaths", "annonce");
        ajouter("Hold for " + n + " breaths · key pose", "annonce");
    }
    for (let n = 1; n <= 12; n++) {
        const temps = n === 1 ? "1 minute" : n + " minutes";
        ajouter("Hold for " + temps, "annonce");
        ajouter("Rest for " + temps, "annonce");
    }
    ajouter("Rest for 30 seconds", "annonce");
    for (const posture of contexte.__p) {
        ajouter(posture.description, "conseil");
        (posture.phases || []).forEach((phase) => ajouter(phase, "conseil"));
        // Version 43 : les consignes de placement dites pendant les longues tenues.
        (posture.conseils || []).forEach((conseil) => ajouter(conseil, "conseil"));
    }
    // Les phrases écrites directement dans le code (fin de séance, cadre de la caméra…).
    for (const fichier of ["seance.js", "circuit.js", "correcteur.js", "camera.js", "seance-camera.js", "voix.js"]) {
        for (const m of lire(fichier).matchAll(/parler(?:SiLibre)?\("([^"]+)"\)/g)) ajouter(m[1], "message");
    }
    return [...types].sort((a, b) => a[0].localeCompare(b[0]))
        .map(([texte, type]) => ({ cle: cleFichierVoix(texte), type, texte }));
}

function consignePour(type, ton = "doux") {
    return CONSIGNE_BASE + "\n" + CONSIGNES_PAR_TON[ton] + "\n" + CONSIGNES_PAR_TYPE[type];
}

// Le mp3 reçu → un .m4a (AAC 48 kb/s, mono) avec afconvert, fourni avec macOS.
function convertirEnM4a(mp3, fichier) {
    const { execFileSync } = require("child_process");
    const provisoire = fichier.replace(/\.m4a$/, ".provisoire.mp3");
    // Le fichier final n'apparaît qu'une fois complet (renommé à la fin) : un arrêt au milieu
    // (Ctrl-C, coupure) ne laisse jamais un fichier à moitié écrit, que la reprise sauterait.
    const enCours = fichier.replace(/\.m4a$/, ".provisoire.m4a");
    fs.writeFileSync(provisoire, mp3);
    try {
        execFileSync("afconvert", ["-f", "m4af", "-d", "aac", "-b", "48000", "-c", "1", provisoire, enCours]);
        fs.renameSync(enCours, fichier);
    } finally {
        fs.rmSync(provisoire, { force: true });
        fs.rmSync(enCours, { force: true });
    }
}

// --- 2. L'enregistrement ---
async function enregistrer(fournisseur, personnage, phrase, ton) {
    if (fournisseur === "openai") {
        const reponse = await fetch("https://api.openai.com/v1/audio/speech", {
            method: "POST",
            headers: { Authorization: "Bearer " + process.env.OPENAI_API_KEY, "Content-Type": "application/json" },
            body: JSON.stringify({ model: "gpt-4o-mini-tts", voice: VOIX[personnage].openai, input: phrase.texte,
                instructions: consignePour(phrase.type, ton), response_format: "mp3" }),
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
                voice_settings: { stability: 0.7, similarity_boost: 0.75, style: ton === "dynamique" ? 0.3 : 0.1,
                    speed: phrase.type === "savasana" ? 0.85 : ton === "dynamique" ? 1 : 0.9 } }),
        });
        if (!reponse.ok) throw new Error("ElevenLabs " + reponse.status + " " + (await reponse.text()).slice(0, 200));
        return Buffer.from(await reponse.arrayBuffer());
    }
    throw new Error("Fournisseur inconnu : " + fournisseur + " (openai ou elevenlabs).");
}

// Une coupure de réseau (« fetch failed »), trop de demandes (429) ou une panne du serveur (5xx) :
// on attend un peu et on réessaie (6 fois au plus, de 5 s à 1 min). Une clé refusée (401)
// ou une demande fausse (400) arrête tout de suite.
async function enregistrerAvecReessais(fournisseur, personnage, phrase, ton) {
    const attentes = [5, 10, 20, 40, 60, 60];
    for (let essai = 0; ; essai++) {
        try {
            return await enregistrer(fournisseur, personnage, phrase, ton);
        } catch (erreur) {
            const temporaire = /fetch failed|ECONNRESET|ETIMEDOUT|ENOTFOUND|EAI_AGAIN| 429 | 5\d\d /.test(" " + erreur.message + " ");
            if (!temporaire || essai >= attentes.length) throw erreur;
            console.error("Réseau : nouvel essai dans " + attentes[essai] + " s (" + erreur.message.slice(0, 60) + ")");
            await new Promise((fin) => setTimeout(fin, attentes[essai] * 1000));
        }
    }
}

function ecrireCatalogue() {
    const voix = {};
    for (const personnage of Object.keys(VOIX)) {
        for (const ton of TONS) {
            const nom = personnage + "-" + ton;
            const dossier = path.join(DOSSIER, nom);
            voix[nom] = {};
            if (!fs.existsSync(dossier)) continue;
            for (const fichier of fs.readdirSync(dossier).filter((n) => /^[0-9a-f]{8}\.m4a$/.test(n)).sort()) voix[nom][fichier.slice(0, 8)] = 1;
        }
    }
    fs.writeFileSync(path.join(DOSSIER, "catalogue.js"),
        "// Les phrases enregistrées en anglais (version 41) : fabriqué par scripts/creer-voix.js, ne pas\n" +
        "// modifier à la main. Une liste par voix et par ton : « femme » (Sage) et « homme » (Ballad), qui\n" +
        "// suivent le personnage de Practice ; « doux » (Hatha, Yin, relaxation) et « dynamique » (Vinyasa,\n" +
        "// Ashtanga), qui suivent le style du flow (V42). Vide tant que les fichiers audio n'ont pas été\n" +
        "// créés : la voix du téléphone est alors utilisée partout, comme avant.\n" +
        "const CATALOGUE_VOIX = { langue: \"" + LANGUE + "\", format: \"m4a\", voix: " + JSON.stringify(voix) + " };\n");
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
    if (!fournisseur) {
        ecrireCatalogue(); // la liste des fichiers déjà prêts (vide au départ)
        return;
    }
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
    const tons = argument("--ton") ? [argument("--ton")] : TONS;
    if (tons.some((t) => !CONSIGNES_PAR_TON[t])) {
        console.error("Ton inconnu (--ton doux ou dynamique).");
        process.exit(1);
    }
    for (const personnage of personnages) {
        for (const ton of tons) {
            const nom = personnage + "-" + ton;
            const dossier = path.join(DOSSIER, nom);
            fs.mkdirSync(dossier, { recursive: true });
            // La relaxation n'est dite qu'en ton doux (l'appli prend le ton doux quand l'autre manque).
            const aFaire = phrases.filter((p) => !(ton === "dynamique" && p.type === "savasana"));
            const restantes = ordreEssai(aFaire.filter((p) => !fs.existsSync(path.join(dossier, p.cle + ".m4a"))));
            let faites = 0;
            for (const phrase of restantes) {
                try {
                    convertirEnM4a(await enregistrerAvecReessais(fournisseur, personnage, phrase, ton), path.join(dossier, phrase.cle + ".m4a"));
                    faites++;
                    if (essai) console.log("  " + nom + " · " + phrase.type + " : voix/" + LANGUE + "/" + nom + "/" + phrase.cle + ".m4a « " + phrase.texte + " »");
                    else if (faites % 25 === 0) console.log(nom + " : " + faites + " / " + restantes.length);
                } catch (erreur) {
                    console.error("Arrêt : " + erreur.message + " (relancer : les phrases déjà faites sont gardées).");
                    break;
                }
            }
            console.log(nom + " : " + faites + " fichiers créés.");
        }
    }
    console.log("Catalogue : " + JSON.stringify(ecrireCatalogue()) + " phrases prêtes.");
}

principal();

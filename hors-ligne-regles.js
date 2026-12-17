// Les règles du mode hors-ligne, en fonctions « pures » (elles ne font que
// calculer : pas de page, pas de réseau). Elles sont utilisées par le service
// worker (sw.js), par l'appli (profils.js, flows.js) et par les tests.

// --- 1. Quelle stratégie pour chaque fichier demandé ? ---
// - « reseau-d-abord » : les pages HTML. On essaie internet pour avoir la
//   dernière version ; sans internet, on prend la copie gardée.
// - « cache-d-abord » : le JS, le CSS, les icônes de YogaVela. Ils sont gardés à
//   l'installation et changent avec la version (le cache est refait).
// - « au-premier-usage » : MediaPipe et son modèle, la bibliothèque Supabase.
//   Gardés la première fois qu'on s'en sert, pour la caméra sans réseau.
// - « reseau-seulement » : Supabase (comptes, base de données) et tout le
//   reste. Jamais gardé : ces réponses changent et sont personnelles.
const HOTES_AU_PREMIER_USAGE = ["cdn.jsdelivr.net", "storage.googleapis.com"];

function strategiePour(adresse, origineDuSite) {
    const url = new URL(adresse, origineDuSite);
    if (url.hostname.endsWith(".supabase.co")) return "reseau-seulement";
    if (url.origin === origineDuSite) {
        const estUnePage = url.pathname.endsWith("/") || url.pathname.endsWith(".html");
        return estUnePage ? "reseau-d-abord" : "cache-d-abord";
    }
    if (HOTES_AU_PREMIER_USAGE.includes(url.hostname)) return "au-premier-usage";
    return "reseau-seulement";
}

// --- 2. Les noms des caches ---
// Un cache par version de l'appli, plus un cache pour MediaPipe et Supabase-js
// (« yogia-externe »), qu'on garde d'une version à l'autre : ils sont gros
// et ont déjà un numéro de version précis dans leur adresse.
const CACHE_EXTERNE = "yogia-externe";

function nomDuCache(version) {
    return "yogia-" + version;
}

// Les caches à effacer quand une nouvelle version s'installe.
function cachesAEffacer(noms, version) {
    return noms.filter((nom) => nom.startsWith("yogia-") && nom !== nomDuCache(version) && nom !== CACHE_EXTERNE);
}

// --- 3. La file d'attente (« outbox ») ---
// Connecté mais sans réseau : les flows créés et les séances terminées sont
// mis en attente, puis envoyés à Supabase au retour d'internet.
// Chaque élément : { type: "flow" | "seance", id, donnees }.
// L'id est créé dans l'appli : si un envoi est refait, Supabase reconnaît
// l'id et ne crée pas de doublon.

function ajouterALaFile(file, element) {
    return [...file.filter((e) => e.id !== element.id), element];
}

function retirerDeLaFile(file, idsEnvoyes) {
    const envoyes = new Set(idsEnvoyes);
    return file.filter((e) => !envoyes.has(e.id));
}

// La liste à afficher : ce que Supabase connaît, plus ce qui attend encore
// d'être envoyé (marqué « enAttente »), sans doublon.
function fusionnerAvecLaFile(liste, file, type) {
    const connus = new Set(liste.map((e) => e.id));
    const enAttente = file
        .filter((e) => e.type === type && !connus.has(e.id))
        .map((e) => ({ ...e.donnees, enAttente: true }));
    return [...liste, ...enAttente];
}

// Est-ce une erreur de réseau (pas d'internet) plutôt qu'un vrai refus ?
function estErreurReseau(erreur, enLigne) {
    if (enLigne === false) return true;
    const texte = (erreur && (erreur.message || String(erreur))) || "";
    return /failed to fetch|network|load failed|fetch failed|networkerror/i.test(texte);
}

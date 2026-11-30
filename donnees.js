// Toutes les données de l'appli, rangées à un seul endroit.
// Les deux pages (bibliothèque et enchaînements) lisent ce fichier.

// La liste des postures. Chaque posture est un « objet » : un groupe
// d'informations entre accolades { }, avec un nom pour chaque information.
const POSTURES = [
    {
        id: "samasthiti",
        nomSanskrit: "Samasthiti",
        nomFrancais: "Posture d'équilibre",
        description: "Debout, pieds joints, poids bien réparti, mains jointes devant la poitrine.",
        salutations: ["A", "B"],
    },
    {
        id: "urdhva-hastasana",
        nomSanskrit: "Urdhva Hastasana",
        nomFrancais: "Bras levés",
        description: "Lève les bras en inspirant, paumes jointes, épaules loin des oreilles.",
        salutations: ["A"],
    },
    {
        id: "utkatasana",
        nomSanskrit: "Utkatasana",
        nomFrancais: "Chaise",
        description: "Plie les genoux comme pour t'asseoir, bras levés, poids dans les talons.",
        salutations: ["B"],
    },
    {
        id: "uttanasana",
        nomSanskrit: "Uttanasana",
        nomFrancais: "Flexion avant",
        description: "Plie-toi depuis les hanches, laisse la tête pendre, genoux souples si besoin.",
        salutations: ["A", "B"],
    },
    {
        id: "ardha-uttanasana",
        nomSanskrit: "Ardha Uttanasana",
        nomFrancais: "Demi-flexion avant",
        description: "Dos plat, mains sur les tibias ou au sol, regard vers l'avant.",
        salutations: ["A", "B"],
    },
    {
        id: "chaturanga",
        nomSanskrit: "Chaturanga Dandasana",
        nomFrancais: "Planche basse",
        description: "Corps gainé en ligne droite, coudes serrés le long du corps, au-dessus des poignets.",
        salutations: ["A", "B"],
    },
    {
        id: "chien-tete-en-haut",
        nomSanskrit: "Urdhva Mukha Svanasana",
        nomFrancais: "Chien tête en haut",
        description: "Bras tendus, poitrine ouverte, cuisses décollées du sol.",
        salutations: ["A", "B"],
    },
    {
        id: "chien-tete-en-bas",
        nomSanskrit: "Adho Mukha Svanasana",
        nomFrancais: "Chien tête en bas",
        description: "En V inversé, dos long, talons qui descendent vers le sol.",
        salutations: ["A", "B"],
    },
    {
        id: "guerrier-1",
        nomSanskrit: "Virabhadrasana I",
        nomFrancais: "Guerrier I",
        description: "Genou avant plié au-dessus de la cheville, pied arrière à 45°, bassin face à l'avant, bras levés.",
        salutations: ["B"],
    },
];

// Les enchaînements. Chaque étape renvoie à une posture par son id,
// au lieu de recopier tout son texte : on ne se répète pas.
const SALUTATIONS = {
    A: {
        titre: "Salutation au soleil A",
        etapes: [
            { posture: "samasthiti", respiration: "Position de départ" },
            { posture: "urdhva-hastasana", respiration: "Inspire" },
            { posture: "uttanasana", respiration: "Expire" },
            { posture: "ardha-uttanasana", respiration: "Inspire" },
            { posture: "chaturanga", respiration: "Expire" },
            { posture: "chien-tete-en-haut", respiration: "Inspire" },
            { posture: "chien-tete-en-bas", respiration: "Expire, puis 5 respirations" },
            { posture: "ardha-uttanasana", respiration: "Inspire" },
            { posture: "uttanasana", respiration: "Expire" },
            { posture: "urdhva-hastasana", respiration: "Inspire" },
            { posture: "samasthiti", respiration: "Expire" },
        ],
    },
    B: {
        titre: "Salutation au soleil B",
        etapes: [
            { posture: "samasthiti", respiration: "Position de départ" },
            { posture: "utkatasana", respiration: "Inspire" },
            { posture: "uttanasana", respiration: "Expire" },
            { posture: "ardha-uttanasana", respiration: "Inspire" },
            { posture: "chaturanga", respiration: "Expire" },
            { posture: "chien-tete-en-haut", respiration: "Inspire" },
            { posture: "chien-tete-en-bas", respiration: "Expire" },
            { posture: "guerrier-1", respiration: "Inspire", note: "jambe droite devant" },
            { posture: "chaturanga", respiration: "Expire" },
            { posture: "chien-tete-en-haut", respiration: "Inspire" },
            { posture: "chien-tete-en-bas", respiration: "Expire" },
            { posture: "guerrier-1", respiration: "Inspire", note: "jambe gauche devant" },
            { posture: "chaturanga", respiration: "Expire" },
            { posture: "chien-tete-en-haut", respiration: "Inspire" },
            { posture: "chien-tete-en-bas", respiration: "Expire, puis 5 respirations" },
            { posture: "ardha-uttanasana", respiration: "Inspire" },
            { posture: "uttanasana", respiration: "Expire" },
            { posture: "utkatasana", respiration: "Inspire" },
            { posture: "samasthiti", respiration: "Expire" },
        ],
    },
};

// Petite fonction utile aux deux pages : retrouver une posture grâce à son id.
function trouverPosture(id) {
    return POSTURES.find((posture) => posture.id === id);
}

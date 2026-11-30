// Toutes les données de l'appli, rangées à un seul endroit.
// Les deux pages (bibliothèque et enchaînements) lisent ce fichier.

// La liste des postures. Chaque posture est un « objet » : un groupe
// d'informations entre accolades { }, avec un nom pour chaque information.
// « avatar » décrit le petit bonhomme de profil, tourné vers la droite :
// chaque articulation a une position [x, y] dans un carré de 100 sur 100.
// x va de gauche (0) à droite (100), y va du haut (0) vers le bas (100).
// Si une jambe ou un bras est différent de l'autre, on ajoute genou2, main2...
//
// « alignement » liste les angles attendus, en degrés (180 = membre tendu).
// Pour chaque règle : la mesure (voir alignement.js), l'angle minimum et
// maximum, et le conseil à donner si l'angle est trop petit ou trop grand.
const POSTURES = [
    {
        id: "samasthiti",
        nomSanskrit: "Samasthiti",
        nomFrancais: "Posture d'équilibre",
        description: "Debout, pieds joints, poids bien réparti, mains jointes devant la poitrine.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "genou", min: 165, max: 180,
                siTropPetit: "Tends un peu plus les jambes", siTropGrand: "Tends un peu plus les jambes"
            },
            {
                mesure: "hanche", min: 165, max: 180,
                siTropPetit: "Redresse-toi : bassin sous les épaules", siTropGrand: "Redresse-toi : bassin sous les épaules"
            },
        ],
        avatar: {
            tete: [50, 20], epaule: [50, 32], hanche: [50, 56],
            coude: [53, 44], main: [60, 38],
            genou: [50, 74], cheville: [50, 92], pied: [57, 93],
        },
    },
    {
        id: "urdhva-hastasana",
        nomSanskrit: "Urdhva Hastasana",
        nomFrancais: "Bras levés",
        description: "Lève les bras en inspirant, paumes jointes, épaules loin des oreilles.",
        salutations: ["A"],
        alignement: [
            {
                mesure: "epaule", min: 150, max: 180,
                siTropPetit: "Monte les bras plus haut, près des oreilles", siTropGrand: "Monte les bras plus haut, près des oreilles"
            },
            {
                mesure: "coude", min: 160, max: 180,
                siTropPetit: "Tends bien les bras", siTropGrand: "Tends bien les bras"
            },
            {
                mesure: "genou", min: 165, max: 180,
                siTropPetit: "Garde les jambes tendues", siTropGrand: "Garde les jambes tendues"
            },
        ],
        avatar: {
            tete: [48, 20], epaule: [50, 32], hanche: [50, 56],
            coude: [55, 21], main: [58, 9],
            genou: [50, 74], cheville: [50, 92], pied: [57, 93],
        },
    },
    {
        id: "utkatasana",
        nomSanskrit: "Utkatasana",
        nomFrancais: "Chaise",
        description: "Plie les genoux comme pour t'asseoir, bras levés, poids dans les talons.",
        salutations: ["B"],
        alignement: [
            {
                mesure: "genou", min: 90, max: 140,
                siTropPetit: "Remonte un peu, tu es trop bas", siTropGrand: "Plie davantage les genoux"
            },
            {
                mesure: "epaule", min: 140, max: 180,
                siTropPetit: "Lève les bras dans le prolongement du dos", siTropGrand: "Lève les bras dans le prolongement du dos"
            },
        ],
        avatar: {
            tete: [55, 31], epaule: [52, 42], hanche: [42, 64],
            coude: [60, 32], main: [67, 23],
            genou: [58, 76], cheville: [50, 92], pied: [58, 93],
        },
    },
    {
        id: "uttanasana",
        nomSanskrit: "Uttanasana",
        nomFrancais: "Flexion avant",
        description: "Plie-toi depuis les hanches, laisse la tête pendre, genoux souples si besoin.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "hanche", min: 0, max: 60,
                siTropGrand: "Plonge davantage depuis les hanches"
            },
            {
                mesure: "genou", min: 150, max: 180,
                siTropPetit: "Tends un peu plus les jambes", siTropGrand: "Tends un peu plus les jambes"
            },
        ],
        avatar: {
            tete: [64, 83], epaule: [60, 74], hanche: [46, 54],
            coude: [58, 84], main: [55, 93],
            genou: [49, 73], cheville: [50, 92], pied: [57, 93],
        },
    },
    {
        id: "ardha-uttanasana",
        nomSanskrit: "Ardha Uttanasana",
        nomFrancais: "Demi-flexion avant",
        description: "Dos plat, mains sur les tibias ou au sol, regard vers l'avant.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "hanche", min: 60, max: 110,
                siTropPetit: "Remonte le buste : dos plat, parallèle au sol", siTropGrand: "Descends le buste : dos plat, parallèle au sol"
            },
            {
                mesure: "genou", min: 160, max: 180,
                siTropPetit: "Tends les jambes", siTropGrand: "Tends les jambes"
            },
        ],
        avatar: {
            tete: [82, 47], epaule: [73, 52], hanche: [50, 56],
            coude: [73, 64], main: [72, 75],
            genou: [50, 74], cheville: [50, 92], pied: [57, 93],
        },
    },
    {
        id: "chaturanga",
        nomSanskrit: "Chaturanga Dandasana",
        nomFrancais: "Planche basse",
        description: "Corps gainé en ligne droite, coudes serrés le long du corps, au-dessus des poignets.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "coude", min: 70, max: 110,
                siTropPetit: "Remonte un peu : coudes à environ 90°", siTropGrand: "Plie davantage les coudes, vers 90°"
            },
            {
                mesure: "hanche", min: 160, max: 180,
                siTropPetit: "Aligne ton corps : ni fesses en l'air, ni bassin qui tombe", siTropGrand: "Aligne ton corps : ni fesses en l'air, ni bassin qui tombe"
            },
            {
                mesure: "genou", min: 160, max: 180,
                siTropPetit: "Tends les jambes", siTropGrand: "Tends les jambes"
            },
        ],
        avatar: {
            tete: [84, 77], epaule: [74, 80], hanche: [50, 82],
            coude: [63, 83], main: [64, 93],
            genou: [34, 84], cheville: [18, 87], pied: [14, 93],
        },
    },
    {
        id: "chien-tete-en-haut",
        nomSanskrit: "Urdhva Mukha Svanasana",
        nomFrancais: "Chien tête en haut",
        description: "Bras tendus, poitrine ouverte, cuisses décollées du sol.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "coude", min: 160, max: 180,
                siTropPetit: "Tends les bras", siTropGrand: "Tends les bras"
            },
            {
                mesure: "genou", min: 150, max: 180,
                siTropPetit: "Garde les jambes tendues", siTropGrand: "Garde les jambes tendues"
            },
        ],
        avatar: {
            tete: [73, 59], epaule: [68, 68], hanche: [48, 82],
            coude: [68, 80], main: [68, 92],
            genou: [32, 86], cheville: [16, 90], pied: [10, 93],
        },
    },
    {
        id: "chien-tete-en-bas",
        nomSanskrit: "Adho Mukha Svanasana",
        nomFrancais: "Chien tête en bas",
        description: "En V inversé, dos long, talons qui descendent vers le sol.",
        salutations: ["A", "B"],
        alignement: [
            {
                mesure: "hanche", min: 50, max: 100,
                siTropPetit: "Recule un peu les mains pour ouvrir l'angle", siTropGrand: "Pousse les hanches vers le haut et l'arrière"
            },
            {
                mesure: "genou", min: 150, max: 180,
                siTropPetit: "Tends les jambes, talons vers le sol", siTropGrand: "Tends les jambes, talons vers le sol"
            },
            {
                mesure: "epaule", min: 150, max: 180,
                siTropPetit: "Allonge les bras dans le prolongement du dos", siTropGrand: "Allonge les bras dans le prolongement du dos"
            },
        ],
        avatar: {
            tete: [60, 82], epaule: [64, 74], hanche: [46, 58],
            coude: [72, 82], main: [80, 91],
            genou: [38, 74], cheville: [30, 90], pied: [37, 93],
        },
    },
    {
        id: "guerrier-1",
        nomSanskrit: "Virabhadrasana I",
        nomFrancais: "Guerrier I",
        description: "Genou avant plié au-dessus de la cheville, pied arrière à 45°, bassin face à l'avant, bras levés.",
        salutations: ["B"],
        alignement: [
            {
                mesure: "genouLePlusPlie", min: 80, max: 120,
                siTropPetit: "Remonte un peu : genou avant au-dessus de la cheville", siTropGrand: "Plie davantage le genou avant"
            },
            {
                mesure: "genouLePlusTendu", min: 155, max: 180,
                siTropPetit: "Tends la jambe arrière", siTropGrand: "Tends la jambe arrière"
            },
            {
                mesure: "epaule", min: 150, max: 180,
                siTropPetit: "Lève les bras plus haut", siTropGrand: "Lève les bras plus haut"
            },
        ],
        avatar: {
            tete: [52, 28], epaule: [52, 40], hanche: [52, 64],
            coude: [55, 28], main: [57, 17],
            genou: [70, 75], cheville: [68, 92], pied: [76, 93],
            // La jambe arrière est différente de la jambe avant :
            genou2: [38, 77], cheville2: [24, 90], pied2: [18, 93],
        },
    },
];

// Les enchaînements. Chaque étape renvoie à une posture par son id,
// au lieu de recopier tout son texte : on ne se répète pas.
// « respirations » indique combien de respirations on reste dans la posture
// (s'il n'est pas précisé, on compte une seule respiration).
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
            { posture: "chien-tete-en-bas", respiration: "Expire, puis 5 respirations", respirations: 5 },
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
            { posture: "chien-tete-en-bas", respiration: "Expire, puis 5 respirations", respirations: 5 },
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

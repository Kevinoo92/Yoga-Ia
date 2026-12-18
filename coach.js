// Le « coach » : il décide QUAND la voix doit corriger la posture, à partir
// des mesures de la caméra (voir correcteur.js et alignement.js).
//
// Ce fichier ne touche ni à la page, ni à la voix, ni à l'horloge : on lui
// donne l'heure (« maintenant », en secondes) et il répond par une phrase à
// dire, ou null. C'est ce qui permet de le tester facilement dans tests.js.
//
// Les règles, pour ne pas saouler la personne :
// - une erreur doit durer un peu (PERSISTANCE) avant d'être dite : on ignore
//   ainsi les mesures instables de la caméra ;
// - au maximum une phrase toutes les INTERVALLE_MINIMUM secondes ;
// - jamais pendant que la voix parle déjà ;
// - jamais deux fois de suite la même phrase avant ANTI_REPETITION secondes ;
// - une courte félicitation quand l'erreur dite est corrigée ;
// - si le corps n'est plus visible pendant ABSENCE secondes : une seule fois
//   « Step back so I can see you ».

const REGLAGES_COACH = {
    DELAI_DEBUT: 2,         // on laisse le temps de se mettre en place
    PERSISTANCE: 1.75,
    INTERVALLE_MINIMUM: 6,
    ANTI_REPETITION: 12,
    ABSENCE: 3,
};

const FELICITATIONS = ["Good, hold it there.", "That's it, well done.", "Great, keep breathing."];
const PHRASE_ABSENCE = "Step back so I can see you.";

function creerCoach(maintenant = 0) {
    return {
        intervalle: REGLAGES_COACH.INTERVALLE_MINIMUM, // version 33 : selon le niveau (reglagesSelonNiveau)
        debut: maintenant,          // quand la posture a commencé
        erreur: null,               // l'erreur en cours : { cle, message }
        erreurDepuis: 0,            // depuis quand elle dure
        corrigee: null,             // la clé de la dernière erreur dite (on attend sa correction)
        derniereParole: -Infinity,  // quand le coach a parlé pour la dernière fois
        dernierePhrase: null,
        absentDepuis: null,
        absenceDite: false,
        felicitation: 0,            // pour varier les félicitations
    };
}

// Une nouvelle posture commence : on repart de zéro (mais on garde la
// dernière phrase, pour l'anti-répétition).
function reinitialiserCoach(coach, maintenant) {
    Object.assign(coach, creerCoach(maintenant), {
        derniereParole: coach.derniereParole,
        dernierePhrase: coach.dernierePhrase,
        felicitation: coach.felicitation,
        intervalle: coach.intervalle,
    });
}

// L'écart entre l'angle mesuré et la zone attendue, en degrés.
function ecartRegle(resultat) {
    // Un conseil de placement (« Turn sideways… ») n'a pas d'angle : il passe en premier.
    if (typeof resultat.angle !== "number") return 1000;
    if (resultat.angle < resultat.regle.min) return resultat.regle.min - resultat.angle;
    return resultat.angle - resultat.regle.max;
}

// La correction la plus importante : celle dont l'écart est le plus grand.
// Version 33 : le défaut habituel de la personne passe en premier, avec « Remember: ».
function correctionPrincipale(resultats) {
    const aCorriger = resultats.filter((r) => r.statut === "a-corriger");
    if (aCorriger.length === 0) return null;
    const habituel = aCorriger.find((r) => r.habituel && typeof r.angle === "number");
    if (habituel && !aCorriger.some((r) => typeof r.angle !== "number")) {
        return { cle: habituel.regle.mesure + " " + habituel.message, message: "Remember: " + lettreMinusculeCoach(habituel.message) };
    }
    const pire = aCorriger.reduce((a, b) => (ecartRegle(b) > ecartRegle(a) ? b : a));
    return { cle: pire.regle.mesure + " " + pire.message, message: pire.message };
}

function lettreMinusculeCoach(texte) {
    return texte.charAt(0).toLowerCase() + texte.slice(1);
}

// Le coach parle-t-il trop souvent ? Peut-il dire cette phrase ?
function peutDire(coach, phrase, maintenant, voixOccupee) {
    if (voixOccupee) return false;
    if (maintenant - coach.derniereParole < (coach.intervalle || REGLAGES_COACH.INTERVALLE_MINIMUM)) return false;
    if (phrase === coach.dernierePhrase && maintenant - coach.derniereParole < REGLAGES_COACH.ANTI_REPETITION) return false;
    return true;
}

function dire(coach, phrase, maintenant) {
    coach.derniereParole = maintenant;
    coach.dernierePhrase = phrase;
    return phrase;
}

// À appeler à chaque nouvelle mesure de la caméra.
// resultats : la liste renvoyée par verifierPosture, ou null si le corps n'est pas visible.
// Renvoie la phrase à dire, ou null.
function analyserPourCoach(coach, resultats, maintenant, voixOccupee = false) {
    // 1. Le corps n'est pas visible
    if (resultats === null) {
        coach.erreur = null;
        if (coach.absentDepuis === null) coach.absentDepuis = maintenant;
        const assezLongtemps = maintenant - coach.absentDepuis >= REGLAGES_COACH.ABSENCE;
        if (assezLongtemps && !coach.absenceDite && !voixOccupee) {
            coach.absenceDite = true;
            return dire(coach, PHRASE_ABSENCE, maintenant);
        }
        return null;
    }
    coach.absentDepuis = null;
    coach.absenceDite = false;

    if (resultats.length === 0) return null; // pas de règles pour cette posture
    if (maintenant - coach.debut < REGLAGES_COACH.DELAI_DEBUT) return null;

    // 2. L'erreur dite a disparu : on félicite
    const erreur = correctionPrincipale(resultats);
    const encoreLa = coach.corrigee !== null && resultats.some((r) =>
        r.statut === "a-corriger" && r.regle.mesure + " " + r.message === coach.corrigee);
    if (coach.corrigee !== null && !encoreLa) {
        const bravo = FELICITATIONS[coach.felicitation % FELICITATIONS.length];
        // La félicitation n'attend pas les 6 secondes : elle doit arriver tout de suite.
        if (!voixOccupee && bravo !== coach.dernierePhrase) {
            coach.corrigee = null;
            coach.felicitation++;
            coach.erreur = null;
            return dire(coach, bravo, maintenant);
        }
    }

    // 3. Une erreur : on attend qu'elle dure un peu, puis on la dit
    if (erreur === null) {
        coach.erreur = null;
        return null;
    }
    if (coach.erreur === null || coach.erreur.cle !== erreur.cle) {
        coach.erreur = erreur;
        coach.erreurDepuis = maintenant;
        return null;
    }
    const persistante = maintenant - coach.erreurDepuis >= REGLAGES_COACH.PERSISTANCE;
    if (persistante && peutDire(coach, erreur.message, maintenant, voixOccupee)) {
        coach.corrigee = erreur.cle;
        return dire(coach, erreur.message, maintenant);
    }
    return null;
}

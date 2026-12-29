// Le guide vocal d'Align (28 décembre 2026, remarque de Kevin après son test dans une
// chambre : « le téléphone n'est pas à portée de main »). Quand la caméra est allumée, la
// voix guide la personne sans qu'elle ait à regarder l'écran :
// 1. « placement » : tant que le corps n'est pas entièrement visible, elle dit où aller
//    (reculer, se décaler), au plus toutes les 10 secondes ;
// 2. « preparation » : dès que tout le corps est visible, « Get ready. », le nom de la posture
//    et comment s'y placer (sa description), puis un temps pour s'installer ;
// 3. « tenue » : « Now hold the pose and breathe calmly. », puis les conseils de la posture un
//    par un (toutes les 12 secondes, seulement quand la voix et le coach se taisent) ;
// 4. « fin » : « Well done. Rest when you're ready. », puis le silence (le coach continue).
// Si la personne sort de l'image plus de 4 secondes, on revient au placement.
// Pendant le bilan par IA (son propre décompte), le guide se tait (enPause).
// Règles pures, testées : le temps est passé en paramètre.

// Les phrases fixes, enregistrées par scripts/creer-voix.js (voix enregistrée).
const PHRASES_GUIDE_ALIGNEMENT = [
    "Take a few steps back so your whole body is in the picture.",
    "Move a little to your left.",
    "Move a little to your right.",
    "Come a little closer.",
    "Get ready.",
    "Now hold the pose and breathe calmly.",
    "Well done. Rest when you're ready.",
    "Get back on your mat and get into the pose. The check starts in 10 seconds.",
    "Hold still for 8 seconds.",
    "Done. You can relax.",
];

// Le conseil de placement affiché (TEXTES_CADRAGE_COURTS, alignement.js) → la phrase dite.
const VOIX_PLACEMENT = {
    "Step back": PHRASES_GUIDE_ALIGNEMENT[0],
    "Move left": PHRASES_GUIDE_ALIGNEMENT[1],
    "Move right": PHRASES_GUIDE_ALIGNEMENT[2],
    "Come closer": PHRASES_GUIDE_ALIGNEMENT[3],
};

const GUIDE_ECART_PLACEMENT = 10;  // secondes entre deux conseils de placement
const GUIDE_ECART_CONSEILS = 12;   // secondes entre deux conseils pendant la tenue
const GUIDE_ABSENCE_MAX = 4;       // secondes hors de l'image avant de revenir au placement
const GUIDE_INSTALLATION_MIN = 6;  // secondes au moins pour se mettre en place

function creerGuideAlignement(posture, temps) {
    return {
        posture,
        etape: "placement",
        depuis: temps,          // début de l'étape
        derniereParole: -Infinity,
        conseil: 0,             // le prochain conseil à dire pendant la tenue
        absentDepuis: null,
        enPause: false,
    };
}

// Le temps pour se placer après « Get ready. » : le temps de dire la description, plus 4 s.
function dureeInstallationGuide(posture) {
    const mots = String((posture && posture.description) || "").split(/\s+/).filter(Boolean).length;
    return Math.max(GUIDE_INSTALLATION_MIN, Math.round(mots / 2.5) + 4);
}

// La phrase de placement selon le conseil court (« Step back »…), ou par défaut reculer.
function phrasePlacement(conseilCourt) {
    return VOIX_PLACEMENT[conseilCourt] || PHRASES_GUIDE_ALIGNEMENT[0];
}

// Fait avancer le guide. etat : { temps, visible (tout le corps dans l'image), conseilCourt
// (le conseil de placement court, ou null), voixLibre }. Renvoie la phrase à dire, ou null.
function avancerGuideAlignement(guide, { temps, visible, conseilCourt = null, voixLibre = true }) {
    if (guide.enPause) return null;
    const dire = (phrase) => {
        guide.derniereParole = temps;
        return phrase;
    };
    const changer = (etape) => {
        guide.etape = etape;
        guide.depuis = temps;
    };

    if (!visible) {
        if (guide.absentDepuis === null) guide.absentDepuis = temps;
        if (guide.etape !== "placement" && temps - guide.absentDepuis >= GUIDE_ABSENCE_MAX) changer("placement");
        if (guide.etape === "placement" && voixLibre && temps - guide.depuis >= 2 &&
            temps - guide.derniereParole >= GUIDE_ECART_PLACEMENT) {
            return dire(phrasePlacement(conseilCourt));
        }
        return null;
    }
    guide.absentDepuis = null;

    if (guide.etape === "placement") {
        if (!voixLibre) return null;
        changer("preparation");
        guide.conseil = 0;
        const posture = guide.posture;
        return dire(["Get ready.", posture.nom + ".", posture.description || ""].join(" ").trim());
    }
    if (guide.etape === "preparation") {
        if (temps - guide.depuis < dureeInstallationGuide(guide.posture) || !voixLibre) return null;
        changer("tenue");
        return dire(PHRASES_GUIDE_ALIGNEMENT[5]);
    }
    if (guide.etape === "tenue") {
        if (!voixLibre || temps - guide.derniereParole < GUIDE_ECART_CONSEILS) return null;
        const conseils = guide.posture.conseils || [];
        if (guide.conseil < conseils.length) return dire(conseils[guide.conseil++]);
        changer("fin");
        return dire(PHRASES_GUIDE_ALIGNEMENT[6]);
    }
    return null; // « fin » : le guide se tait, le coach continue
}

// Le coach (corrections) attend que la personne soit placée et installée.
function coachPermisParGuide(guide) {
    return !guide || guide.enPause || guide.etape === "tenue" || guide.etape === "fin";
}

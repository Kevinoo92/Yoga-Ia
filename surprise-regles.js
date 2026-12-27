// « 🎲 Surprise me » (version 41, idée du comparatif) : une séance complète, créée en un clic,
// selon le temps, la zone et le style choisis (et le niveau du profil de pratique).
//
// La séance est fabriquée à partir d'une « graine » (un nombre) : la même adresse
// (« seance.html?flow=surprise:20-hips-hatha-b-12345 ») donne toujours la même séance.
// Practice peut donc la retrouver, la reprendre (« ▶ Continue ») ou la noter dans l'historique,
// sans rien enregistrer en ligne.
//
// Une séance bien construite, comme celles de YogaVela : arrivée, échauffement en mouvement,
// salutations, postures debout (les deux côtés), équilibre, postures au sol pour la zone choisie,
// une torsion douce, puis Savasana, la tenue la plus longue. Jamais de posture « High risk »
// ni « Expert », jamais au-dessus du niveau, et les zones à ménager sont respectées.
// Fonctions pures (le hasard vient de la graine), testées.

const OPTIONS_SURPRISE = {
    minutes: [10, 20, 30, 60], // 60 : version 43, demande de Kevin
    zones: ["any", "hips", "hamstrings", "spine", "shoulders", "core"],
    styles: ["vinyasa", "hatha", "yin"],
    niveaux: { b: "Beginner", i: "Intermediate", a: "Advanced" },
};

const NOMS_ZONES_SURPRISE = {
    any: "Whole body", hips: "Hips", hamstrings: "Hamstrings", spine: "Back", shoulders: "Shoulders", core: "Core",
};

// Ce que la séance construit elle-même (salutations, échauffement, fin) : jamais tiré au sort.
const POSTURES_HORS_SURPRISE = ["samasthiti", "savasana", "balasana", "urdhva-hastasana", "uttanasana",
    "ardha-uttanasana", "phalakasana", "chaturanga", "chien-tete-en-haut", "chien-tete-en-bas", "bhujangasana",
    "ashtangasana", "supta-matsyendrasana", "tadasana"];

const ECHAUFFEMENTS_SURPRISE = ["cat-cow", "arm-sweeps", "chair-rises", "bird-dog"];

// Combien de postures de chaque partie, selon le temps.
const PLAN_SURPRISE = {
    10: { echauffement: 1, salutations: 2, debout: 2, equilibre: 0, sol: 2, savasana: 10 },
    20: { echauffement: 2, salutations: 3, debout: 3, equilibre: 1, sol: 3, savasana: 15 },
    30: { echauffement: 2, salutations: 4, debout: 4, equilibre: 1, sol: 5, savasana: 20 },
    60: { echauffement: 3, salutations: 5, debout: 7, equilibre: 2, sol: 9, savasana: 30 },
};

// Un générateur de hasard qui dépend seulement de la graine (« mulberry32 »).
function hasardSurprise(graine) {
    let etat = graine >>> 0;
    return function () {
        etat = (etat + 0x6D2B79F5) >>> 0;
        let t = etat;
        t = Math.imul(t ^ (t >>> 15), t | 1);
        t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
        return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
}

function lettreNiveau(niveau) {
    return Object.keys(OPTIONS_SURPRISE.niveaux).find((lettre) => OPTIONS_SURPRISE.niveaux[lettre] === niveau) || "b";
}

// { minutes, zone, style, niveau, graine } → « surprise:20-hips-hatha-b-12345 ».
function idSurprise(options) {
    return "surprise:" + [options.minutes, options.zone, options.style, lettreNiveau(options.niveau), options.graine >>> 0].join("-");
}

// L'inverse, en vérifiant chaque morceau. Renvoie les options ou null.
function optionsSurprise(id) {
    const trouve = String(id || "").match(/^surprise:(\d+)-([a-z]+)-([a-z]+)-([bia])-(\d{1,10})$/);
    if (!trouve) return null;
    const minutes = Number(trouve[1]);
    if (!OPTIONS_SURPRISE.minutes.includes(minutes) || !OPTIONS_SURPRISE.zones.includes(trouve[2]) ||
        !OPTIONS_SURPRISE.styles.includes(trouve[3])) return null;
    return { minutes, zone: trouve[2], style: trouve[3], niveau: OPTIONS_SURPRISE.niveaux[trouve[4]], graine: Number(trouve[5]) >>> 0 };
}

// Une nouvelle graine (pour le bouton).
function nouvelleGraine(hasard = Math.random) {
    return Math.floor(hasard() * 1e9);
}

// Les postures qu'on peut tirer au sort pour une partie de la séance.
function candidatesSurprise(options, zonesAMenager, filtre) {
    return POSTURES.filter((posture) =>
        !POSTURES_HORS_SURPRISE.includes(posture.id) &&
        !jamaisProposee(posture) &&
        !posture.dynamique &&
        !(posture.types || []).includes("Inversion") &&
        convientAuNiveau(posture, options.niveau) &&
        zonesAMenagerPour(posture, zonesAMenager).length === 0 &&
        filtre(posture));
}

// Tire « nombre » postures, celles de la zone choisie d'abord (si possible), sans deux de la même famille.
function tirerPostures(candidates, nombre, zone, hasard, dejaPrises) {
    const melange = [...candidates];
    for (let i = melange.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [melange[i], melange[j]] = [melange[j], melange[i]];
    }
    const dansLaZone = (p) => zone === "any" || (p.zones || []).includes(zone);
    melange.sort((a, b) => Number(dansLaZone(b)) - Number(dansLaZone(a)));
    const familles = new Set();
    const choisies = [];
    for (const posture of melange) {
        if (choisies.length >= nombre) break;
        if (dejaPrises.has(posture.id)) continue;
        const famille = typeof FAMILLES_POSTURES !== "undefined"
            ? FAMILLES_POSTURES.find((f) => f.postures.includes(posture.id)) : null;
        const cleFamille = famille ? famille.id || famille.nom : posture.id;
        if (familles.has(cleFamille)) continue;
        familles.add(cleFamille);
        dejaPrises.add(posture.id);
        choisies.push(posture);
    }
    return choisies;
}

// La tenue d'une posture dans la séance : 5 à 10 respirations en Hatha, 5 en Vinyasa (3 pour un débutant).
// « plus » : des respirations en plus, quand il n'y a plus assez de postures pour remplir le temps.
// Un étirement profond (tenue habituelle de 8 respirations ou plus) n'est jamais tenu moins de 5 respirations.
function tenueSurprise(posture, options, plus = 0) {
    if (options.style === "vinyasa") return Math.max(posture.tenue >= 8 ? 5 : 3, options.niveau === "Beginner" ? 3 : 5) + plus;
    return Math.max(5, Math.min(10, tenuePourNiveau(posture, options.niveau))) + plus;
}

function etapesDeuxCotes(posture, respirations) {
    return posture.deuxCotes ? deuxCotesDeBase(posture.id, respirations) : [etapeDeBase(posture.id, respirations)];
}

// Le nombre de secondes d'une liste d'étapes, comme Practice la jouera (27 décembre 2026, remarque
// de Kevin : « 10 min » donnait 12 à 13 min). Le rythme du style ET le temps pour se placer
// (installationEtape) comptent. Toujours au rythme « Auto » : la même adresse redonne la même
// séance, quel que soit le réglage de la personne.
function secondesSurprise(etapes, style) {
    const flow = { style, complete: true, surprise: true, etapes,
        ...(style === "yin" ? { rythmeConseille: STYLES_FLOW.yin.rythme } : {}) };
    return etapes.reduce((total, etape) => total + dureeEtapeFlow(flow, etape, RYTHME_AUTO), 0);
}

// Une séance Surprise peut finir un peu avant le temps choisi, jamais beaucoup après.
const SURPRISE_MIN = 0.96;
const SURPRISE_MAX = 1.03;

// Une séance avec « plan » postures dans chaque partie.
function construireSurprise(options, zonesAMenager, plan) {
    const hasard = hasardSurprise(options.graine);
    const vinyasa = options.style === "vinyasa";
    const debutant = options.niveau === "Beginner";
    const prises = new Set();

    // 1. Arriver, puis s'échauffer en mouvement.
    const debut = [{ posture: "samasthiti", respiration: "Arrive and breathe", respirations: 4 }];
    const echauffements = ECHAUFFEMENTS_SURPRISE.filter((id) => {
        const posture = trouverPosture(id);
        return posture && zonesAMenagerPour(posture, zonesAMenager).length === 0;
    });
    const melangeEchauffement = [...echauffements].sort(() => hasard() - 0.5);
    for (const id of melangeEchauffement.slice(0, plan.echauffement)) debut.push(etapeDeBase(id, 8));

    // 2. Les salutations (douces pour un débutant ou en Hatha).
    // Une zone à ménager touchée (les poignets dans la planche…) : pas de salutation ni de vinyasa
    // entre les côtés ; d'autres postures prennent le temps.
    const sure = (etapes) => etapes.every((e) => zonesAMenagerPour(trouverPosture(e.posture), zonesAMenager).length === 0);
    const salutation = vinyasa && !debutant ? SALUTATION_VINYASA : SALUTATION_DOUCE;
    const salutations = sure(salutation) ? repeter(salutation, vinyasa ? plan.salutations : Math.max(1, plan.salutations - 1)) : [];

    // Savasana reste la tenue la plus longue de la séance (2 respirations de plus au moins).
    const savasana = vinyasa ? plan.savasana * 2 : plan.savasana; // à 2,5 s la respiration, il en faut plus
    const plafond = (respirations) => Math.min(savasana - 2, respirations);

    // 3. Les postures debout, les deux côtés ; en Vinyasa, enchaînées avec un petit vinyasa entre les côtés.
    const debout = tirerPostures(candidatesSurprise(options, zonesAMenager,
        (p) => p.position === "Standing" && !(p.types || []).includes("Balance")), plan.debout, options.zone, hasard, prises);
    let etapesDebout;
    if (vinyasa) {
        etapesDebout = enchainementDeuxCotes(debout.map((p) => [p.id, plafond(tenueSurprise(p, options, plan.tenuePlus))]),
            sure(debutant ? VINYASA_DOUX : VINYASA_COURT) ? (debutant ? VINYASA_DOUX : VINYASA_COURT) : []);
    } else {
        etapesDebout = debout.flatMap((p) => etapesDeuxCotes(p, plafond(tenueSurprise(p, options, plan.tenuePlus))));
    }

    // 4. Un équilibre.
    const equilibres = tirerPostures(candidatesSurprise(options, zonesAMenager,
        (p) => p.position === "Standing" && (p.types || []).includes("Balance")), plan.equilibre, "any", hasard, prises);
    const etapesEquilibre = equilibres.flatMap((p) => etapesDeuxCotes(p, plafond(Math.max(5, tenueSurprise(p, options)))));

    // 5. Au sol : assis puis allongé, pour la zone choisie. Tenues plus longues (étirements profonds).
    const sol = tirerPostures(candidatesSurprise(options, zonesAMenager,
        (p) => p.position === "Seated" || p.position === "Floor"), plan.sol, options.zone, hasard, prises);
    sol.sort((a, b) => (a.position === b.position ? 0 : a.position === "Seated" ? -1 : 1));
    const tenueSol = (p) => Math.max(5, Math.min(savasana - 2, (vinyasa ? 6 : tenueSurprise(p, options) + 2) + plan.tenuePlus));
    const etapesSol = sol.flatMap((p) => etapesDeuxCotes(p, tenueSol(p)));

    // 6. Une torsion douce sur le dos (sauf si le dos est à ménager), puis Savasana.
    const torsion = trouverPosture("supta-matsyendrasana");
    const fin = torsion && zonesAMenagerPour(torsion, zonesAMenager).length === 0
        ? deuxCotesDeBase("supta-matsyendrasana", 5) : [];
    fin.push(etapeDeBase("savasana", savasana));

    return {
        etapes: [...debut, ...salutations, ...etapesDebout, ...etapesEquilibre, ...etapesSol, ...fin],
        complet: debout.length === plan.debout && sol.length === plan.sol,
    };
}

// --- Version 42 : une séance Yin (demande de Kevin) ---
// Assis, puis allongé ; de longues tenues passives (en minutes), une torsion, puis Savasana.
// Pas d'échauffement debout ni de salutation. Respiration de 5 s (STYLES_FLOW.yin).
const PLAN_SURPRISE_YIN = {
    10: { tenue: 1.5, savasana: 2 },
    20: { tenue: 2, savasana: 3 },
    30: { tenue: 3, savasana: 5 },
    60: { tenue: 4, savasana: 6 },
};

function composerSurpriseYin(options, zonesAMenager) {
    const hasard = hasardSurprise(options.graine);
    const plan = PLAN_SURPRISE_YIN[options.minutes];
    const cible = options.minutes * 60;
    const secondes = (etapes) => secondesSurprise(etapes, "yin");
    const debut = [etapeYin("sukhasana", 1, "Arrive and settle")];
    const torsion = trouverPosture("supta-matsyendrasana");
    const fin = torsion && zonesAMenagerPour(torsion, zonesAMenager).length === 0
        ? deuxCotesYin("supta-matsyendrasana", Math.min(2, plan.tenue)) : [];
    fin.push(etapeYin("savasana", plan.savasana));
    // Les postures Yin : au sol ou assises, des étirements profonds (tenue habituelle de 8 respirations ou plus).
    const candidates = candidatesSurprise(options, zonesAMenager,
        (p) => (p.position === "Seated" || p.position === "Floor") && p.tenue >= 8 && p.id !== "sukhasana");
    // « Core » n'existe pas en Yin (grisé dans la fenêtre) ; par une adresse, il devient le dos.
    const zone = options.zone === "core" ? "spine" : options.zone;
    const choisies = tirerPostures(candidates, candidates.length, zone, hasard, new Set());
    const milieu = [];
    for (const posture of choisies) {
        const etapes = posture.deuxCotes ? deuxCotesYin(posture.id, plan.tenue) : [etapeYin(posture.id, plan.tenue)];
        if (secondes([...debut, ...milieu, ...etapes, ...fin]) > cible * SURPRISE_MAX) continue;
        milieu.push(...etapes);
        if (secondes([...debut, ...milieu, ...fin]) >= cible * 0.97) break;
    }
    // Assis d'abord, puis allongé (sur le ventre ou sur le dos).
    const position = (etape) => (trouverPosture(etape.posture).position === "Seated" ? 0 : 1);
    const ordonnees = milieu.map((etape, index) => ({ etape, index }))
        .sort((a, b) => position(a.etape) - position(b.etape) || a.index - b.index)
        .map(({ etape }) => etape);
    return [...debut, ...ordonnees, ...fin];
}

// La séance. options = { minutes, zone, style, niveau, graine } ; zonesAMenager : celles du profil.
// On part du plan de base, puis on ajoute des postures (au sol, debout, une salutation en Vinyasa)
// jusqu'à remplir le temps choisi (à 8 % près, sans le dépasser de beaucoup).
function composerSurprise(options, zonesAMenager = []) {
    if (options.style === "yin") return emballerSurprise(options, composerSurpriseYin(options, zonesAMenager));
    const cible = options.minutes * 60;
    const plan = { ...PLAN_SURPRISE[options.minutes], tenuePlus: 0 };
    // En Vinyasa, une respiration ne dure que 2,5 s : on allonge aussi les tenues (« tenue »).
    const ajouts = options.style === "vinyasa" ? ["salutations", "debout", "sol", "tenue"] : ["sol", "debout", "sol"];
    let seance = construireSurprise(options, zonesAMenager, plan);
    const epuisees = new Set();
    // Pas plus de 3 salutations en plus : ce serait répétitif (une heure de Vinyasa en garde plus, comme en cours).
    const longue = options.minutes >= 60;
    const maxSalutations = plan.salutations + (longue ? 8 : 3);
    const maxTenuePlus = longue ? 10 : 6;
    for (let essai = 0; essai < 120 && secondesSurprise(seance.etapes, options.style) < cible * SURPRISE_MIN; essai++) {
        // Plus de postures possibles : on tient un peu plus longtemps (jusqu'à 4 respirations de plus en Hatha).
        if ([...new Set(ajouts)].every((p) => epuisees.has(p))) {
            if (options.style === "vinyasa" || plan.tenuePlus >= (longue ? 6 : 4)) break;
            plan.tenuePlus++;
            seance = construireSurprise(options, zonesAMenager, plan);
            continue;
        }
        const partie = ajouts[essai % ajouts.length];
        if (epuisees.has(partie)) continue;
        if (partie === "tenue") {
            if (plan.tenuePlus >= maxTenuePlus) epuisees.add("tenue");
            else plan.tenuePlus++;
            seance = construireSurprise(options, zonesAMenager, plan);
            continue;
        }
        plan[partie]++;
        const suivante = construireSurprise(options, zonesAMenager, plan);
        if ((partie === "salutations" && (plan.salutations > maxSalutations || suivante.etapes.length === seance.etapes.length)) || (partie !== "salutations" && !suivante.complet)) {
            plan[partie]--; // plus assez de postures pour cette partie : on n'y touche plus
            epuisees.add(partie);
            continue;
        }
        // Une partie de plus ferait dépasser le temps : on n'en ajoute plus de celle-là.
        if (secondesSurprise(suivante.etapes, options.style) > cible * SURPRISE_MAX) {
            plan[partie]--;
            epuisees.add(partie);
            continue;
        }
        seance = suivante;
    }
    // Trop long dès le départ (le plan de base, avec le temps pour se placer) : on retire, dans cet
    // ordre, des respirations en plus, une posture au sol, une debout, une salutation, un échauffement.
    const retraits = [["tenuePlus", 0], ["sol", 1], ["debout", 1], ["salutations", 1], ["equilibre", 0], ["echauffement", 0], ["sol", 1]];
    for (let essai = 0; essai < 60 && secondesSurprise(seance.etapes, options.style) > cible * SURPRISE_MAX; essai++) {
        const retrait = retraits.find(([partie, minimum]) => plan[partie] > minimum);
        if (!retrait) break;
        plan[retrait[0]]--;
        seance = construireSurprise(options, zonesAMenager, plan);
    }
    return emballerSurprise(options, seance.etapes);
}

// Le flow « Surprise » : son adresse, son titre et ses étapes.
function emballerSurprise(options, etapes) {
    const style = STYLES_FLOW[options.style];
    return {
        id: idSurprise(options),
        titre: "🎲 Surprise: " + options.minutes + "-min " + style.nom + (options.zone === "any" ? "" : " · " + NOMS_ZONES_SURPRISE[options.zone]),
        description: "A new session made just for you" + (options.zone === "any" ? "" : ", with a focus on your " + NOMS_ZONES_SURPRISE[options.zone].toLowerCase()) + ".",
        style: options.style,
        ...(options.style === "yin" ? { rythmeConseille: STYLES_FLOW.yin.rythme } : {}),
        complete: true,
        surprise: true,
        etapes,
    };
}

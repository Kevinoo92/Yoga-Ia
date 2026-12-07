// Les calculs de la page Progress et de l'écran de fin de séance (version 18),
// en fonctions « pures » : on leur donne les séances et la date d'aujourd'hui,
// elles renvoient des chiffres. Elles sont testées dans tests.js.
// Une séance : { date (texte ISO), secondes, postures: [ids], flowId, titre }.
// Les jours sont comptés à l'heure de l'appareil.

const JOUR_EN_MS = 24 * 60 * 60 * 1000;

// Le jour d'une date, au format « 2026-12-07 », à l'heure de l'appareil.
function jourLocal(date) {
    const d = new Date(date);
    return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0");
}

// Le même jour, « n » jours plus tôt (ou plus tard si n est négatif).
// On passe par midi pour ne jamais tomber à côté lors d'un changement d'heure.
function decalerJour(date, n) {
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    d.setDate(d.getDate() - n);
    return d;
}

// La série en cours : combien de jours d'affilée, jusqu'à aujourd'hui (ou hier,
// si on n'a pas encore pratiqué aujourd'hui).
function serieActuelle(seances, maintenant) {
    const jours = new Set(seances.map((s) => jourLocal(s.date)));
    let ecart = jours.has(jourLocal(maintenant)) ? 0 : 1;
    let serie = 0;
    while (jours.has(jourLocal(decalerJour(maintenant, ecart)))) {
        serie++;
        ecart++;
    }
    return serie;
}

// La plus longue série de jours d'affilée, depuis toujours.
function meilleureSerie(seances) {
    const jours = [...new Set(seances.map((s) => jourLocal(s.date)))].sort();
    let meilleure = 0;
    let enCours = 0;
    let precedent = null;
    for (const jour of jours) {
        const lendemain = precedent ? jourLocal(decalerJour(new Date(precedent + "T12:00:00"), -1)) : null;
        enCours = jour === lendemain ? enCours + 1 : 1;
        meilleure = Math.max(meilleure, enCours);
        precedent = jour;
    }
    return meilleure;
}

// Les minutes pratiquées pendant le mois de « maintenant ».
function minutesDuMois(seances, maintenant) {
    const mois = jourLocal(maintenant).slice(0, 7); // « 2026-12 »
    const secondes = seances.filter((s) => jourLocal(s.date).startsWith(mois)).reduce((t, s) => t + (s.secondes || 0), 0);
    return Math.round(secondes / 60);
}

// Le calendrier des dernières semaines, comme les petits carrés de GitHub :
// une liste de semaines (du lundi au dimanche), chaque jour avec ses minutes.
// niveau : 0 (rien), 1 (moins de 5 min), 2 (moins de 15), 3 (15 min et plus).
function calendrierPratique(seances, maintenant, semaines = 12) {
    const minutesParJour = {};
    for (const s of seances) {
        const jour = jourLocal(s.date);
        minutesParJour[jour] = (minutesParJour[jour] || 0) + (s.secondes || 0) / 60;
    }
    const aujourdhui = jourLocal(maintenant);
    const ecartLundi = (new Date(maintenant).getDay() + 6) % 7; // 0 = lundi
    const premier = ecartLundi + (semaines - 1) * 7;          // le lundi de la première semaine
    const resultat = [];
    for (let semaine = 0; semaine < semaines; semaine++) {
        const jours = [];
        for (let j = 0; j < 7; j++) {
            const date = decalerJour(maintenant, premier - semaine * 7 - j);
            const jour = jourLocal(date);
            const minutes = Math.round(minutesParJour[jour] || 0);
            jours.push({
                jour,
                minutes,
                futur: jour > aujourdhui,
                niveau: minutes === 0 && !minutesParJour[jour] ? 0 : minutes < 5 ? 1 : minutes < 15 ? 2 : 3,
            });
        }
        resultat.push(jours);
    }
    return resultat;
}

// Les badges à gagner. « description » : une fois gagné ; « aGagner » : comment le gagner.
// « gagne » reçoit des chiffres déjà calculés (voir badgesGagnes).
const BADGES = [
    { id: "premiere", icone: "🌱", titre: "First practice", description: "You finished your first session.", aGagner: "Finish your first session.", gagne: (c) => c.seances >= 1 },
    { id: "cinq", icone: "🖐️", titre: "5 sessions", description: "Five sessions completed.", aGagner: "Complete 5 sessions.", gagne: (c) => c.seances >= 5 },
    { id: "dix", icone: "🔟", titre: "10 sessions", description: "Ten sessions: it's becoming a habit.", aGagner: "Complete 10 sessions.", gagne: (c) => c.seances >= 10 },
    { id: "cinquante", icone: "🏔️", titre: "50 sessions", description: "Fifty sessions. Wonderful dedication.", aGagner: "Complete 50 sessions.", gagne: (c) => c.seances >= 50 },
    { id: "serie3", icone: "🔥", titre: "3 days in a row", description: "You practised three days in a row.", aGagner: "Practise 3 days in a row.", gagne: (c) => c.meilleureSerie >= 3 },
    { id: "serie7", icone: "🌟", titre: "A full week", description: "Seven days in a row.", aGagner: "Practise 7 days in a row.", gagne: (c) => c.meilleureSerie >= 7 },
    { id: "heure", icone: "⏳", titre: "First hour", description: "One hour of practice in total.", aGagner: "Practise 60 minutes in total.", gagne: (c) => c.minutes >= 60 },
    { id: "postures20", icone: "🧭", titre: "Explorer", description: "You tried 20 different poses.", aGagner: "Try 20 different poses.", gagne: (c) => c.postures >= 20 },
    { id: "complete", icone: "🧘", titre: "Full session", description: "You finished a session of 10 minutes or more.", aGagner: "Finish a session of 10 minutes or more.", gagne: (c) => c.plusLongue >= 600 },
    { id: "matin", icone: "🌅", titre: "Early bird", description: "A session before 8 am.", aGagner: "Practise before 8 am.", gagne: (c) => c.matin },
];

// Les badges gagnés avec ces séances (dans l'ordre de la liste BADGES).
function badgesGagnes(seances) {
    const chiffres = {
        seances: seances.length,
        meilleureSerie: meilleureSerie(seances),
        minutes: seances.reduce((t, s) => t + (s.secondes || 0), 0) / 60,
        postures: new Set(seances.flatMap((s) => s.postures || [])).size,
        plusLongue: Math.max(0, ...seances.map((s) => s.secondes || 0)),
        matin: seances.some((s) => new Date(s.date).getHours() < 8),
    };
    return BADGES.filter((badge) => badge.gagne(chiffres));
}

// Les badges gagnés grâce à la DERNIÈRE séance (pour les fêter à la fin de la séance).
function nouveauxBadges(seancesAvant, seancesApres) {
    const avant = new Set(badgesGagnes(seancesAvant).map((b) => b.id));
    return badgesGagnes(seancesApres).filter((b) => !avant.has(b.id));
}

// --- Le ressenti après une séance (« How do you feel? ») ---
// Il est gardé seulement sur cet appareil (voir seance.js), jamais envoyé en ligne.
const HUMEURS = [
    { id: "calme", icone: "😌", texte: "Relaxed" },
    { id: "energie", icone: "💪", texte: "Energised" },
    { id: "fatigue", icone: "😮‍💨", texte: "Tired" },
];

// Combien de fois chaque ressenti, sur les 30 derniers jours.
function resumeHumeurs(humeurs, maintenant) {
    const limite = new Date(maintenant).getTime() - 30 * JOUR_EN_MS;
    const recents = humeurs.filter((h) => new Date(h.date).getTime() >= limite);
    return HUMEURS.map((h) => ({ ...h, nombre: recents.filter((r) => r.humeur === h.id).length }))
        .filter((h) => h.nombre > 0);
}

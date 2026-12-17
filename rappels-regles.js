// Les règles des rappels de pratique (notifications), en fonctions « pures » :
// elles ne font que calculer, sans page, sans réseau et sans vraie horloge
// (l'heure est passée en paramètre). Elles sont utilisées :
// - par l'appli (réglages, tests dans tests.html) ;
// - par l'Edge Function « envoyer-rappels », qui reçoit une copie exacte de
//   ce fichier (voir scripts/creer-fonction-rappels.js).
//
// Les grandes règles, pour des rappels utiles et jamais envahissants :
// - au plus UNE notification par jour ;
// - rien pendant les heures calmes (par défaut de 21 h à 8 h, heure locale) ;
// - rien si la personne a déjà pratiqué aujourd'hui ;
// - l'heure : celle choisie, ou celle apprise (l'heure habituelle de ses séances,
//   ou celle de la dernière séance au début) ;
// - le soir, un message de série si elle a pratiqué au moins 2 jours d'affilée ;
// - après 3 jours sans pratique, un « retour en douceur », puis de plus en plus
//   espacé (5 jours, puis 10), et plus rien après 3 rappels sans réponse.

const REGLAGES_RAPPELS = {
    HEURE_PAR_DEFAUT: "18:00",
    HEURE_SOIR_SERIE: "19:30",
    FENETRE_MINUTES: 15,          // l'envoi est vérifié toutes les 15 minutes
    JOURS_AVANT_RETOUR: 3,
    ESPACEMENT_RETOURS: [0, 5, 10], // jours à attendre avant le 1er, 2e et 3e retour
    MAXIMUM_SANS_REPONSE: 3,
    JOURS_POUR_APPRENDRE: 14,
    SEANCES_POUR_APPRENDRE: 3,
};

function preferencesParDefaut() {
    return {
        actif: true,
        heure: "auto",                 // « auto » : l'heure est apprise
        jours: [0, 1, 2, 3, 4, 5, 6],  // 0 = dimanche … 6 = samedi
        calmeDebut: "21:00",
        calmeFin: "08:00",
        types: { quotidien: true, serie: true, retour: true },
    };
}

function completerPreferences(preferences) {
    const defaut = preferencesParDefaut();
    const p = preferences || {};
    return { ...defaut, ...p, types: { ...defaut.types, ...(p.types || {}) } };
}

// --- L'heure locale de la personne ---

// « 07:30 » → 450 (minutes depuis minuit).
function enMinutes(texte) {
    const [h, m] = String(texte).split(":").map(Number);
    return h * 60 + (m || 0);
}

// 450 → « 07:30 ».
function enTexteHeure(minutes) {
    const m = ((Math.round(minutes) % 1440) + 1440) % 1440;
    return String(Math.floor(m / 60)).padStart(2, "0") + ":" + String(m % 60).padStart(2, "0");
}

// Le jour (« 2026-12-04 »), les minutes et le jour de la semaine, dans le fuseau donné.
function partiesLocales(date, fuseau) {
    let morceaux;
    try {
        morceaux = new Intl.DateTimeFormat("en-CA", {
            timeZone: fuseau || "UTC", year: "numeric", month: "2-digit", day: "2-digit",
            hour: "2-digit", minute: "2-digit", hourCycle: "h23", weekday: "short",
        }).formatToParts(new Date(date));
    } catch (erreur) {
        return partiesLocales(date, "UTC"); // fuseau inconnu : on prend l'heure universelle
    }
    const valeur = (type) => morceaux.find((m) => m.type === type).value;
    const jours = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };
    return {
        jour: valeur("year") + "-" + valeur("month") + "-" + valeur("day"),
        minutes: Number(valeur("hour")) * 60 + Number(valeur("minute")),
        jourSemaine: jours[valeur("weekday")],
    };
}

// Le nombre de jours entre deux jours « AAAA-MM-JJ ».
function joursEntre(jourA, jourB) {
    return Math.round((Date.parse(jourB + "T00:00:00Z") - Date.parse(jourA + "T00:00:00Z")) / 86400000);
}

// Les heures calmes peuvent passer minuit (21:00 → 08:00).
function estHeureCalme(minutes, calmeDebut, calmeFin) {
    const debut = enMinutes(calmeDebut), fin = enMinutes(calmeFin);
    if (debut === fin) return false;
    return debut < fin ? minutes >= debut && minutes < fin : minutes >= debut || minutes < fin;
}

// --- Ce qu'on apprend des séances ---

// L'heure habituelle des séances des 14 derniers jours (la médiane), arrondie
// au quart d'heure. null s'il y a moins de 3 séances.
function heureApprise(seances, fuseau, maintenant) {
    const aujourdhui = partiesLocales(maintenant, fuseau).jour;
    const minutes = seances
        .map((s) => partiesLocales(s.date, fuseau))
        .filter((l) => joursEntre(l.jour, aujourdhui) < REGLAGES_RAPPELS.JOURS_POUR_APPRENDRE)
        .map((l) => l.minutes)
        .sort((a, b) => a - b);
    if (minutes.length < REGLAGES_RAPPELS.SEANCES_POUR_APPRENDRE) return null;
    const milieu = Math.floor(minutes.length / 2);
    const mediane = minutes.length % 2 ? minutes[milieu] : (minutes[milieu - 1] + minutes[milieu]) / 2;
    return Math.round(mediane / 15) * 15;
}

// Combien de jours d'affilée, jusqu'à aujourd'hui ou hier.
function serieEnCours(seances, fuseau, maintenant) {
    const jours = new Set(seances.map((s) => partiesLocales(s.date, fuseau).jour));
    let curseur = new Date(maintenant);
    if (!jours.has(partiesLocales(curseur, fuseau).jour)) curseur = new Date(curseur.getTime() - 86400000);
    let serie = 0;
    while (jours.has(partiesLocales(curseur, fuseau).jour)) {
        serie++;
        curseur = new Date(curseur.getTime() - 86400000);
    }
    return serie;
}

// --- La décision : envoyer un rappel maintenant, ou pas ? ---
// etat : { maintenant, fuseau, preferences, seances: [{ date, flowId, titre }],
//          envois: [{ date, type }] }  (envois = les rappels déjà envoyés)
// Renvoie { envoyer: true, type, heureVisee } ou { envoyer: false, raison }.
function deciderRappel(etat) {
    const p = completerPreferences(etat.preferences);
    const fuseau = etat.fuseau || "UTC";
    const seances = etat.seances || [];
    const envois = etat.envois || [];
    const ici = partiesLocales(etat.maintenant, fuseau);
    const non = (raison) => ({ envoyer: false, raison });

    if (!p.actif) return non("desactive");
    if (!p.jours.includes(ici.jourSemaine)) return non("jour-exclu");
    if (envois.some((e) => partiesLocales(e.date, fuseau).jour === ici.jour)) return non("deja-envoye-aujourdhui");
    if (seances.some((s) => partiesLocales(s.date, fuseau).jour === ici.jour)) return non("deja-pratique");
    if (estHeureCalme(ici.minutes, p.calmeDebut, p.calmeFin)) return non("heures-calmes");

    // La dernière séance, et les rappels envoyés depuis (restés « sans réponse »).
    const derniere = seances.reduce((max, s) => (max === null || s.date > max ? s.date : max), null);
    const joursSansPratique = derniere === null ? null : joursEntre(partiesLocales(derniere, fuseau).jour, ici.jour);
    const sansReponse = envois.filter((e) => derniere === null || e.date > derniere)
        .sort((a, b) => (a.date < b.date ? -1 : 1));

    const appris = heureApprise(seances, fuseau, etat.maintenant);
    // En « auto » : l'heure apprise ; avec moins de 3 séances récentes, l'heure de la
    // dernière (« demain à la même heure ») ; sans séance, l'heure par défaut.
    // Une heure tombée dans les heures calmes (séances tard le soir) n'est pas utilisée.
    const parDefaut = enMinutes(REGLAGES_RAPPELS.HEURE_PAR_DEFAUT);
    let estimee = appris;
    if (estimee === null && derniere !== null && joursSansPratique < REGLAGES_RAPPELS.JOURS_POUR_APPRENDRE) {
        estimee = Math.round(partiesLocales(derniere, fuseau).minutes / 15) * 15;
    }
    const apprisUtilisable = estimee !== null && !estHeureCalme(estimee, p.calmeDebut, p.calmeFin);
    const cible = p.heure === "auto" ? (apprisUtilisable ? estimee : parDefaut) : enMinutes(p.heure);

    let type, heureVisee = cible;
    if (joursSansPratique !== null && joursSansPratique >= REGLAGES_RAPPELS.JOURS_AVANT_RETOUR) {
        // Le retour en douceur, de plus en plus espacé.
        if (!p.types.retour) return non("type-desactive");
        const retours = sansReponse.filter((e) => e.type === "retour");
        if (retours.length >= REGLAGES_RAPPELS.MAXIMUM_SANS_REPONSE) return non("trop-sans-reponse");
        if (retours.length > 0) {
            const dernierRetour = partiesLocales(retours[retours.length - 1].date, fuseau).jour;
            if (joursEntre(dernierRetour, ici.jour) < REGLAGES_RAPPELS.ESPACEMENT_RETOURS[retours.length]) return non("espacement");
        }
        type = "retour";
    } else if (serieEnCours(seances, fuseau, etat.maintenant) >= 2 && p.types.serie) {
        // Garder la série : un message le soir (pas avant l'heure habituelle).
        type = "serie";
        heureVisee = Math.max(cible, enMinutes(REGLAGES_RAPPELS.HEURE_SOIR_SERIE));
    } else {
        if (!p.types.quotidien) return non("type-desactive");
        if (sansReponse.length >= REGLAGES_RAPPELS.MAXIMUM_SANS_REPONSE) return non("trop-sans-reponse");
        type = "quotidien";
    }

    if (estHeureCalme(heureVisee, p.calmeDebut, p.calmeFin)) return non("heure-dans-le-calme");
    const ecart = ici.minutes - heureVisee;
    if (ecart < 0 || ecart >= REGLAGES_RAPPELS.FENETRE_MINUTES) return non("pas-l-heure");
    return { envoyer: true, type, heureVisee: enTexteHeure(heureVisee) };
}

// --- Le message ---

// Le flow conseillé : le dernier pratiqué, sinon la Salutation au soleil A.
function flowConseille(seances) {
    const triees = [...(seances || [])].sort((a, b) => (a.date < b.date ? 1 : -1));
    const derniere = triees.find((s) => s.flowId);
    return derniere ? { id: derniere.flowId, titre: derniere.titre || "your flow" } : { id: "sun-a", titre: "Sun Salutation A" };
}

// Des messages courts, variés et bienveillants (jamais culpabilisants).
const MESSAGES_RAPPELS = {
    quotidien: [
        "A few calm minutes are waiting for you: how about {flow}?",
        "Time to breathe and move. {flow} is ready when you are.",
        "Your mat misses you a little. A short {flow} today?",
    ],
    serie: [
        "{serie} days in a row, lovely! A short {flow} keeps the rhythm going.",
        "You're on a {serie}-day streak. Even five minutes of {flow} counts.",
        "{serie} days of practice. Wind down with {flow} tonight?",
    ],
    retour: [
        "No pressure: whenever you're ready, {flow} is a gentle way back.",
        "It's been a few days. A slow {flow} could feel nice today.",
        "Your practice is still here for you. Start small with {flow}.",
    ],
    test: ["This is a test reminder. Practice reminders are working on this device! 🎉"],
};

const TITRES_RAPPELS = { quotidien: "YogaVela", serie: "Keep your streak 🔥", retour: "YogaVela misses you", test: "YogaVela" };

// Le contenu de la notification : titre, texte, page à ouvrir, et « tag »
// (un nouveau rappel remplace l'ancien au lieu de s'empiler).
function contenuRappel(type, seances, maintenant, fuseau) {
    const flow = flowConseille(seances);
    const variantes = MESSAGES_RAPPELS[type] || MESSAGES_RAPPELS.quotidien;
    // On change de phrase chaque jour, sans hasard (plus simple à tester).
    const numeroDuJour = Math.floor(Date.parse(partiesLocales(maintenant, fuseau).jour + "T00:00:00Z") / 86400000);
    const texte = variantes[numeroDuJour % variantes.length]
        .replace("{flow}", flow.titre)
        .replace("{serie}", String(serieEnCours(seances || [], fuseau, maintenant)));
    return {
        title: TITRES_RAPPELS[type] || "YogaVela",
        body: texte,
        url: "seance.html?flow=" + encodeURIComponent(flow.id),
        tag: "yogia-rappel",
    };
}

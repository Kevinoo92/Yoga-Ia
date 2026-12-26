// La correction personnalisée (version 33, demande de Kevin).
//
// Chaque vérification à la caméra (pages Align et Practice) laisse une petite trace
// pour la posture : une note de 0 à 100 et, pour chaque règle d'alignement, l'angle
// typique et le temps passé dans la bonne zone. SEULEMENT des chiffres, jamais d'image.
// Tout reste sur l'appareil par défaut ; la personne peut choisir de le synchroniser
// avec son compte (table « alignement_historique », migration 011).
//
// Avec cet historique :
// - on trouve les tendances de chaque posture (le défaut habituel, la progression) ;
// - la correction en direct s'adapte au niveau et met le défaut habituel en premier ;
// - le bilan « ✨ AI feedback » reçoit ces tendances (des nombres) ;
// - la page Progress montre la section « My alignment ».
//
// La première partie (jusqu'à « Le stockage ») est faite de fonctions pures, testées.

const LIMITES_HISTORIQUE_ALIGNEMENT = {
    ECHANTILLONS_MIN: 6,     // au moins 6 mesures (environ 3 secondes bien visible)
    DUREE_MAX: 120,          // une tenue de plus de 2 minutes fait plusieurs traces
    PAR_POSTURE: 20,         // on garde les 20 dernières vérifications de chaque posture
    TOTAL: 600,
    RECENTES: 5,             // les tendances regardent les 5 dernières vérifications
};

// --- Une vérification résumée en chiffres ---

function medianeNombres(nombres) {
    if (nombres.length === 0) return null;
    const tries = [...nombres].sort((a, b) => a - b);
    const milieu = Math.floor(tries.length / 2);
    return tries.length % 2 === 1 ? tries[milieu] : Math.round((tries[milieu - 1] + tries[milieu]) / 2);
}

function identifiantAlignement() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") return crypto.randomUUID();
    // Très vieux navigateur : un identifiant au même format (UUID v4).
    return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
        const r = Math.floor(Math.random() * 16);
        return (c === "x" ? r : (r & 0x3) | 0x8).toString(16);
    });
}

// « echantillons » : [{ regles: [{ mesure, angle }], note }] (une mesure toutes les 0,5 s).
// Les angles sont comparés aux zones d'origine de la posture (sans la marge du niveau) :
// l'historique reste comparable même si le niveau change.
// Renvoie { id, posture, date, note, echantillons, regles: [{ mesure, mediane, partOk, sens }] }
// (sens : "bas" sous la zone, "haut" au-dessus, null dans la zone), ou null s'il y a trop peu de mesures.
function resumerVerification(posture, echantillons, date, id = identifiantAlignement()) {
    if (!posture || !Array.isArray(posture.alignement) || echantillons.length < LIMITES_HISTORIQUE_ALIGNEMENT.ECHANTILLONS_MIN) return null;
    const regles = posture.alignement.map((regle) => {
        const angles = echantillons.flatMap((e) => (e.regles || [])
            .filter((r) => r.mesure === regle.mesure && typeof r.angle === "number").map((r) => r.angle));
        if (angles.length === 0) return { mesure: regle.mesure, mediane: null, partOk: 0, sens: null };
        const mediane = medianeNombres(angles);
        const dedans = angles.filter((a) => a >= regle.min && a <= regle.max).length;
        return {
            mesure: regle.mesure,
            mediane,
            partOk: Math.round((100 * dedans) / angles.length),
            sens: mediane < regle.min ? "bas" : mediane > regle.max ? "haut" : null,
        };
    });
    if (regles.every((r) => r.mediane === null)) return null;
    const notes = echantillons.map((e) => e.note).filter((n) => typeof n === "number");
    return {
        id,
        posture: posture.id,
        date: new Date(date).toISOString(),
        note: medianeNombres(notes),
        echantillons: echantillons.length,
        regles,
    };
}

// Vérifie une trace (lue dans le navigateur ou dans le compte) : seulement des chiffres connus.
function validerEntreeAlignement(entree) {
    if (!entree || typeof entree !== "object") return null;
    const posture = typeof trouverPosture === "function" ? trouverPosture(entree.posture) : null;
    if (!posture || !Array.isArray(posture.alignement)) return null;
    if (typeof entree.id !== "string" || entree.id.length > 64 || Number.isNaN(Date.parse(entree.date))) return null;
    const note = entree.note === null || (Number.isInteger(entree.note) && entree.note >= 0 && entree.note <= 100) ? entree.note : undefined;
    if (note === undefined) return null;
    const mesures = posture.alignement.map((r) => r.mesure);
    const regles = (Array.isArray(entree.regles) ? entree.regles : []).filter((r) => r && mesures.includes(r.mesure)).map((r) => ({
        mesure: r.mesure,
        mediane: Number.isInteger(r.mediane) && r.mediane >= 0 && r.mediane <= 180 ? r.mediane : null,
        partOk: Number.isInteger(r.partOk) && r.partOk >= 0 && r.partOk <= 100 ? r.partOk : 0,
        sens: r.sens === "bas" || r.sens === "haut" ? r.sens : null,
    }));
    if (regles.length === 0) return null;
    return {
        id: entree.id,
        posture: posture.id,
        date: new Date(entree.date).toISOString(),
        note,
        echantillons: Number.isInteger(entree.echantillons) ? Math.min(entree.echantillons, 1000) : 0,
        regles,
        envoye: Boolean(entree.envoye),
    };
}

// Ajoute des traces (sans doublon, par id) et garde les plus récentes : 20 par posture.
function ajouterAuHistorique(entrees, nouvelles) {
    const parId = new Map();
    for (const entree of [...entrees, ...nouvelles]) {
        const propre = validerEntreeAlignement(entree);
        if (!propre) continue;
        const deja = parId.get(propre.id);
        parId.set(propre.id, deja ? { ...propre, envoye: deja.envoye || propre.envoye } : propre);
    }
    const triees = [...parId.values()].sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
    const parPosture = {};
    const gardees = [];
    for (let i = triees.length - 1; i >= 0; i--) {
        const entree = triees[i];
        parPosture[entree.posture] = (parPosture[entree.posture] || 0) + 1;
        if (parPosture[entree.posture] <= LIMITES_HISTORIQUE_ALIGNEMENT.PAR_POSTURE) gardees.unshift(entree);
    }
    return gardees.slice(-LIMITES_HISTORIQUE_ALIGNEMENT.TOTAL);
}

// --- Les tendances d'une posture ---

function moyenneNombres(nombres) {
    return nombres.length === 0 ? null : nombres.reduce((a, b) => a + b, 0) / nombres.length;
}

// Le message du défaut : celui de la règle (donnees.js), dans le bon sens.
function messageDefaut(posture, mesure, sens) {
    const regle = posture.alignement.find((r) => r.mesure === mesure);
    if (!regle) return "";
    return sens === "bas" ? (regle.siTropPetit || regle.siTropGrand) : regle.siTropGrand;
}

// Renvoie { posture, seances, notes (les 5 dernières), derniereNote, meilleureNote,
// progression (moyenne des 3 dernières notes moins celle des 3 d'avant, ou null),
// defaut ({ mesure, sens, fois, sur, message } ou null), dernierJour }.
// Un défaut est « habituel » s'il revient dans au moins 60 % des 5 dernières
// vérifications (et au moins 2 fois, sur 3 vérifications ou plus).
function tendancesPosture(entrees, posture) {
    const siennes = entrees.filter((e) => e.posture === posture.id).sort((a, b) => (a.date < b.date ? -1 : 1));
    const recentes = siennes.slice(-LIMITES_HISTORIQUE_ALIGNEMENT.RECENTES);
    const notesToutes = siennes.map((e) => e.note).filter((n) => typeof n === "number");
    const notes = recentes.map((e) => e.note).filter((n) => typeof n === "number");
    let progression = null;
    if (notesToutes.length >= 4) {
        const dernieres = notesToutes.slice(-3);
        const avant = notesToutes.slice(-6, -3);
        progression = Math.round(moyenneNombres(dernieres) - moyenneNombres(avant));
    }
    let defaut = null;
    if (recentes.length >= 3) {
        for (const regle of posture.alignement) {
            const hors = recentes.map((e) => e.regles.find((r) => r.mesure === regle.mesure))
                .filter((r) => r && r.sens && r.partOk < 50);
            if (hors.length < 2 || hors.length / recentes.length < 0.6) continue;
            const bas = hors.filter((r) => r.sens === "bas").length;
            const sens = bas * 2 >= hors.length ? "bas" : "haut";
            if (!defaut || hors.length > defaut.fois) {
                defaut = { mesure: regle.mesure, sens, fois: hors.length, sur: recentes.length, message: messageDefaut(posture, regle.mesure, sens) };
            }
        }
    }
    return {
        posture: posture.id,
        seances: siennes.length,
        notes,
        derniereNote: notes.length ? notes[notes.length - 1] : null,
        meilleureNote: notesToutes.length ? Math.max(...notesToutes) : null,
        progression,
        defaut,
        dernierJour: siennes.length ? siennes[siennes.length - 1].date : null,
    };
}

// Les tendances de toutes les postures vérifiées, la plus récente d'abord.
function toutesLesTendances(entrees) {
    const ids = [...new Set(entrees.map((e) => e.posture))];
    return ids.map((id) => trouverPosture(id)).filter((p) => p && p.alignement)
        .map((posture) => tendancesPosture(entrees, posture))
        .sort((a, b) => (a.dernierJour < b.dernierJour ? 1 : -1));
}

// --- Le score d'alignement global (version 41, idée du comparatif) ---
// « 62 il y a un mois, 78 aujourd'hui » : la moyenne des notes de chaque posture vérifiée
// pendant 14 jours, puis la moyenne de ces postures (une posture très pratiquée ne pèse pas plus).

const SCORE_ALIGNEMENT = {
    FENETRE: 14,     // jours pris en compte pour un score
    ECART: 30,       // « il y a un mois »
    SEMAINES: 12,    // les petites barres, une par semaine
    PREMIERES: 7,    // sans score d'il y a un mois : les 7 premiers jours de l'historique
    RECUL_MIN: 21,   // … si elles sont avant les 14 derniers jours (sinon elles compteraient deux fois)
};
const JOUR_MS = 24 * 60 * 60 * 1000;

// Le score des « jours » jours qui finissent à « fin » (compris) : { score, postures, verifications } ou null.
function scoreAlignementAu(entrees, fin, jours = SCORE_ALIGNEMENT.FENETRE) {
    const finMs = new Date(fin).getTime();
    const debutMs = finMs - jours * JOUR_MS;
    const parPosture = {};
    let verifications = 0;
    for (const entree of entrees) {
        const moment = Date.parse(entree.date);
        if (!(moment > debutMs && moment <= finMs) || typeof entree.note !== "number") continue;
        (parPosture[entree.posture] = parPosture[entree.posture] || []).push(entree.note);
        verifications++;
    }
    const moyennes = Object.values(parPosture).map(moyenneNombres);
    if (moyennes.length === 0) return null;
    return { score: Math.round(moyenneNombres(moyennes)), postures: moyennes.length, verifications };
}

// Renvoie { actuel, avant, depuis ("month" ou "start"), ecart, semaines: [score ou null, …] } ou null.
// « avant » : le score d'il y a 30 jours ; sinon celui des 7 premiers jours, s'ils sont avant les 14 derniers jours.
function progressionAlignement(entrees, maintenant) {
    const finMs = new Date(maintenant).getTime();
    const actuel = scoreAlignementAu(entrees, finMs);
    if (!actuel) return null;
    let avant = scoreAlignementAu(entrees, finMs - SCORE_ALIGNEMENT.ECART * JOUR_MS);
    let depuis = "month";
    if (!avant) {
        const dates = entrees.map((e) => Date.parse(e.date)).filter((t) => !Number.isNaN(t) && t <= finMs);
        const premiere = Math.min(...dates);
        if (finMs - premiere >= SCORE_ALIGNEMENT.RECUL_MIN * JOUR_MS) {
            // Les 7 premiers jours, premier jour compris (la fenêtre commence juste avant lui).
            avant = scoreAlignementAu(entrees, premiere - 1 + SCORE_ALIGNEMENT.PREMIERES * JOUR_MS, SCORE_ALIGNEMENT.PREMIERES);
            depuis = "start";
        }
    }
    const semaines = [];
    for (let k = SCORE_ALIGNEMENT.SEMAINES - 1; k >= 0; k--) {
        const semaine = scoreAlignementAu(entrees, finMs - k * 7 * JOUR_MS, 7);
        semaines.push(semaine ? semaine.score : null);
    }
    return {
        actuel: actuel.score,
        postures: actuel.postures,
        avant: avant ? avant.score : null,
        depuis: avant ? depuis : null,
        ecart: avant ? actuel.score - avant.score : null,
        semaines,
    };
}

// La phrase de la carte et de l'image partagée.
function texteProgressionAlignement(progression) {
    if (!progression) return "";
    if (progression.avant === null) return "Your alignment score today: " + progression.actuel + ".";
    const quand = progression.depuis === "month" ? "a month ago" : "at your first checks";
    const signe = progression.ecart > 0 ? " (+" + progression.ecart + ")" : progression.ecart < 0 ? " (" + progression.ecart + ")" : " (steady)";
    return progression.avant + " " + quand + ", " + progression.actuel + " today" + signe + ".";
}

// Ce qui part vers l'IA : des nombres et des mots connus, rien d'autre.
function tendancesPourIA(tendances, niveau) {
    if (!tendances && !niveau) return null;
    return {
        niveau: niveau || null,
        seances: tendances ? tendances.seances : 0,
        notes: tendances ? tendances.notes : [],
        defaut: tendances && tendances.defaut
            ? { mesure: tendances.defaut.mesure, sens: tendances.defaut.sens === "bas" ? "below" : "above", fois: tendances.defaut.fois, sur: tendances.defaut.sur }
            : null,
    };
}

// --- La correction en direct, adaptée au niveau et au défaut habituel ---
// Débutant : un peu plus de marge autour des zones (on corrige ce qui compte vraiment)
// et moins de phrases ; avancé : les zones exactes et des corrections plus fréquentes.
// Sans profil de pratique : la correction d'avant (aucune marge).
const CORRECTION_PAR_NIVEAU = {
    Beginner: { marge: 6, intervalle: 8 },
    Intermediate: { marge: 3, intervalle: 6 },
    Advanced: { marge: 0, intervalle: 5 },
};

function reglagesSelonNiveau(niveau) {
    return CORRECTION_PAR_NIVEAU[niveau] || { marge: 0, intervalle: 6 };
}

// --- Le stockage (sur l'appareil, par personne) ---

const CLE_HISTORIQUE_ALIGNEMENT = "iaYoga.alignement";
const CLE_SYNC_ALIGNEMENT = "iaYoga.alignementSync";
let versionHistoriqueAlignement = 0; // change à chaque nouvelle trace (pour les caches)

function lireHistoriqueAlignement() {
    const brut = lireStockage(cleUtilisateur(CLE_HISTORIQUE_ALIGNEMENT), []);
    return ajouterAuHistorique(Array.isArray(brut) ? brut : [], []);
}

function ecrireHistoriqueAlignement(entrees) {
    ecrireStockage(cleUtilisateur(CLE_HISTORIQUE_ALIGNEMENT), entrees);
    versionHistoriqueAlignement++;
    window.dispatchEvent(new CustomEvent("yogavela:alignement"));
}

// Le niveau de pratique (profil de pratique, accueil-regles.js), ou null sans profil.
function niveauDePratique() {
    const brut = lireStockage(cleUtilisateur("iaYoga.quiz"), null);
    if (!brut || brut.passe || typeof validerReponsesQuiz !== "function") return null;
    return validerReponsesQuiz(brut).niveau;
}

// Ce que la correction en direct utilise pour une posture : { niveau, marge, intervalle, defaut }.
function reglagesCorrection(posture) {
    const niveau = niveauDePratique();
    const { marge, intervalle } = reglagesSelonNiveau(niveau);
    const tendances = posture && posture.alignement ? tendancesPosture(lireHistoriqueAlignement(), posture) : null;
    return { niveau, marge, intervalle, defaut: tendances ? tendances.defaut : null, tendances };
}

// Version 42 : le point habituel rappelé dans Practice (idée de la V33, demande de Kevin).
// Pour une étape tenue (3 respirations ou plus) d'une posture qui a un défaut habituel :
// { texte } pour l'écran et { voix } pour un rappel dit UNE fois au début de la tenue,
// ou null s'il n'y a rien à rappeler. Fonction pure (testée) : les réglages sont donnés.
function rappelPointHabituel(posture, etape, reglages) {
    if (!posture || !posture.alignement || posture.dynamique) return null;
    if (!etape || (etape.respirations || 1) < 3) return null;
    const defaut = reglages && reglages.defaut;
    if (!defaut || typeof defaut.message !== "string" || !defaut.message) return null;
    const message = defaut.message.charAt(0).toLowerCase() + defaut.message.slice(1);
    return {
        texte: "🎯 Your usual point in " + posture.nom + ": " + message +
            " (" + defaut.fois + " of your last " + defaut.sur + " checks).",
        // La même phrase que le coach (« Remember: … ») : elle a déjà sa voix enregistrée.
        voix: "Remember: " + message,
    };
}

// Ajoute une trace, puis l'envoie au compte si la synchronisation est allumée.
function enregistrerVerification(entree) {
    if (!entree) return;
    ecrireHistoriqueAlignement(ajouterAuHistorique(lireHistoriqueAlignement(), [entree]));
    if (syncAlignementActive()) synchroniserAlignement().catch(() => {});
}

// L'enregistreur : il reçoit les mesures de la caméra (toutes les 0,5 s) et fait une
// trace par posture tenue. creerEnregistreurAlignement(enregistrer) renvoie
// { recevoir(posture, resultats, bilan, temps), terminer() }.
// Les temps reçus (secondes) servent aux durées ; ce ne sont pas des dates : la date vient de
// l'horloge (avant la version 35, les vérifications étaient datées de 1970).
function creerEnregistreurAlignement(enregistrer = enregistrerVerification) {
    let posture = null;
    let echantillons = [];
    let debut = 0;
    function terminer() {
        if (posture && echantillons.length >= LIMITES_HISTORIQUE_ALIGNEMENT.ECHANTILLONS_MIN) {
            enregistrer(resumerVerification(posture, echantillons, Date.now()));
        }
        posture = null;
        echantillons = [];
    }
    return {
        recevoir(nouvelle, resultats, bilan, temps) {
            if (!nouvelle || !nouvelle.alignement) {
                terminer();
                return;
            }
            if (!posture || posture.id !== nouvelle.id || temps - debut > LIMITES_HISTORIQUE_ALIGNEMENT.DUREE_MAX) {
                terminer();
                posture = nouvelle;
                debut = temps;
            }
            // On ne garde que les mesures où la personne est bien placée.
            if (!resultats || (bilan && bilan.placement) || !resultats.some((r) => typeof r.angle === "number")) return;
            echantillons.push({
                regles: resultats.map((r) => ({ mesure: r.regle.mesure, angle: r.angle })),
                note: bilan ? bilan.note : null,
            });
        },
        terminer,
    };
}

// --- La synchronisation avec le compte (facultative, éteinte par défaut) ---

const TABLE_ALIGNEMENT = "alignement_historique";

function syncAlignementActive() {
    return profilActuel() !== null && lireStockage(cleUtilisateur(CLE_SYNC_ALIGNEMENT), false) === true;
}

function entreeVersLigne(entree) {
    return {
        id: entree.id, posture: entree.posture, cree_le: entree.date, note: entree.note,
        echantillons: entree.echantillons, regles: entree.regles,
    };
}

function ligneVersEntree(ligne) {
    return validerEntreeAlignement({
        id: ligne.id, posture: ligne.posture, date: ligne.cree_le, note: ligne.note,
        echantillons: ligne.echantillons, regles: ligne.regles, envoye: true,
    });
}

// Un message clair si la table n'existe pas encore (migration 011 pas exécutée).
function erreurSyncAlignement(error) {
    const texte = String((error && (error.message || error.code)) || "");
    if (/does not exist|PGRST205|42P01|schema cache/i.test(texte)) {
        return "Syncing isn't set up on the server yet. Your history stays safe on this device.";
    }
    if (/fetch|network/i.test(texte)) return "You're offline: we'll sync when you're back online.";
    return "We couldn't sync your alignment history. It stays safe on this device.";
}

// Envoie les traces pas encore envoyées, puis récupère celles des autres appareils.
async function synchroniserAlignement() {
    if (!syncAlignementActive()) return { ok: true, inactive: true };
    const profil = await utilisateurConnecte();
    if (!profil || !clientSupabase) return { ok: false, erreur: "Log in to sync your alignment history." };
    if (typeof navigator !== "undefined" && navigator.onLine === false) return { ok: false, erreur: "You're offline: we'll sync when you're back online." };
    const locales = lireHistoriqueAlignement();
    const aEnvoyer = locales.filter((e) => !e.envoye);
    if (aEnvoyer.length > 0) {
        const { error } = await clientSupabase.from(TABLE_ALIGNEMENT).upsert(aEnvoyer.map(entreeVersLigne), { ignoreDuplicates: true });
        if (error) return { ok: false, erreur: erreurSyncAlignement(error) };
    }
    const { data, error } = await clientSupabase.from(TABLE_ALIGNEMENT).select("*").order("cree_le", { ascending: true });
    if (error) return { ok: false, erreur: erreurSyncAlignement(error) };
    const enLigne = (data || []).map(ligneVersEntree).filter(Boolean);
    const toutes = ajouterAuHistorique(locales.map((e) => ({ ...e, envoye: true })), enLigne);
    ecrireHistoriqueAlignement(toutes);
    return { ok: true, envoyees: aEnvoyer.length, recues: enLigne.length };
}

// Allume ou éteint la synchronisation. En l'éteignant, la copie du compte est effacée
// (la page demande d'abord confirmation) ; l'historique de l'appareil reste.
async function changerSyncAlignement(active) {
    const profil = await utilisateurConnecte();
    if (!profil) return { ok: false, erreur: "Log in to sync your alignment history." };
    if (active) {
        ecrireStockage(cleUtilisateur(CLE_SYNC_ALIGNEMENT), true);
        // Tout est à (r)envoyer : le compte n'a peut-être rien.
        ecrireHistoriqueAlignement(lireHistoriqueAlignement().map((e) => ({ ...e, envoye: false })));
        const resultat = await synchroniserAlignement();
        if (!resultat.ok) ecrireStockage(cleUtilisateur(CLE_SYNC_ALIGNEMENT), false);
        return resultat;
    }
    ecrireStockage(cleUtilisateur(CLE_SYNC_ALIGNEMENT), false);
    return effacerCopieEnLigne(profil);
}

async function effacerCopieEnLigne(profil) {
    if (!clientSupabase) return { ok: true };
    const { error } = await clientSupabase.from(TABLE_ALIGNEMENT).delete().eq("user_id", profil.id);
    if (error && !/does not exist|PGRST205|42P01|schema cache/i.test(String(error.message || error.code))) {
        return { ok: false, erreur: erreurSyncAlignement(error) };
    }
    return { ok: true };
}

// « Delete my alignment history » : l'appareil, et la copie du compte s'il y en a une.
async function effacerHistoriqueAlignement() {
    ecrireHistoriqueAlignement([]);
    const profil = await utilisateurConnecte();
    if (!profil) return { ok: true };
    return effacerCopieEnLigne(profil);
}

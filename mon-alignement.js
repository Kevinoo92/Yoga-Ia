// La section « My alignment » de la page Progress (version 33, demande de Kevin).
// Pour chaque posture vérifiée à la caméra : le nombre de vérifications, les dernières
// notes, la progression et le point habituel à travailler (historique-alignement.js).
// En bas : la synchronisation avec le compte (facultative) et « Delete my alignment history ».

function texteProgression(progression) {
    if (progression === null) return null;
    if (progression >= 3) return { texte: "↗ +" + progression, classe: "monte", aide: "better than before" };
    if (progression <= -3) return { texte: "↘ " + progression, classe: "descend", aide: "a little lower than before" };
    return { texte: "→ steady", classe: "stable", aide: "about the same as before" };
}

function creerLigneAlignement(tendances) {
    const posture = trouverPosture(tendances.posture);
    const ligne = document.createElement("li");
    ligne.className = "ligne-alignement";

    const dessin = document.createElement("div");
    dessin.className = "dessin-alignement";
    dessin.append(dessinerPosture(posture));

    const infos = document.createElement("div");
    infos.className = "infos-alignement";
    const nom = document.createElement("strong");
    nom.textContent = posture.nom;
    const chiffres = document.createElement("p");
    chiffres.className = "compteur";
    const morceaux = [tendances.seances + (tendances.seances === 1 ? " check" : " checks")];
    if (tendances.derniereNote !== null) morceaux.push("last " + tendances.derniereNote + "%");
    if (tendances.meilleureNote !== null) morceaux.push("best " + tendances.meilleureNote + "%");
    chiffres.textContent = morceaux.join(" · ");
    infos.append(nom, chiffres);

    const progression = texteProgression(tendances.progression);
    if (progression) {
        const pastille = document.createElement("span");
        pastille.className = "badge progression-alignement " + progression.classe;
        pastille.textContent = progression.texte;
        pastille.title = "Your last 3 scores are " + progression.aide + ".";
        nom.after(" ", pastille);
    }

    const point = document.createElement("p");
    point.className = "point-alignement";
    if (tendances.defaut) {
        point.textContent = "Your usual point: " + tendances.defaut.message.charAt(0).toLowerCase() + tendances.defaut.message.slice(1) +
            " (" + tendances.defaut.fois + " of your last " + tendances.defaut.sur + ")";
    } else if (tendances.seances >= 3) {
        point.textContent = "No usual issue: keep it up!";
    } else {
        point.textContent = "A few more checks and we'll spot your tendencies.";
    }
    infos.append(point);

    // Les dernières notes, en petites barres (la plus ancienne à gauche).
    if (tendances.notes.length > 0) {
        const barres = document.createElement("div");
        barres.className = "barres-alignement";
        barres.setAttribute("role", "img");
        barres.setAttribute("aria-label", "Last scores: " + tendances.notes.map((n) => n + "%").join(", "));
        for (const note of tendances.notes) {
            const barre = document.createElement("span");
            barre.style.height = Math.max(6, note) + "%";
            barres.append(barre);
        }
        infos.append(barres);
    }

    const lien = document.createElement("a");
    lien.className = "bouton-secondaire";
    lien.href = "camera.html?posture=" + encodeURIComponent(posture.id);
    lien.textContent = "Check again";

    ligne.append(dessin, infos, lien);
    return ligne;
}

async function afficherMonAlignement(zone) {
    const titre = document.createElement("h2");
    titre.textContent = "🎯 My alignment";
    const intro = document.createElement("p");
    intro.className = "compteur";
    intro.textContent = "Your camera checks, pose by pose: scores, progress and your usual point to work on. " +
        "Only numbers are kept, never images, and the live tips adapt to them.";
    const liste = document.createElement("ul");
    liste.className = "liste-alignement";
    const message = document.createElement("p");
    message.className = "compteur message-alignement";
    message.setAttribute("role", "status");

    function remplir() {
        const tendances = toutesLesTendances(lireHistoriqueAlignement());
        if (tendances.length === 0) {
            const vide = document.createElement("li");
            vide.className = "compteur vide";
            vide.append("No camera checks yet. Turn on the camera in ");
            const lien = document.createElement("a");
            lien.href = "camera.html";
            lien.textContent = "Align";
            vide.append(lien, " or during a Practice session: your scores will show up here.");
            liste.replaceChildren(vide);
            return;
        }
        liste.replaceChildren(...tendances.map(creerLigneAlignement));
    }

    // Les réglages : la synchronisation (compte seulement) et l'effacement.
    const reglages = document.createElement("div");
    reglages.className = "reglages-alignement";
    const etiquette = document.createElement("label");
    etiquette.className = "interrupteur-alignement";
    const caseSync = document.createElement("input");
    caseSync.type = "checkbox";
    caseSync.id = "sync-alignement";
    const connecte = profilActuel() !== null;
    caseSync.checked = syncAlignementActive();
    caseSync.disabled = !connecte;
    etiquette.append(caseSync, " Save it in my account too (to find it on my other devices)");
    const aide = document.createElement("p");
    aide.className = "compteur";
    aide.textContent = connecte
        ? "Off by default: your history stays on this device only."
        : "Your history stays on this device. Log in to save it in your account too.";

    caseSync.addEventListener("change", async () => {
        caseSync.disabled = true;
        if (!caseSync.checked) {
            const oui = await demanderConfirmation({
                titre: "Stop saving it in your account?",
                texte: "The copy in your account will be deleted. Your history stays on this device.",
                oui: "Stop and delete the copy",
            });
            if (!oui) {
                caseSync.checked = true;
                caseSync.disabled = false;
                return;
            }
        }
        message.textContent = caseSync.checked ? "Saving your history in your account…" : "Deleting the copy in your account…";
        const resultat = await changerSyncAlignement(caseSync.checked);
        caseSync.checked = syncAlignementActive();
        caseSync.disabled = false;
        message.textContent = resultat.ok
            ? (caseSync.checked ? "Done: your alignment history is saved in your account." : "Done: the copy in your account was deleted.")
            : resultat.erreur;
        remplir();
    });

    const effacer = document.createElement("button");
    effacer.type = "button";
    effacer.className = "bouton-secondaire bouton-effacer-alignement";
    effacer.textContent = "Delete my alignment history";
    effacer.addEventListener("click", async () => {
        const oui = await demanderConfirmation({
            titre: "Delete your alignment history?",
            texte: "All your scores and usual points will be deleted, on this device and in your account. This can't be undone.",
            oui: "Delete",
        });
        if (!oui) return;
        const resultat = await effacerHistoriqueAlignement();
        message.textContent = resultat.ok ? "Your alignment history was deleted." : resultat.erreur;
        remplir();
    });

    reglages.append(etiquette, aide, effacer);
    zone.replaceChildren(titre, intro, liste, reglages, message);
    remplir();

    // Avec la synchronisation : on récupère ce qui vient des autres appareils.
    if (syncAlignementActive()) {
        const resultat = await synchroniserAlignement();
        if (resultat.ok) remplir();
        else message.textContent = resultat.erreur;
    }
}

const zoneMonAlignement = document.getElementById("my-alignment");
if (zoneMonAlignement) afficherMonAlignement(zoneMonAlignement);

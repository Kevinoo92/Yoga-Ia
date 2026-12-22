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

// --- Version 41 : le score d'alignement global et l'image à partager ---

// Les couleurs de l'image partagée : des variables du :root (toujours claires, même en mode sombre).
function couleurImagePartage(nom) {
    return getComputedStyle(document.documentElement).getPropertyValue("--image-partage-" + nom).trim();
}

// Une image carrée de 1080 × 1080 : « My alignment score », les deux scores, les semaines.
function dessinerImageProgression(progression) {
    const toile = document.createElement("canvas");
    toile.width = 1080;
    toile.height = 1080;
    const ctx = toile.getContext("2d");
    const police = getComputedStyle(document.body).fontFamily || "sans-serif";
    ctx.fillStyle = couleurImagePartage("fond");
    ctx.fillRect(0, 0, 1080, 1080);
    // Une vague douce en bas, comme sur la page.
    ctx.fillStyle = couleurImagePartage("vague");
    ctx.beginPath();
    ctx.moveTo(0, 900);
    ctx.bezierCurveTo(300, 820, 700, 980, 1080, 880);
    ctx.lineTo(1080, 1080);
    ctx.lineTo(0, 1080);
    ctx.fill();

    ctx.textAlign = "center";
    ctx.fillStyle = couleurImagePartage("accent");
    ctx.font = "700 64px " + police;
    ctx.fillText("YogaVela", 540, 140);
    ctx.fillStyle = couleurImagePartage("texte");
    ctx.font = "500 48px " + police;
    ctx.fillText("My alignment score", 540, 230);

    if (progression.avant !== null) {
        ctx.fillStyle = couleurImagePartage("doux");
        ctx.font = "600 150px " + police;
        ctx.fillText(String(progression.avant), 300, 460);
        ctx.fillStyle = couleurImagePartage("accent");
        ctx.font = "700 220px " + police;
        ctx.fillText(String(progression.actuel), 760, 480);
        ctx.fillStyle = couleurImagePartage("texte");
        ctx.font = "500 64px " + police;
        ctx.fillText("→", 530, 440);
        ctx.font = "500 40px " + police;
        ctx.fillStyle = couleurImagePartage("doux");
        ctx.fillText(progression.depuis === "month" ? "a month ago" : "first checks", 300, 540);
        ctx.fillText("today", 760, 540);
    } else {
        ctx.fillStyle = couleurImagePartage("accent");
        ctx.font = "700 240px " + police;
        ctx.fillText(String(progression.actuel), 540, 500);
    }

    // Les semaines, en petites barres.
    const notes = progression.semaines;
    const largeur = 44;
    const ecart = 16;
    const total = notes.length * largeur + (notes.length - 1) * ecart;
    let x = 540 - total / 2;
    for (const note of notes) {
        const hauteur = note === null ? 8 : Math.max(12, (note / 100) * 200);
        ctx.fillStyle = note === null ? couleurImagePartage("vague") : couleurImagePartage("accent");
        ctx.fillRect(x, 820 - hauteur, largeur, hauteur);
        x += largeur + ecart;
    }
    ctx.fillStyle = couleurImagePartage("doux");
    ctx.font = "500 32px " + police;
    ctx.fillText("Last 12 weeks · checked with my phone camera", 540, 870);

    const compte = typeof liensReseaux === "function" ? liensReseaux(RESEAUX_YOGAVELA).find((l) => l.id === "instagram") : null;
    if (compte) {
        ctx.fillStyle = couleurImagePartage("texte");
        ctx.font = "600 40px " + police;
        ctx.fillText(compte.compte, 540, 1010);
    }
    return toile;
}

// Partage l'image : la feuille de partage du téléphone, sinon un téléchargement.
async function partagerProgression(progression) {
    const toile = dessinerImageProgression(progression);
    const nom = "yogavela-alignment.png";
    if (typeof dansAppli === "function" && dansAppli() && window.pontAppli && window.pontAppli.partagerImage) {
        return window.pontAppli.partagerImage(nom, toile.toDataURL("image/png").split(",")[1]);
    }
    const blob = await new Promise((resoudre) => toile.toBlob(resoudre, "image/png"));
    const fichier = new File([blob], nom, { type: "image/png" });
    if (navigator.canShare && navigator.canShare({ files: [fichier] })) {
        try {
            await navigator.share({ files: [fichier], title: "My YogaVela alignment score" });
        } catch (erreur) {
            if (!erreur || erreur.name !== "AbortError") throw erreur;
        }
        return;
    }
    const lien = document.createElement("a");
    lien.href = URL.createObjectURL(blob);
    lien.download = nom;
    document.body.append(lien);
    lien.click();
    lien.remove();
    setTimeout(() => URL.revokeObjectURL(lien.href), 10000);
}

function creerCarteScore(progression) {
    const carte = document.createElement("div");
    carte.className = "score-alignement";
    const chiffre = document.createElement("p");
    chiffre.className = "chiffre-score-alignement";
    const nombre = document.createElement("strong");
    nombre.textContent = progression.actuel;
    const etiquette = document.createElement("span");
    etiquette.textContent = "Alignment score";
    chiffre.append(nombre, etiquette);

    const texte = document.createElement("p");
    texte.className = "texte-score-alignement";
    texte.textContent = texteProgressionAlignement(progression);
    if (progression.ecart !== null) {
        const sens = progression.ecart >= 3 ? "monte" : progression.ecart <= -3 ? "descend" : "stable";
        texte.classList.add(sens);
    }
    const aide = document.createElement("p");
    aide.className = "compteur";
    aide.textContent = "The average of your scores over the last 14 days, pose by pose (" +
        progression.postures + (progression.postures === 1 ? " pose" : " poses") + ").";

    const barres = document.createElement("div");
    barres.className = "barres-alignement semaines-alignement";
    barres.setAttribute("role", "img");
    barres.setAttribute("aria-label", "Your score week by week, the last 12 weeks: " +
        progression.semaines.map((n) => (n === null ? "no check" : n)).join(", "));
    for (const note of progression.semaines) {
        const barre = document.createElement("span");
        barre.style.height = (note === null ? 6 : Math.max(10, note)) + "%";
        if (note === null) barre.className = "vide";
        barres.append(barre);
    }

    const partager = document.createElement("button");
    partager.type = "button";
    partager.className = "bouton-secondaire";
    partager.textContent = "📤 Share my progress";
    const message = document.createElement("p");
    message.className = "compteur";
    message.setAttribute("role", "status");
    partager.addEventListener("click", async () => {
        partager.disabled = true;
        try {
            await partagerProgression(progression);
        } catch (erreur) {
            message.textContent = traduireErreur(erreur);
        }
        partager.disabled = false;
    });

    carte.append(chiffre, texte, aide, barres, partager, message);
    return carte;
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

    const zoneScore = document.createElement("div");

    function remplir() {
        const historique = lireHistoriqueAlignement();
        const progression = progressionAlignement(historique, Date.now());
        zoneScore.replaceChildren(...(progression ? [creerCarteScore(progression)] : []));
        const tendances = toutesLesTendances(historique);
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
    zone.replaceChildren(titre, intro, zoneScore, liste, reglages, message);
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

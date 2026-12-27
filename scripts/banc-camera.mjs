// Rejoue toutes les vidéos du banc d'essai (banc/videos/) dans les règles de la caméra, et dit
// pour chacune si YogaVela a réagi comme il faut (27 décembre 2026, développement seulement).
//
// Avant : lancer le site en local (npx serve, dans le dossier, port 3000).
// Puis :  node scripts/banc-camera.mjs            (toutes les vidéos)
//         node scripts/banc-camera.mjs utkatasana (seulement celles d'une posture)
//
// Le nom d'une vidéo dit ce qu'on attend : posture__prise__vue__heure.webm
//   prise « bien »         → le corps est détecté, la note est bonne, le coach ne corrige rien ;
//   prise « erreur-xxx »   → au moins une règle est « à corriger » et le coach le dit.
// Le rapport complet est écrit dans banc/videos/rapport.json (ignoré par Git, comme les vidéos).
// Utilise Google Chrome sans fenêtre et le processeur (aucune vidéo ne quitte l'ordinateur).
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const RACINE = path.join(path.dirname(new URL(import.meta.url).pathname), "..");
const DOSSIER = path.join(RACINE, "banc", "videos");
const SITE = process.env.BANC_SITE || "http://localhost:3000";
const CHROME = process.env.CHROME || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

// Les seuils de réussite, à affiner avec les vraies vidéos.
const ATTENDU = { detection: 80, noteBien: 70, partACorrigerErreur: 30 };

const filtre = process.argv[2];
const videos = fs.existsSync(DOSSIER)
    ? fs.readdirSync(DOSSIER).filter((n) => /\.(webm|mp4|mov)$/i.test(n) && (!filtre || n.startsWith(filtre + "__"))).sort()
    : [];
if (!videos.length) {
    console.log("Aucune vidéo dans banc/videos/" + (filtre ? " pour " + filtre : "") + ". Voir banc/LISEZ-MOI.md.");
    process.exit(0);
}

// --- Un petit pilote de Chrome (DevTools), sans bibliothèque ---
async function lancerChrome() {
    const port = 9400 + Math.floor(Math.random() * 400);
    const profil = fs.mkdtempSync(path.join(os.tmpdir(), "banc-chrome-"));
    const processus = spawn(CHROME, ["--headless=new", "--remote-debugging-port=" + port, "--user-data-dir=" + profil,
        "--no-first-run", "--autoplay-policy=no-user-gesture-required", "about:blank"], { stdio: "ignore" });
    let infos;
    for (let i = 0; i < 50 && !infos; i++) {
        try { infos = await (await fetch(`http://127.0.0.1:${port}/json/version`)).json(); } catch { await new Promise((r) => setTimeout(r, 200)); }
    }
    if (!infos) throw new Error("Chrome ne démarre pas (" + CHROME + ")");
    const ws = new WebSocket(infos.webSocketDebuggerUrl);
    await new Promise((r) => ws.addEventListener("open", r));
    let n = 0;
    const attente = new Map();
    ws.addEventListener("message", (e) => {
        const m = JSON.parse(e.data);
        if (m.id && attente.has(m.id)) { attente.get(m.id)(m); attente.delete(m.id); }
    });
    const envoyer = (method, params = {}, sessionId) => new Promise((r) => { const id = ++n; attente.set(id, r); ws.send(JSON.stringify({ id, method, params, sessionId })); });
    const { result: { targetId } } = await envoyer("Target.createTarget", { url: "about:blank" });
    const { result: { sessionId } } = await envoyer("Target.attachToTarget", { targetId, flatten: true });
    const page = (m, p) => envoyer(m, p, sessionId);
    await page("Page.enable");
    return {
        async aller(url) { await page("Page.navigate", { url }); await new Promise((r) => setTimeout(r, 2500)); },
        async evaluer(expression) {
            const r = await page("Runtime.evaluate", { expression, awaitPromise: true, returnByValue: true });
            if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.exception?.description || r.result.exceptionDetails.text);
            return r.result.result.value;
        },
        async fermer() {
            ws.close();
            const fini = new Promise((r) => processus.once("exit", r));
            processus.kill();
            await fini;
            try { fs.rmSync(profil, { recursive: true, force: true, maxRetries: 5 }); } catch { /* dossier temporaire : macOS le videra */ }
        },
    };
}

// --- Le verdict d'une vidéo ---
function verdict(nom, rapport) {
    const [, prise] = nom.split("__");
    const problemes = [];
    if (rapport.detection < ATTENDU.detection) problemes.push("corps détecté " + rapport.detection + " % du temps");
    const placements = Object.keys(rapport.placements);
    const regles = Object.entries(rapport.regles);
    const pireACorriger = Math.max(0, ...regles.map(([, r]) => r.parts["a-corriger"] || 0));
    const corrections = rapport.coach.filter((c) => !/Good|That's it|Great|Step back/.test(c.phrase));
    if (prise === "bien") {
        if (rapport.noteMediane !== null && rapport.noteMediane < ATTENDU.noteBien) problemes.push("note " + rapport.noteMediane);
        if (rapport.noteMediane === null) problemes.push("aucune note" + (placements.length ? " (" + placements[0] + ")" : ""));
        if (corrections.length) problemes.push("corrections inventées : " + corrections.map((c) => c.phrase).join(" / "));
    } else {
        if (pireACorriger < ATTENDU.partACorrigerErreur) problemes.push("erreur non repérée (au plus " + pireACorriger + " % « à corriger »)");
        if (!corrections.length) problemes.push("le coach n'a rien dit");
    }
    return { ok: problemes.length === 0, problemes };
}

const chrome = await lancerChrome();
const resultats = [];
try {
    await chrome.aller(SITE + "/banc/index.html?delegate=CPU");
    for (const nom of videos) {
        const id = nom.split("__")[0];
        process.stdout.write(nom + " … ");
        const rapport = await chrome.evaluer(`window.analyserVideo(${JSON.stringify(SITE + "/banc/videos/" + encodeURIComponent(nom))}, ${JSON.stringify(id)})`);
        const v = verdict(nom, rapport);
        resultats.push({ video: nom, ...v, rapport });
        console.log(v.ok ? "✓" : "✗ " + v.problemes.join(" ; "));
    }
} finally {
    await chrome.fermer();
}
fs.writeFileSync(path.join(DOSSIER, "rapport.json"), JSON.stringify(resultats, null, 2));
const reussies = resultats.filter((r) => r.ok).length;
console.log("\n" + reussies + " / " + resultats.length + " vidéos comme attendu. Détails : banc/videos/rapport.json");

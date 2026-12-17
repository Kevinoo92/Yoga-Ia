// Les notifications de l'appli iPhone / Android : ce qu'on envoie à Apple (APNs) et à
// Google (Firebase, « FCM »), et comment on prouve que c'est bien nous (version 24).
//
// Les règles des rappels (quand, combien, quel message) ne changent pas : elles restent
// dans rappels-regles.js. Ici, seulement la façon d'envoyer. Testé dans tests.html, et
// copié dans la fonction « envoyer-rappels » par « node scripts/creer-fonction-rappels.js ».

const ID_APPLI = "com.karmaandco.yogavela"; // le même que dans appli/capacitor.config.json

function enBase64Url(donnees) {
    const octets = typeof donnees === "string" ? new TextEncoder().encode(donnees) : new Uint8Array(donnees);
    let texte = "";
    for (const octet of octets) texte += String.fromCharCode(octet);
    return btoa(texte).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

// Une clé privée au format « PEM » (-----BEGIN PRIVATE KEY-----…) → ses octets.
function octetsDePem(pem) {
    const base64 = String(pem).replace(/-----[^-]+-----/g, "").replace(/\\n|\s/g, "");
    return Uint8Array.from(atob(base64), (caractere) => caractere.charCodeAt(0));
}

// Un « JWT » : un petit texte signé avec la clé privée, qui prouve qui l'envoie.
async function signerJeton(entete, contenu, pem, algorithme) {
    const cle = await crypto.subtle.importKey("pkcs8", octetsDePem(pem), algorithme.cle, false, ["sign"]);
    const texte = enBase64Url(JSON.stringify(entete)) + "." + enBase64Url(JSON.stringify(contenu));
    const signature = await crypto.subtle.sign(algorithme.signature, cle, new TextEncoder().encode(texte));
    return texte + "." + enBase64Url(signature);
}

// Pour Apple : la clé .p8, son identifiant (Key ID) et celui de l'équipe (Team ID).
function creerJetonApns(reglages, maintenantSecondes) {
    return signerJeton({ alg: "ES256", kid: reglages.idCle }, { iss: reglages.idEquipe, iat: maintenantSecondes }, reglages.cle,
        { cle: { name: "ECDSA", namedCurve: "P-256" }, signature: { name: "ECDSA", hash: "SHA-256" } });
}

// Pour Google : le « compte de service » Firebase (un fichier JSON), échangé contre un accès d'une heure.
function creerDemandeAccesGoogle(compte, maintenantSecondes) {
    return signerJeton({ alg: "RS256", typ: "JWT" }, {
        iss: compte.client_email,
        scope: "https://www.googleapis.com/auth/firebase.messaging",
        aud: "https://oauth2.googleapis.com/token",
        iat: maintenantSecondes,
        exp: maintenantSecondes + 3600,
    }, compte.private_key,
    { cle: { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, signature: "RSASSA-PKCS1-v1_5" });
}

// Le message pour Apple. « url » : la page à ouvrir quand on touche la notification.
function messageApns(contenu) {
    return { aps: { alert: { title: contenu.title, body: contenu.body }, sound: "default" }, url: contenu.url };
}

function entetesApns(jeton, contenu, maintenantSecondes) {
    return {
        authorization: "bearer " + jeton,
        "apns-topic": ID_APPLI,
        "apns-push-type": "alert",
        "apns-priority": "5",
        "apns-expiration": String(maintenantSecondes + 6 * 3600), // inutile d'arriver demain
        "apns-collapse-id": contenu.tag,
    };
}

// Le message pour Google.
function messageFcm(jetonAppareil, contenu) {
    return {
        message: {
            token: jetonAppareil,
            notification: { title: contenu.title, body: contenu.body },
            data: { url: contenu.url },
            android: { ttl: "21600s", notification: { tag: contenu.tag } },
        },
    };
}

// La réponse d'Apple ou de Google : « ok », « expire » (on oublie cet appareil) ou « erreur ».
function resultatApns(statut, raison) {
    if (statut === 200) return "ok";
    return statut === 410 || ["BadDeviceToken", "Unregistered", "DeviceTokenNotForTopic"].includes(raison) ? "expire" : "erreur";
}

function resultatFcm(statut, corps) {
    if (statut === 200) return "ok";
    const details = (corps && corps.error && corps.error.details) || [];
    return details.some((d) => d.errorCode === "UNREGISTERED") ? "expire" : "erreur";
}

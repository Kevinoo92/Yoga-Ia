// La page d'aide (version 38). Les questions sont écrites dans help.html.
// Un lien direct (help.html#camera) ouvre la bonne question ; le bouton de contact
// prépare un email avec la version de l'appli (adresseContact, entete.js).

document.getElementById("lien-contact-aide").href = adresseContact();

function ouvrirQuestionDuLien() {
    const id = window.location.hash.slice(1);
    const question = id && document.getElementById(id);
    if (!question || question.tagName !== "DETAILS") return;
    question.open = true;
    question.scrollIntoView({ block: "start" });
}

window.addEventListener("hashchange", ouvrirQuestionDuLien);
ouvrirQuestionDuLien();

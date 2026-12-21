// Les listes déroulantes de YogaVela (version 22, demande de Kevin : les listes du
// navigateur, grises et carrées, « ne sont pas très belles »).
//
// Chaque <select> de l'appli reçoit un bouton et une liste à nos couleurs. Le <select>
// d'origine reste dans la page, caché : c'est lui qui garde la valeur, et le code
// existant (select.value, l'événement « change ») marche sans rien changer.
//
// - Sur ordinateur : la liste s'ouvre sous le bouton (ou au-dessus s'il manque de place).
// - Sur téléphone (moins de 700 px) : elle monte du bas de l'écran, comme les fenêtres.
// - Au clavier : flèches, Début / Fin, Entrée ou Espace pour choisir, Échap pour fermer,
//   et taper des lettres pour aller à une option (pratique dans la longue liste des voix).
// - Pour un lecteur d'écran : rôles « listbox » et « option » (ARIA).
// La liste est un « popover » : elle passe au-dessus de tout, même d'une fenêtre ouverte.
// Un vieux navigateur sans popover garde simplement la liste d'origine.
// <select data-natif> ou <select multiple> : on n'y touche pas.

// --- Les règles, en fonctions pures (testées) ---

// L'option suivante (sens +1) ou précédente (-1) qu'on peut choisir, sans sortir de la liste.
function prochaineOptionListe(options, depart, sens) {
    let index = depart;
    for (let essai = 0; essai < options.length; essai++) {
        index += sens;
        if (index < 0 || index >= options.length) return depart;
        if (!options[index].desactivee) return index;
    }
    return depart;
}

function premiereOptionListe(options, depuisLaFin = false) {
    const ordre = options.map((_option, index) => index);
    if (depuisLaFin) ordre.reverse();
    const trouve = ordre.find((index) => !options[index].desactivee);
    return trouve === undefined ? -1 : trouve;
}

// Taper « sa » va à la première option, après « depart », dont le texte commence par
// « sa » (les émojis et les espaces du début sont ignorés). -1 si aucune.
function optionParLettres(options, lettres, depart) {
    const cherche = lettres.toLowerCase();
    const nombre = options.length;
    for (let pas = 1; pas <= nombre; pas++) {
        const index = (depart + pas) % nombre;
        const texte = options[index].texte.toLowerCase().replace(/^[^a-z0-9]+/, "");
        if (!options[index].desactivee && texte.startsWith(cherche)) return index;
    }
    return -1;
}

// --- Le composant ---

const PROPRIETES_SELECT = ["value", "selectedIndex"];
let numeroListe = 0;

function popoverDisponible() {
    return typeof HTMLElement !== "undefined" && Object.prototype.hasOwnProperty.call(HTMLElement.prototype, "popover");
}

// Le nom de la liste, pour le bouton et le titre sur téléphone.
function nomDeListe(select) {
    if (select.getAttribute("aria-label")) return select.getAttribute("aria-label");
    const etiquette = select.closest("label") || (select.id && document.querySelector('label[for="' + select.id + '"]'));
    if (!etiquette) return "";
    // Le texte de l'étiquette, sans celui des options de la liste qu'elle contient.
    return Array.from(etiquette.childNodes).filter((n) => n.nodeType === Node.TEXT_NODE).map((n) => n.textContent).join(" ").trim();
}

function ameliorerListe(select) {
    if (select.dataset.liste || select.multiple || select.hasAttribute("data-natif")) return null;
    if (!popoverDisponible()) {
        select.classList.add("liste-de-secours"); // iPhone avant iOS 17 (version 39)
        return null;
    }
    numeroListe += 1;
    const numero = numeroListe;
    select.dataset.liste = String(numero);

    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.setAttribute("aria-haspopup", "listbox");
    bouton.setAttribute("aria-expanded", "false");
    const texteBouton = document.createElement("span");
    texteBouton.className = "liste-texte";
    const fleche = document.createElement("span");
    fleche.className = "liste-fleche";
    fleche.setAttribute("aria-hidden", "true");
    bouton.append(texteBouton, fleche);

    const panneau = document.createElement("div");
    panneau.className = "liste-panneau";
    panneau.id = "liste-" + numero;
    panneau.setAttribute("popover", "auto");
    panneau.setAttribute("role", "listbox");
    panneau.tabIndex = -1;
    bouton.setAttribute("aria-controls", panneau.id);

    select.classList.add("liste-native");
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");
    select.after(bouton, panneau);

    let options = []; // { texte, valeur, desactivee, element }
    let active = -1;
    let lettres = "";
    let minuterieLettres = null;

    function rafraichirBouton() {
        const choisie = select.options[select.selectedIndex];
        texteBouton.textContent = choisie ? choisie.textContent : "";
        bouton.className = "liste-bouton " + Array.from(select.classList).filter((c) => c !== "liste-native").join(" ");
        bouton.disabled = select.disabled;
        bouton.hidden = select.hidden;
        const nom = nomDeListe(select);
        if (nom) bouton.setAttribute("aria-label", nom + ": " + texteBouton.textContent);
        panneau.setAttribute("aria-label", nom || "Choose");
    }

    function construireOptions() {
        panneau.replaceChildren();
        options = [];
        const nom = nomDeListe(select);
        if (nom) {
            const titre = document.createElement("p");
            titre.className = "liste-titre";
            titre.setAttribute("aria-hidden", "true");
            titre.textContent = nom;
            panneau.append(titre);
        }
        let groupeActuel = null;
        Array.from(select.options).forEach((option, index) => {
            const groupe = option.parentElement && option.parentElement.tagName === "OPTGROUP" ? option.parentElement : null;
            if (groupe && groupe !== groupeActuel) {
                const titreGroupe = document.createElement("p");
                titreGroupe.className = "liste-groupe";
                titreGroupe.setAttribute("role", "presentation");
                titreGroupe.textContent = groupe.label;
                panneau.append(titreGroupe);
            }
            groupeActuel = groupe;
            const element = document.createElement("div");
            element.className = "liste-option";
            element.id = panneau.id + "-" + index;
            element.setAttribute("role", "option");
            const choisie = index === select.selectedIndex;
            element.setAttribute("aria-selected", String(choisie));
            const desactivee = option.disabled || Boolean(groupe && groupe.disabled);
            if (desactivee) element.setAttribute("aria-disabled", "true");
            const coche = document.createElement("span");
            coche.className = "liste-coche";
            coche.setAttribute("aria-hidden", "true");
            coche.textContent = choisie ? "✓" : "";
            const texte = document.createElement("span");
            texte.textContent = option.textContent;
            element.append(coche, texte);
            element.addEventListener("click", () => choisir(index));
            element.addEventListener("pointermove", () => activer(index, false));
            panneau.append(element);
            options.push({ texte: option.textContent, valeur: option.value, desactivee, element });
        });
    }

    function activer(index, defiler = true) {
        if (index < 0 || index >= options.length) return;
        if (active >= 0 && options[active]) options[active].element.classList.remove("active");
        active = index;
        options[active].element.classList.add("active");
        panneau.setAttribute("aria-activedescendant", options[active].element.id);
        if (defiler) options[active].element.scrollIntoView({ block: "nearest" });
    }

    function choisir(index) {
        if (!options[index] || options[index].desactivee) return;
        const change = select.selectedIndex !== index;
        select.selectedIndex = index;
        fermer();
        if (change) {
            select.dispatchEvent(new Event("input", { bubbles: true }));
            select.dispatchEvent(new Event("change", { bubbles: true }));
        }
    }

    // La place de la liste : sous le bouton, au-dessus s'il manque de place ; sur
    // téléphone, la feuille du bas (le CSS s'en charge).
    function placer() {
        if (window.matchMedia("(max-width: 699px)").matches) {
            panneau.style.cssText = "";
            return;
        }
        const cadre = bouton.getBoundingClientRect();
        const marge = 8;
        const dessous = window.innerHeight - cadre.bottom - marge * 2;
        const dessus = cadre.top - marge * 2;
        const versLeHaut = dessous < 220 && dessus > dessous;
        const hauteur = Math.max(120, Math.min(360, versLeHaut ? dessus : dessous));
        const largeur = Math.min(Math.max(cadre.width, 240), window.innerWidth - marge * 2);
        const gauche = Math.min(Math.max(marge, cadre.left), window.innerWidth - largeur - marge);
        panneau.style.left = gauche + "px";
        panneau.style.width = largeur + "px";
        panneau.style.maxHeight = hauteur + "px";
        panneau.style.top = versLeHaut ? "auto" : (cadre.bottom + 6) + "px";
        panneau.style.bottom = versLeHaut ? (window.innerHeight - cadre.top + 6) + "px" : "auto";
    }

    function ouvrir() {
        if (bouton.disabled) return;
        construireOptions();
        placer();
        panneau.showPopover();
        bouton.setAttribute("aria-expanded", "true");
        activer(select.selectedIndex >= 0 ? select.selectedIndex : premiereOptionListe(options));
        panneau.focus({ preventScroll: true });
    }

    function fermer() {
        if (panneau.matches(":popover-open")) panneau.hidePopover();
    }

    // Fermée (par un choix, Échap, un clic à côté) : le clavier revient sur le bouton.
    panneau.addEventListener("toggle", (evenement) => {
        if (evenement.newState === "closed") {
            bouton.setAttribute("aria-expanded", "false");
            panneau.removeAttribute("aria-activedescendant");
            if (document.activeElement === panneau || panneau.contains(document.activeElement) || document.activeElement === document.body) {
                bouton.focus({ preventScroll: true });
            }
        }
    });

    bouton.addEventListener("click", () => {
        if (panneau.matches(":popover-open")) fermer();
        else ouvrir();
    });
    bouton.addEventListener("keydown", (evenement) => {
        if (["ArrowDown", "ArrowUp", "Enter", " "].includes(evenement.key)) {
            evenement.preventDefault();
            ouvrir();
        }
    });

    panneau.addEventListener("keydown", (evenement) => {
        const touche = evenement.key;
        if (touche === "ArrowDown" || touche === "ArrowUp") {
            evenement.preventDefault();
            activer(prochaineOptionListe(options, active, touche === "ArrowDown" ? 1 : -1));
        } else if (touche === "Home" || touche === "End") {
            evenement.preventDefault();
            activer(premiereOptionListe(options, touche === "End"));
        } else if (touche === "Enter" || touche === " " && !lettres) {
            evenement.preventDefault();
            choisir(active);
        } else if (touche === "Tab") {
            fermer();
        } else if (touche.length === 1 && !evenement.ctrlKey && !evenement.metaKey && !evenement.altKey) {
            // Taper des lettres : on va à l'option qui commence par ces lettres.
            lettres += touche;
            clearTimeout(minuterieLettres);
            minuterieLettres = setTimeout(() => { lettres = ""; }, 700);
            const trouve = optionParLettres(options, lettres, lettres.length > 1 ? active - 1 : active);
            if (trouve >= 0) activer(trouve);
        }
    });

    // Si la page défile ou change de taille, la liste suit (ou se ferme).
    window.addEventListener("resize", fermer);
    document.addEventListener("scroll", (evenement) => {
        if (panneau.matches(":popover-open") && !panneau.contains(evenement.target)) placer();
    }, true);

    // Le code de l'appli change la liste : options remplacées (les voix arrivent un peu
    // plus tard), valeur choisie, liste cachée ou désactivée → on suit.
    new MutationObserver(rafraichirBouton).observe(select, {
        childList: true, subtree: true, characterData: true, attributes: true,
        attributeFilter: ["disabled", "hidden", "class", "label", "selected", "aria-label"],
    });
    for (const nomPropriete of PROPRIETES_SELECT) {
        const origine = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, nomPropriete);
        Object.defineProperty(select, nomPropriete, {
            configurable: true,
            get() { return origine.get.call(this); },
            set(valeur) { origine.set.call(this, valeur); rafraichirBouton(); },
        });
    }
    select.addEventListener("change", rafraichirBouton);
    rafraichirBouton();
    return { bouton, panneau, ouvrir, fermer, choisir };
}

// Toutes les listes de la page, et celles créées plus tard (fenêtres, réglages des rappels…).
function ameliorerToutesLesListes(racine = document) {
    racine.querySelectorAll("select").forEach((select) => ameliorerListe(select));
}

if (typeof document !== "undefined" && document.body && !document.getElementById("resume")) {
    ameliorerToutesLesListes();
    new MutationObserver((changements) => {
        for (const changement of changements) {
            for (const noeud of changement.addedNodes) {
                if (noeud.nodeType !== Node.ELEMENT_NODE) continue;
                if (noeud.tagName === "SELECT") ameliorerListe(noeud);
                else if (noeud.querySelector && noeud.querySelector("select")) ameliorerToutesLesListes(noeud);
            }
        }
    }).observe(document.body, { childList: true, subtree: true });
}

// YogaVela en français (version 41, idée du comparatif ; première étape, « bêta »).
//
// L'interface est écrite en anglais dans le code. Quand la personne choisit « Français » (lien
// en bas de chaque page, gardé sous iaYoga.langue), ce fichier remplace les textes affichés par
// leur traduction : les textes exacts (TRADUCTIONS_FR) et ceux qui contiennent un nombre ou un nom
// (MODELES_FR). Les textes ajoutés plus tard par le code sont traduits aussi (MutationObserver).
// V42, deuxième étape : les textes des postures, des flows, des programmes et des faits yoga
// sont dans donnees-fr.js (TEXTES_DONNEES_FR), chargé seulement en français, juste après ce
// fichier. Les noms sanskrits ne changent pas.
//
// La voix suit la langue (voix.js) : une voix française pour les phrases traduites.
// Chargé juste après erreurs.js, sur chaque page.

const CLE_LANGUE = "iaYoga.langue";
const LANGUES = { en: "English", fr: "Français" };

function langueActuelle() {
    try {
        return localStorage.getItem(CLE_LANGUE) === "fr" ? "fr" : "en";
    } catch (_erreur) {
        return "en";
    }
}

function changerLangue(langue) {
    try {
        localStorage.setItem(CLE_LANGUE, langue === "fr" ? "fr" : "en");
    } catch (_erreur) {
        // stockage refusé : on reste en anglais
    }
    location.reload();
}

// En français, on charge aussi les textes des postures et des flows (gros fichier, inutile en
// anglais). document.write pendant la lecture de la page : il est prêt avant les autres scripts.
if (typeof document !== "undefined" && document.readyState === "loading" && langueActuelle() === "fr") {
    document.write('<script src="donnees-fr.js"><\/script>');
}

// Une page de texte (aide, confidentialité, conditions, mentions légales) a sa version française
// complète dans un <template id="texte-fr"> placé après </main> : on la met à la place, avant que
// les scripts suivants de la page (aide.js, guide-camera.js…) ne s'en servent.
function mettreTexteFr() {
    const modele = document.getElementById("texte-fr");
    const principal = document.querySelector("main");
    if (!modele || !principal) return false;
    const copie = modele.content.cloneNode(true);
    const parcours = document.createTreeWalker(copie, NodeFilter.SHOW_TEXT);
    for (let noeud = parcours.nextNode(); noeud; noeud = parcours.nextNode()) noeud.data = typographieFr(noeud.data);
    principal.replaceChildren(copie);
    modele.remove();
    return true;
}

// La typographie française (relecture du 27 décembre 2026) : une espace insécable avant « : » et « » »
// et après « « », une espace fine insécable avant « ; ? ! ». Ainsi, la ponctuation ne passe jamais
// seule au début de la ligne suivante. Seulement à l'affichage : traduireFr (la voix, les tests)
// garde des espaces ordinaires.
function typographieFr(texte) {
    return String(texte)
        .replace(/ ([:»])/g, "\u00A0$1")
        .replace(/« /g, "«\u00A0")
        .replace(/ ([;?!])/g, "\u202F$1");
}
if (typeof document !== "undefined" && langueActuelle() === "fr") mettreTexteFr();

// La traduction exacte d'un texte (interface d'abord, puis postures et flows), ou undefined.
function dictionnaireFr(texte) {
    if (Object.prototype.hasOwnProperty.call(TRADUCTIONS_FR, texte)) return TRADUCTIONS_FR[texte];
    if (typeof TEXTES_DONNEES_FR !== "undefined" && Object.prototype.hasOwnProperty.call(TEXTES_DONNEES_FR, texte)) return TEXTES_DONNEES_FR[texte];
    return undefined;
}

// --- Les textes exacts ---
const TRADUCTIONS_FR = {
    // La bannière, les onglets, le pied de page
    "Skip to content": "Aller au contenu",
    "Offline": "Hors ligne",
    "Today": "Aujourd'hui",
    "Poses": "Postures",
    "Flows": "Flows",
    "Practice": "Pratique",
    "Alignment": "Alignement",
    "Align": "Alignement",
    "Progress": "Progrès",
    "Log in": "Se connecter",
    "Sign up": "S'inscrire",
    "Log out": "Se déconnecter",
    "Help": "Aide",
    "Privacy": "Confidentialité",
    "Terms": "Conditions",
    "Legal notice": "Mentions légales",
    "Contact us": "Nous écrire",
    "Development version": "Version de développement",
    "Main menu": "Menu principal",
    "Main": "Principal",
    "Account menu": "Menu du compte",
    "My progress": "Mes progrès",
    "Export my data": "Exporter mes données",
    "Delete my account": "Supprimer mon compte",
    "Close": "Fermer",
    "Cancel": "Annuler",
    "Continue": "Continuer",
    "Not now": "Pas maintenant",
    "Got it": "Compris",
    "Show": "Afficher",
    "Hide": "Masquer",
    "Next": "Suivant",
    // V42 (revue) : textes restés en anglais.
    "A few quick questions to suggest a first plan. Everything else stays yours to explore.":
        "Quelques questions rapides pour te proposer un premier plan. Pour le reste, explore à ton rythme.",
    "★ For you": "★ Pour toi",
    "🎚️ Tone: automatic (follows the style)": "🎚️ Ton : automatique (suit le style)",
    "🌿 Tone: soft": "🌿 Ton : doux",
    "⚡ Tone: dynamic": "⚡ Ton : dynamique",
    "Voice tone": "Ton de la voix",
    "🗣️ Voice: automatic": "🗣️ Voix : automatique",
    "+ Add to a new flow": "+ Ajouter à un nouveau flow",
    "+ Add to my draft flow": "+ Ajouter à mon brouillon",
    "“15 minutes to loosen my back after work”": "« 15 minutes pour détendre mon dos après le travail »",
    "“A gentle morning flow for stiff hips”": "« Un flow doux le matin pour des hanches raides »",
    "“Something calm before sleep, no standing poses”": "« Quelque chose de calme avant de dormir, sans posture debout »",
    "you@example.com": "toi@exemple.fr",
    "‹ Back": "‹ Retour",
    "6 months to 2 years": "6 mois à 2 ans",
    "On this page": "Sur cette page",
    "No internet: YogaVela works with what is saved on this device. Your sessions will be sent when you're back online.":
        "Pas d'internet : YogaVela fonctionne avec ce qui est enregistré sur cet appareil. Tes séances seront envoyées au retour du réseau.",
    "New version available": "Nouvelle version disponible",
    "Update": "Mettre à jour",
    // Le compte
    "Welcome to YogaVela": "Bienvenue sur YogaVela",
    "Email": "Email",
    "Password": "Mot de passe",
    "Your first name": "Ton prénom",
    "Your name": "Ton nom",
    "Create account": "Créer un compte",
    "Create my account": "Créer mon compte",
    "Create my free account": "Créer mon compte gratuit",
    "Forgot password?": "Mot de passe oublié ?",
    "Send me a reset link": "M'envoyer un lien",
    "Choose a new password": "Choisis un nouveau mot de passe",
    "New password": "Nouveau mot de passe",
    "Save my new password": "Enregistrer mon nouveau mot de passe",
    "One moment…": "Un instant…",
    "Keep your progress?": "Garder tes progrès ?",
    "Import": "Importer",
    "Delete my account forever": "Supprimer mon compte pour toujours",
    "Your account has been deleted. Take care!": "Ton compte a été supprimé. Prends soin de toi !",
    "Done! Your password has been changed.": "C'est fait ! Ton mot de passe a été changé.",
    "If an account uses this email, we sent it a link to choose a new password.":
        "Si un compte utilise cet email, nous lui avons envoyé un lien pour choisir un nouveau mot de passe.",
    "Cancel my subscription": "Résilier mon abonnement",
    "Manage my subscription": "Gérer mon abonnement",
    "Unlock YogaVela": "Débloquer YogaVela",
    "Best value": "Le plus avantageux",
    "Or a pack of credits": "Ou un pack de crédits",
    "Premium: everything, unlimited": "Premium : tout, en illimité",
    "The camera coach in every session": "Le coach caméra à chaque séance",
    "AI feedback on your poses": "Le bilan IA de tes postures",
    "Flows designed for you by AI": "Des flows créés pour toi par l'IA",
    "Cancel anytime.": "Résiliable à tout moment.",
    // Today
    "Good morning 👋": "Bonjour 👋",
    "Good afternoon 👋": "Bon après-midi 👋",
    "Good evening 👋": "Bonsoir 👋",
    "Good night 👋": "Bonne nuit 👋",
    "A few calm minutes, just for you.": "Quelques minutes de calme, rien que pour toi.",
    "Another one": "Une autre",
    "Yoga fact of the day": "Le fait yoga du jour",
    "Today's session": "La séance du jour",
    "A balanced session for today.": "Une séance équilibrée pour aujourd'hui.",
    "Other flows": "Autres flows",
    "Today's pose": "La posture du jour",
    "Learn more": "En savoir plus",
    "🎲 Surprise me": "🎲 Surprends-moi",
    "A brand-new session in one tap: pick the time, the focus and the style.":
        "Une séance toute neuve en un geste : choisis la durée, la zone et le style.",
    "Create a session": "Créer une séance",
    "Programs": "Programmes",
    "A few days in a row, one session a day. Your progress stays on this device.":
        "Quelques jours d'affilée, une séance par jour. Ta progression reste sur cet appareil.",
    "▶︎ Start": "▶︎ Commencer",
    "▶︎ Practise it": "▶︎ La pratiquer",
    "▶︎ Start day 1": "▶︎ Commencer le jour 1",
    "▶︎ Play": "▶︎ Lancer",
    // Surprise me
    "How long?": "Combien de temps ?",
    "Focus": "Zone",
    "Style": "Style",
    "Any": "Tout le corps",
    "🎲 Create my session": "🎲 Créer ma séance",
    // Les zones et les niveaux
    "Beginner": "Débutant",
    "Intermediate": "Intermédiaire",
    "Advanced": "Avancé",
    "Hips": "Hanches",
    "Spine": "Colonne",
    "Hamstrings": "Ischios",
    "Shoulders": "Épaules",
    "Core": "Abdos",
    "Knees": "Genoux",
    "Wrists": "Poignets",
    "Neck": "Cou",
    "Back": "Dos",
    // Poses
    "Pose Library": "Bibliothèque de postures",
    "Explore the poses, one breath at a time.": "Explore les postures, une respiration à la fois.",
    "Pick the pose you want to check with the camera. Only poses with alignment tips are shown.":
        "Choisis la posture à vérifier avec la caméra. Seules les postures avec des conseils d'alignement sont affichées.",
    "Back to my flow": "Retour à mon flow",
    "Filters": "Filtres",
    "Level": "Niveau",
    "Type": "Type",
    "Forward Bend": "Flexion avant",
    "Backbend": "Flexion arrière",
    "Twist": "Torsion",
    "Side Bend": "Flexion latérale",
    "Hip Opening": "Ouverture des hanches",
    "Inversion": "Inversion",
    "Balance": "Équilibre",
    "Position": "Position",
    "Standing": "Debout",
    "Seated": "Assis",
    "Floor": "Au sol",
    "Series": "Série",
    "Movement": "Mouvement",
    "Static": "Statique",
    "Dynamic": "Dynamique",
    "Safety": "Sécurité",
    "Standard": "Standard",
    "⚠️ Expert": "⚠️ Expert",
    "⚠️ High risk": "⚠️ Risque élevé",
    "Clear filters": "Effacer les filtres",
    "All poses": "Toutes les postures",
    "Search a pose": "Chercher une posture",
    "Search: pose, hips, back…": "Chercher : posture, hanches, dos…",
    "Search a pose…": "Chercher une posture…",
    "Did you mean": "Tu voulais dire",
    "Variations": "Variantes",
    "Easier": "Plus facile",
    "More challenging": "Plus difficile",
    "Benefits": "Bienfaits",
    "Tips": "Conseils",
    "Precautions": "Précautions",
    "▶︎ Practice this pose": "▶︎ Pratiquer cette posture",
    "Practise with a qualified teacher. Warm up first and never force.":
        "À pratiquer avec un professeur qualifié. Échauffe-toi d'abord et ne force jamais.",
    // Flows
    "Find your flow.": "Trouve ton flow.",
    "Collapse all": "Tout replier",
    "Create a new flow": "Créer un flow",
    "🌊 Vinyasa": "🌊 Vinyasa",
    "🪷 Hatha": "🪷 Hatha",
    "Flowing: one movement per breath, with a few key poses held for several breaths.":
        "Fluide : un mouvement par respiration, avec quelques postures clés tenues plusieurs respirations.",
    "Steady: poses held for several slow, deep breaths.": "Posé : des postures tenues plusieurs respirations lentes et profondes.",
    "Recommended flows": "Flows conseillés",
    "Guided sessions, from warm-up to rest.": "Des séances guidées, de l'échauffement au repos.",
    "Traditional flows": "Flows traditionnels",
    // V42 : le Yin.
    "Yin flows": "Flows Yin",
    "Long, quiet holds on the floor, 2 to 5 minutes each, muscles soft. Cushions and blankets welcome.":
        "De longues tenues calmes au sol, de 2 à 5 minutes chacune, muscles relâchés. Coussins et couvertures bienvenus.",
    "Still: long, passive holds on the floor, 2 to 5 minutes, muscles soft.":
        "Immobile : de longues tenues passives au sol, de 2 à 5 minutes, muscles relâchés.",
    "🌙 Slow and deep, long holds (Yin)": "🌙 Lent et profond, de longues tenues (Yin)",
    "In Yin: a few long, quiet holds on the floor.": "En Yin : quelques longues tenues calmes au sol.",
    "Arrive and settle": "Arrive et installe-toi",
    "Rebound": "Rebond",
    "Butterfly": "Papillon",
    "Reclining Butterfly": "Papillon allongé",
    "Sphinx": "Sphinx",
    "Caterpillar": "Chenille",
    "Banana": "Banane",
    "Legs Up the Wall": "Jambes contre le mur",
    "Melting Heart": "Cœur qui fond",
    "Eye of the Needle": "Chas de l'aiguille",
    "Dragon": "Dragon",
    "Sleeping Swan": "Cygne endormi",
    "Frog": "Grenouille",
    "Sun salutations and the classic Ashtanga sequences. Tip: in Practice, choose 3 rounds of a salutation.":
        "Les salutations au soleil et les séquences classiques d'Ashtanga. Astuce : dans Pratique, choisis 3 tours d'une salutation.",
    "Your flows": "Tes flows",
    "✎ Make my own version": "✎ Créer ma version",
    "Edit": "Modifier",
    "Delete": "Supprimer",
    "New flow": "Nouveau flow",
    "Flow name": "Nom du flow",
    "Pick poses": "Choisir les postures",
    "✨ Ask AI": "✨ Demander à l'IA",
    "📚 Browse full library": "📚 Toute la bibliothèque",
    "Flow advice": "Conseils sur le flow",
    "Save flow": "Enregistrer le flow",
    "Yoga styles": "Styles de yoga",
    "Show flows": "Afficher les flows",
    "Hide poses": "Masquer les postures",
    "Show poses": "Voir les postures",
    "Your head or neck carries weight: a slip or a turn of the head can injure the neck.": "Ta tête ou ta nuque porte du poids : une glissade ou un mouvement de la tête peut blesser la nuque.",
    "Losing your balance here can mean a hard fall.": "Perdre l'équilibre ici peut entraîner une chute brutale.",
    "It takes the spine into an extreme backbend.": "Elle emmène la colonne dans une flexion arrière extrême.",
    "It takes the knees, hips or hamstrings to their very limit.": "Elle emmène les genoux, les hanches ou les ischio-jambiers à leur limite.",
    "Skip it unless a teacher has taught it to you.": "Passe-la si un professeur ne te l'a pas apprise.",
    "Premium renews automatically; cancel anytime. 14-day refunds (for packs: unused credits).": "Premium se renouvelle automatiquement ; résiliable à tout moment. Remboursement sous 14 jours (pour les packs : crédits non utilisés).",
    "Premium renews automatically until you cancel it, at least 24 hours before the end of the period, in your phone's store settings.": "Premium se renouvelle automatiquement jusqu'à ce que tu le résilies, au moins 24 heures avant la fin de la période, dans les réglages du magasin de ton téléphone.",
    "By creating an account, you agree to the": "En créant un compte, tu acceptes les",
    "and the": "et la",
    ". Your camera video never leaves your device.": ". La vidéo de ta caméra ne quitte jamais ton appareil.",
    "Legs behind the head": "Jambes derrière la tête",
    "Inversion without support": "Inversion sans appui",
    "Deep backbend": "Flexion arrière profonde",
    "Very advanced balance": "Équilibre très avancé",
    "Full split": "Grand écart",
    // V42 : la page publique et la page introuvable.
    "Yoga at home, with a coach that sees your pose": "Le yoga à la maison, avec un coach qui voit ta posture",
    "Guided flows, over 240 illustrated poses, and live alignment tips from your phone's camera. The video never leaves your device.": "Des flows guidés, plus de 240 postures illustrées, et des conseils d'alignement en direct grâce à la caméra de ton téléphone. La vidéo ne quitte jamais ton appareil.",
    "Start for free": "Commencer gratuitement",
    "Browse the poses": "Parcourir les postures",
    "No account needed to start. No card.": "Pas besoin de compte pour commencer. Pas de carte.",
    "What you can do": "Ce que tu peux faire",
    "Follow a guided flow": "Suivre un flow guidé",
    "From a few minutes to a full session, Vinyasa, Hatha or Yin. A voice guides you, breath by breath.": "De quelques minutes à une séance complète, en Vinyasa, Hatha ou Yin. Une voix te guide, respiration après respiration.",
    "Learn each pose": "Apprendre chaque posture",
    "Drawings, tips, benefits, precautions, and easier or harder variations for your level.": "Des dessins, des conseils, des bienfaits, des précautions, et des variantes plus faciles ou plus difficiles pour ton niveau.",
    "Create your own flows": "Créer tes propres flows",
    "Pick your poses, or describe what you need and let the AI suggest a flow you can edit.": "Choisis tes postures, ou décris ce dont tu as besoin et laisse l'IA te proposer un flow que tu peux modifier.",
    "See your progress": "Voir tes progrès",
    "Your streak, your practice calendar, and how your alignment improves, pose by pose.": "Ta série, ton calendrier de pratique, et les progrès de ton alignement, posture par posture.",
    "Your phone checks your alignment": "Ton téléphone vérifie ton alignement",
    "Place your phone, get into the pose, and hear a short tip when something needs adjusting: “bend your front knee more”.": "Pose ton téléphone, installe-toi dans la posture : quand quelque chose est à ajuster, un court conseil te le dit, par exemple « plie davantage le genou avant ».",
    "Private by design:": "Privé par conception :",
    "the pose is detected on your phone. No image or video is ever sent or saved.": "la posture est détectée sur ton téléphone. Aucune image ni vidéo n'est jamais envoyée ni enregistrée.",
    "Free to practise": "Gratuit pour pratiquer",
    "Every pose, every guided flow, your own flows and your progress.": "Toutes les postures, tous les flows guidés, tes propres flows et tes progrès.",
    "With a free account: 7 days of Premium, then 20 credits for the camera coach and the AI.": "Avec un compte gratuit : 7 jours de Premium, puis 20 crédits pour le coach caméra et l'IA.",
    "The camera coach and the AI without counting credits, within fair use.": "Le coach caméra et l'IA sans compter les crédits, dans le cadre d'une utilisation raisonnable.",
    ", or": ", ou",
    ". Cancel anytime.": ". Résiliable à tout moment.",
    "Follow YogaVela": "Suivre YogaVela",
    "Short flows, pose tips and news, a few times a week.": "Des flows courts, des conseils de postures et des nouvelles, quelques fois par semaine.",
    "Ready for a first breath?": "Prêt·e pour une première respiration ?",
    "Questions? Read the help page": "Des questions ? Lis la page d'aide",
    "Page not found": "Page introuvable",
    "This page has drifted away. Take a breath.": "Cette page s'est éloignée. Respire.",
    "The address may have a typo, or the page has moved.": "L'adresse contient peut-être une faute, ou la page a changé de place.",
    "Go to Today": "Aller à Aujourd'hui",
    "Browse poses": "Parcourir les postures",
    // V42 : la grande vérification (questionnaire, caméra, crédits, flows, rappels, fin de séance…).
    "How long have you been practising yoga?": "Depuis combien de temps pratiques-tu le yoga ?",
    "I'm new to yoga": "Je débute",
    "Less than 6 months": "Moins de 6 mois",
    "More than 2 years": "Plus de 2 ans",
    "How often would you like to practise?": "À quelle fréquence aimerais-tu pratiquer ?",
    "How much time do you have for a session?": "Combien de temps as-tu pour une séance ?",
    "More than an hour": "Plus d'une heure",
    "What brings you to yoga?": "Qu'est-ce qui t'amène au yoga ?",
    "Pick one or more.": "Choisis une ou plusieurs réponses.",
    "More flexibility": "Plus de souplesse",
    "Relax and sleep better": "Me détendre et mieux dormir",
    "More energy": "Plus d'énergie",
    "Strength and balance": "Force et équilibre",
    "When do you prefer to practise?": "Quand préfères-tu pratiquer ?",
    "In the morning": "Le matin",
    "During the day": "Dans la journée",
    "In the evening": "Le soir",
    "Which kind of yoga do you enjoy?": "Quel genre de yoga aimes-tu ?",
    "🪷 Gentle and steady (Hatha)": "🪷 Doux et posé (Hatha)",
    "🌊 Dynamic and flowing (Vinyasa)": "🌊 Dynamique et fluide (Vinyasa)",
    "A bit of both": "Un peu des deux",
    "Is there anything we should go easy on?": "Y a-t-il quelque chose à ménager ?",
    "Pregnancy": "Grossesse",
    "Which figure should show the poses?": "Quel personnage doit montrer les postures ?",
    "You can change it any time.": "Tu peux le changer à tout moment.",
    "Woman": "Femme",
    "Man": "Homme",
    "Good morning": "Bonjour",
    "Good afternoon": "Bon après-midi",
    "Good evening": "Bonsoir",
    "A gentle start": "Un début en douceur",
    "Your first 2 weeks": "Tes 2 premières semaines",
    "You've practised today": "Tu as pratiqué aujourd'hui",
    "Welcome back. A few minutes are enough to start again.": "Bon retour. Quelques minutes suffisent pour reprendre.",
    "Browse flows": "Parcourir les flows",
    "I can't see this side of your body well enough": "Je ne vois pas assez bien ce côté de ton corps",
    "Step back a little: I need to see your feet.": "Recule un peu : j'ai besoin de voir tes pieds.",
    "Move a little to your right: you're cut off on the left.": "Décale-toi un peu vers ta droite : ton corps sort de l'image à gauche.",
    "Move a little to your left: you're cut off on the right.": "Décale-toi un peu vers ta gauche : ton corps sort de l'image à droite.",
    "Come a little closer to the camera.": "Rapproche-toi un peu de la caméra.",
    "Whole body in view": "Tout le corps est visible",
    "Adjust your position": "Ajuste ta position",
    "Turn sideways to the camera for this pose.": "Mets-toi de profil par rapport à la caméra pour cette posture.",
    "Face the camera for this pose.": "Mets-toi face à la caméra pour cette posture.",
    "Long": "Longs",
    "Ponytail": "Queue de cheval",
    "Braid": "Tresse",
    "Short": "Courts",
    "Quiff": "Banane",
    "Man bun": "Chignon",
    "Curly": "Bouclés",
    "No pose matches these filters. Take a breath and try other ones.": "Aucune posture ne correspond à ces filtres. Respire et essaie-en d'autres.",
    "Skip for now": "Passer pour l'instant",
    "Done": "Terminé",
    "Skip this question": "Passer cette question",
    "Skip the rest": "Passer la suite",
    "You're all set 🎉": "Tout est prêt 🎉",
    "Yoga that fits your day": "Un yoga qui s'adapte à ta journée",
    "Follow": "Suivre",
    "Guided flows, with a voice and a calm pace.": "Des flows guidés, avec une voix et un rythme calme.",
    "Learn": "Apprendre",
    "Create": "Créer",
    "Your own flows, or one suggested by the AI.": "Tes propres flows, ou un flow proposé par l'IA.",
    "Your phone can check your pose": "Ton téléphone peut vérifier ta posture",
    "Private, free to practise": "Privé, et gratuit pour pratiquer",
    "Your video stays with you": "Ta vidéo reste chez toi",
    "The camera works on your device. No image is ever sent or saved.": "La caméra fonctionne sur ton appareil. Aucune image n'est jamais envoyée ni enregistrée.",
    "Free": "Gratuit",
    "Listen to your body": "Écoute ton corps",
    "Stop if something hurts. If you are injured, pregnant or unwell, ask a doctor first.": "Arrête-toi si quelque chose fait mal. Si tu es blessé·e, enceinte ou souffrant·e, demande d'abord l'avis d'un médecin.",
    "Skip intro": "Passer l'intro",
    "Find my practice": "Trouver ma pratique",
    "Great pose! 🎉": "Belle posture ! 🎉",
    "Follow the tips below.": "Suis les conseils ci-dessous.",
    "The camera is off. You can turn it on again on this page without using more credits.": "La caméra est éteinte. Tu peux la rallumer sur cette page sans utiliser d'autres crédits.",
    "Turn off camera": "Éteindre la caméra",
    "Face the camera.": "Mets-toi face à la caméra.",
    "Stay sideways to the camera.": "Reste de profil par rapport à la caméra.",
    "Hold. Fifteen seconds on each side.": "Tiens. Quinze secondes de chaque côté.",
    "Hold for thirty seconds. Keep breathing.": "Tiens trente secondes. Continue de respirer.",
    "Good, hold it there.": "Bien, reste comme ça.",
    "That's it, well done.": "C'est ça, bravo.",
    "Great, keep breathing.": "Très bien, continue de respirer.",
    "Step back so I can see you.": "Recule pour que je te voie.",
    "Start with a gentle warm-up, like Cat-Cow or Arm Sweeps.": "Commence par un échauffement doux, comme le chat-vache ou les balayages des bras.",
    "Many advanced poses: keep this flow for experienced practitioners, or swap some for easier ones.": "Beaucoup de postures avancées : garde ce flow pour les pratiquants expérimentés, ou remplace-en quelques-unes par des plus faciles.",
    "⚠️ High-risk pose": "⚠️ Posture à risque élevé",
    "⚠️ Expert pose": "⚠️ Posture experte",
    "Your flow lasts under a minute: hold some poses a little longer.": "Ton flow dure moins d'une minute : tiens certaines postures un peu plus longtemps.",
    "Over 30 minutes is long for beginners: try a shorter flow first.": "Plus de 30 minutes, c'est long pour un débutant : essaie d'abord un flow plus court.",
    "Vinyasa doesn't mean always moving: hold a few key poses (Downward Dog, a Warrior, a balance) for 3 to 5 breaths.": "Vinyasa ne veut pas dire toujours bouger : tiens quelques postures clés (chien tête en bas, un guerrier, un équilibre) 3 à 5 respirations.",
    "End with Savasana to let the body rest.": "Termine par Savasana pour laisser le corps se reposer.",
    "Nicely balanced flow!": "Flow bien équilibré !",
    "The camera is blocked. Allow it for YogaVela in your browser or phone settings, then try again. No credits were used.": "La caméra est bloquée. Autorise-la pour YogaVela dans les réglages de ton navigateur ou de ton téléphone, puis réessaie. Aucun crédit n'a été utilisé.",
    "No camera was found on this device. No credits were used.": "Aucune caméra n'a été trouvée sur cet appareil. Aucun crédit n'a été utilisé.",
    "Another app is using the camera. Close it, then try again. No credits were used.": "Une autre appli utilise la caméra. Ferme-la, puis réessaie. Aucun crédit n'a été utilisé.",
    "The pose detector couldn't load. Check your internet connection, then try again. No credits were used.": "Le détecteur de postures n'a pas pu se charger. Vérifie ta connexion internet, puis réessaie. Aucun crédit n'a été utilisé.",
    "This browser can't use the camera here. Try Safari or Chrome. No credits were used.": "Ce navigateur ne peut pas utiliser la caméra ici. Essaie Safari ou Chrome. Aucun crédit n'a été utilisé.",
    "The camera couldn't start. Please try again. No credits were used.": "La caméra n'a pas pu démarrer. Réessaie. Aucun crédit n'a été utilisé.",
    "The pose detector couldn't load.": "Le détecteur de postures n'a pas pu se charger.",
    "Knee": "Genou",
    "Elbow": "Coude",
    "Shoulder": "Épaule",
    "Front knee": "Genou avant",
    "Back knee": "Genou arrière",
    "Arms": "Bras",
    "Legs": "Jambes",
    "Breathing": "Respiration",
    "Front shin": "Tibia avant",
    "A session with the camera coach": "Une séance avec le coach caméra",
    "AI feedback on your pose": "Un bilan IA de ta posture",
    "A flow created by AI": "Un flow créé par l'IA",
    "📷 Camera coach included in Premium.": "📷 Coach caméra compris dans Premium.",
    "The Alignment Check-up isn't open yet. No credits were used.": "Le bilan d'alignement n'est pas encore ouvert. Aucun crédit n'a été utilisé.",
    "Can't reach YogaVela's servers. Check your internet connection.": "Impossible de joindre les serveurs de YogaVela. Vérifie ta connexion internet.",
    "Log in to buy credits or Premium.": "Connecte-toi pour acheter des crédits ou Premium.",
    "You're offline. Payments need an internet connection.": "Tu es hors ligne. Les paiements ont besoin d'internet.",
    "The payment page couldn't open. Please try again.": "La page de paiement n'a pas pu s'ouvrir. Réessaie.",
    "Log in to cancel your subscription.": "Connecte-toi pour résilier ton abonnement.",
    "Your subscription": "Ton abonnement",
    "Terms and refunds": "Conditions et remboursements",
    "Restore purchases": "Restaurer les achats",
    "Looking for your purchases…": "Recherche de tes achats…",
    "Done. If you have an active subscription, it will appear in a few seconds.": "C'est fait. Si tu as un abonnement actif, il apparaîtra dans quelques secondes.",
    "Thank you!": "Merci !",
    "Payment cancelled": "Paiement annulé",
    "Your payment went through. Your credits or Premium will appear in a few seconds.": "Ton paiement est passé. Tes crédits ou Premium apparaîtront dans quelques secondes.",
    "No problem: nothing was charged.": "Pas de souci : rien n'a été payé.",
    "The library and the sessions stay free. Credits unlock the camera coach and the AI.": "La bibliothèque et les séances restent gratuites. Les crédits ouvrent le coach caméra et l'IA.",
    "Opening the store…": "Ouverture du magasin…",
    "Thank you! Your credits or Premium will appear in a few seconds.": "Merci ! Tes crédits ou Premium apparaîtront dans quelques secondes.",
    "Opening the secure payment page…": "Ouverture de la page de paiement sécurisée…",
    "Payments aren't open yet. YogaVela is in test mode: nothing is charged.": "Les paiements ne sont pas encore ouverts. YogaVela est en mode test : rien n'est payé.",
    "Thank you for being Premium!": "Merci d'être Premium !",
    "This subscription wasn't started in this app: you can manage it where you subscribed.": "Cet abonnement n'a pas été pris dans cette appli : tu peux le gérer là où tu t'es abonné.",
    "One payment a year.": "Un paiement par an.",
    "Your sessions couldn't be loaded.": "Tes séances n'ont pas pu être chargées.",
    "You are not logged in: these statistics belong to the guest profile.": "Tu n'es pas connecté·e : ces statistiques sont celles du profil invité.",
    "Log in (top right) to keep your own.": "Connecte-toi (en haut à droite) pour garder les tiennes.",
    "After your sessions, you felt:": "Après tes séances, tu t'es senti·e :",
    "🎉 Goal reached this month. Beautiful.": "🎉 Objectif du mois atteint. Bravo.",
    "Your data couldn't be downloaded": "Tes données n'ont pas pu être téléchargées",
    "← Back to log in": "← Retour à la connexion",
    "This permanently deletes your YogaVela account, your flows and your session history. It can't be undone.": "Cela supprime définitivement ton compte YogaVela, tes flows et l'historique de tes séances. C'est irréversible.",
    "Your data file is ready.": "Ton fichier de données est prêt.",
    "Your data file has been downloaded.": "Ton fichier de données a été téléchargé.",
    "Deleting your account…": "Suppression de ton compte…",
    "Done! Your flows and sessions are now in your account.": "C'est fait ! Tes flows et tes séances sont maintenant dans ton compte.",
    "You told us you're pregnant: check the precautions below and ask your doctor or midwife before trying this pose.": "Tu nous as dit être enceinte : lis les précautions ci-dessous et demande l'avis de ton médecin ou de ta sage-femme avant d'essayer cette posture.",
    "For experienced practitioners only. Learn it in person with a qualified teacher, never from an app alone, and stop at the first pain.": "Réservée aux pratiquants expérimentés. Apprends-la en personne avec un professeur qualifié, jamais avec une appli seule, et arrête-toi à la première douleur.",
    "How to do it": "Comment la faire",
    "Alignment points": "Points d'alignement",
    "Take care": "Précautions",
    "These tips don't replace the advice of a teacher or a doctor. Listen to your body.": "Ces conseils ne remplacent pas l'avis d'un professeur ou d'un médecin. Écoute ton corps.",
    "Practice with a qualified teacher. Warm up first and never force.": "Pratique avec un professeur qualifié. Échauffe-toi d'abord et ne force jamais.",
    "A good match for your practice profile": "Bien adapté à ton profil de pratique",
    "Delete this flow?": "Supprimer ce flow ?",
    "Keep it": "Le garder",
    "Your flow couldn't be deleted.": "Ton flow n'a pas pu être supprimé.",
    "You haven't created a flow yet. Pick your own poses, or let the AI help you.": "Tu n'as pas encore créé de flow. Choisis tes postures, ou laisse l'IA t'aider.",
    "Create my first flow": "Créer mon premier flow",
    "Your own flows couldn't be loaded.": "Tes flows n'ont pas pu être chargés.",
    "Edit flow": "Modifier le flow",
    "Save changes": "Enregistrer les changements",
    "You have an unsaved draft": "Tu as un brouillon non enregistré",
    "Replace it": "Le remplacer",
    "Keep my draft": "Garder mon brouillon",
    "Start fresh": "Repartir de zéro",
    "Discard your changes?": "Abandonner tes changements ?",
    "Discard this draft?": "Abandonner ce brouillon ?",
    "Your flow stays as it was before.": "Ton flow reste comme avant.",
    "The poses you picked will be lost.": "Les postures choisies seront perdues.",
    "Discard": "Abandonner",
    "Keep editing": "Continuer à modifier",
    "Undo": "Annuler",
    "Tap a salutation above to add all its poses.": "Touche une salutation ci-dessus pour ajouter toutes ses postures.",
    "No pose matches your search.": "Aucune posture ne correspond à ta recherche.",
    "No poses yet: pick some above or ask the AI.": "Pas encore de postures : choisis-en ci-dessus ou demande à l'IA.",
    "Give your flow a name.": "Donne un nom à ton flow.",
    "Your flow couldn't be saved.": "Ton flow n'a pas pu être enregistré.",
    "Created by you": "Créé par toi",
    "You're offline: save your changes when you're back online.": "Tu es hors ligne : enregistre tes changements quand tu retrouves le réseau.",
    "You're offline: you can delete this flow when you're back online.": "Tu es hors ligne : tu pourras supprimer ce flow quand tu retrouveras le réseau.",
    "The flows you created.": "Les flows que tu as créés.",
    "The best matches for your practice profile come first.": "Les plus adaptés à ton profil de pratique viennent en premier.",
    "Practise one pose": "Pratiquer une posture",
    "Rest": "Repos",
    "Syncing isn't set up on the server yet. Your history stays safe on this device.": "La synchronisation n'est pas encore prête sur le serveur. Ton historique reste en sécurité sur cet appareil.",
    "You're offline: we'll sync when you're back online.": "Tu es hors ligne : on synchronisera quand tu retrouveras le réseau.",
    "We couldn't sync your alignment history. It stays safe on this device.": "Nous n'avons pas pu synchroniser ton historique d'alignement. Il reste en sécurité sur cet appareil.",
    "Log in to sync your alignment history.": "Connecte-toi pour synchroniser ton historique d'alignement.",
    "A new version of YogaVela is available.": "Une nouvelle version de YogaVela est disponible.",
    "Reload": "Recharger",
    "YogaVela will update at the end of your session.": "YogaVela se mettra à jour à la fin de ta séance.",
    "Later": "Plus tard",
    "Log in to get AI feedback.": "Connecte-toi pour obtenir un bilan IA.",
    "You're offline: the AI needs an internet connection.": "Tu es hors ligne : l'IA a besoin d'internet.",
    "The AI is taking too long to answer. Please try again in a moment.": "L'IA met trop de temps à répondre. Réessaie dans un moment.",
    "What was sent to the AI": "Ce qui a été envoyé à l'IA",
    "✨ Your AI summary is included": "✨ Ton résumé IA est compris",
    "One personal summary of your whole check-up, at no extra cost. The AI reads your joint angles and scores: only numbers, never the video.": "Un résumé personnel de tout ton bilan, sans frais en plus. L'IA lit les angles de tes articulations et tes notes : seulement des nombres, jamais la vidéo.",
    "✨ Get my AI summary": "✨ Obtenir mon résumé IA",
    "The AI is reading your check-up…": "L'IA lit ton bilan…",
    "✨ Check my pose with AI": "✨ Vérifier ma posture avec l'IA",
    "✨ Turn on the camera first": "✨ Allume d'abord la caméra",
    "Hold still…": "Ne bouge plus…",
    // 28 décembre 2026 : le guide vocal d'Align et le décompte du bilan par IA
    "Take a few steps back so your whole body is in the picture.": "Recule de quelques pas pour que tout ton corps soit dans l'image.",
    "Move a little to your left.": "Décale-toi un peu vers ta gauche.",
    "Move a little to your right.": "Décale-toi un peu vers ta droite.",
    "Come a little closer.": "Rapproche-toi un peu.",
    "Get ready.": "Prépare-toi.",
    "Now hold the pose and breathe calmly.": "Maintenant, tiens la posture et respire calmement.",
    "Well done. Rest when you're ready.": "Bravo. Repose-toi quand tu veux.",
    "Get back on your mat and get into the pose. The check starts in 10 seconds.": "Retourne sur ton tapis et mets-toi dans la posture. Le bilan commence dans 10 secondes.",
    "Hold still for 8 seconds.": "Ne bouge plus pendant 8 secondes.",
    "Done. You can relax.": "C'est fini. Tu peux te relâcher.",
    "Get back on your mat and get into the pose.": "Retourne sur ton tapis et mets-toi dans la posture.",
    "Alignment Check-up": "Bilan d'alignement",
    "3 or 4 poses in a row, chosen for your level, then your recap.": "3 ou 4 postures à la suite, choisies pour ton niveau, puis ton récapitulatif.",
    "Start ›": "Commencer ›",
    "🎯 One pose": "🎯 Une posture",
    "🔁 Check-up": "🔁 Bilan",
    "🔁 Check-up · 3–4 poses": "🔁 Bilan · 3 ou 4 postures",
    "Alignment mode": "Mode d'alignement",
    "Measuring your angles. Keep breathing calmly.": "Mesure de tes angles. Continue de respirer calmement.",
    "I couldn't see you well enough. Step back so your whole body is in the picture, then try again.": "Je ne t'ai pas vu assez bien. Recule pour que tout ton corps soit dans l'image, puis réessaie.",
    "The AI is reading your angles…": "L'IA lit tes angles…",
    "Log in to create flows with AI.": "Connecte-toi pour créer des flows avec l'IA.",
    "Gentle 15 min to relax my lower back": "15 min douces pour détendre mon bas du dos",
    "Energizing morning flow": "Flow énergisant du matin",
    "Hips and hamstrings after running": "Hanches et ischio-jambiers après la course",
    "Calm evening flow to sleep better": "Flow calme du soir pour mieux dormir",
    "Describe the flow you'd like. The AI builds it from YogaVela's poses, with tips. You can still edit it before saving.": "Décris le flow que tu aimerais. L'IA le compose avec les postures de YogaVela, avec des conseils. Tu peux encore le modifier avant de l'enregistrer.",
    "Your wish": "Ton souhait",
    "Duration": "Durée",
    "Please don't share medical details. The AI isn't a doctor: if something hurts, stop and ask a health professional.": "Merci de ne pas donner de détails médicaux. L'IA n'est pas médecin : si quelque chose fait mal, arrête-toi et demande à un professionnel de santé.",
    "✨ Create my flow": "✨ Créer mon flow",
    "✨ Tips from the AI": "✨ Conseils de l'IA",
    "The AI is designing your flow…": "L'IA compose ton flow…",
    "Your flow is ready below: check it, edit it if you like, then save it.": "Ton flow est prêt ci-dessous : vérifie-le, modifie-le si tu veux, puis enregistre-le.",
    "Describe the session you'd like, and get a flow made for you, with tips. For example:": "Décris la séance que tu aimerais, et reçois un flow fait pour toi, avec des conseils. Par exemple :",
    "Create a free account": "Créer un compte gratuit",
    "Already have one?": "Tu en as déjà un ?",
    "Choose": "Choisir",
    "No usual issue: keep it up!": "Pas de point habituel : continue comme ça !",
    "A few more checks and we'll spot your tendencies.": "Encore quelques vérifications et on repérera tes tendances.",
    "Check again": "Vérifier à nouveau",
    "Last 12 weeks · checked with my phone camera": "12 dernières semaines · vérifié avec la caméra de mon téléphone",
    "My YogaVela alignment score": "Mon score d'alignement YogaVela",
    "Alignment score": "Score d'alignement",
    "Your score week by week, the last 12 weeks:": "Ton score semaine par semaine, sur les 12 dernières semaines :",
    "Your camera checks, pose by pose: scores, progress and your usual point to work on.": "Tes vérifications à la caméra, posture par posture : notes, progrès et ton point habituel à travailler.",
    "Only numbers are kept, never images, and the live tips adapt to them.": "Seuls des nombres sont gardés, jamais d'images, et les conseils en direct s'y adaptent.",
    "Off by default: your history stays on this device only.": "Éteint par défaut : ton historique reste seulement sur cet appareil.",
    "Stop saving it in your account?": "Ne plus l'enregistrer dans ton compte ?",
    "The copy in your account will be deleted. Your history stays on this device.": "La copie dans ton compte sera effacée. Ton historique reste sur cet appareil.",
    "Stop and delete the copy": "Arrêter et effacer la copie",
    "Saving your history in your account…": "Enregistrement de ton historique dans ton compte…",
    "Deleting the copy in your account…": "Effacement de la copie dans ton compte…",
    "Done: your alignment history is saved in your account.": "C'est fait : ton historique d'alignement est enregistré dans ton compte.",
    "Done: the copy in your account was deleted.": "C'est fait : la copie dans ton compte a été effacée.",
    "Delete your alignment history?": "Effacer ton historique d'alignement ?",
    "All your scores and usual points will be deleted, on this device and in your account. This can't be undone.": "Toutes tes notes et tes points habituels seront effacés, sur cet appareil et dans ton compte. C'est irréversible.",
    "Your alignment history was deleted.": "Ton historique d'alignement a été effacé.",
    "Wrong email or password.": "Email ou mot de passe incorrect.",
    "Confirm your email first: click the link we sent you, then log in.": "Confirme d'abord ton email : clique sur le lien que nous t'avons envoyé, puis connecte-toi.",
    "An account already uses this email: log in instead.": "Un compte utilise déjà cet email : connecte-toi plutôt.",
    "Too many attempts. Please wait a few minutes and try again.": "Trop de tentatives. Attends quelques minutes et réessaie.",
    "Something went wrong on our side. Please try again in a moment.": "Un problème est survenu de notre côté. Réessaie dans un moment.",
    "Enter a valid email address.": "Saisis une adresse email valide.",
    "Unknown sign-in service.": "Service de connexion inconnu.",
    "Log in first.": "Connecte-toi d'abord.",
    "You're offline: you can delete your account when you're back online.": "Tu es hors ligne : tu pourras supprimer ton compte quand tu retrouveras le réseau.",
    "🎉 Program complete. Well done!": "🎉 Programme terminé. Bravo !",
    "Start again": "Recommencer",
    "Done for today ✓ Come back tomorrow (or keep going if you like).": "Fini pour aujourd'hui ✓ Reviens demain (ou continue si tu veux).",
    "This browser can't show notifications. Try a recent Chrome, Edge, Firefox or Safari.": "Ce navigateur ne peut pas afficher de notifications. Essaie une version récente de Chrome, Edge, Firefox ou Safari.",
    "Reminders only work on the online version of YogaVela, not on localhost.": "Les rappels ne marchent que sur la version en ligne de YogaVela, pas en local.",
    "You can still look at the settings here.": "Tu peux quand même regarder les réglages ici.",
    "Reminders aren't available in this version of the app yet.": "Les rappels ne sont pas encore disponibles dans cette version de l'appli.",
    "Notifications are off for YogaVela. Turn them on in your phone's settings (Notifications → YogaVela), then come back here.": "Les notifications sont coupées pour YogaVela. Allume-les dans les réglages de ton téléphone (Notifications → YogaVela), puis reviens ici.",
    "Notifications are blocked for YogaVela. Allow them in your browser or phone settings, then come back here.": "Les notifications sont bloquées pour YogaVela. Autorise-les dans les réglages de ton navigateur ou de ton téléphone, puis reviens ici.",
    "Your reminder settings couldn't be saved.": "Tes réglages de rappel n'ont pas pu être enregistrés.",
    "Reminders couldn't be turned off.": "Les rappels n'ont pas pu être coupés.",
    "You're offline: try again when you're back online.": "Tu es hors ligne : réessaie quand tu retrouveras le réseau.",
    "Reminders stay off: notifications weren't allowed.": "Les rappels restent coupés : les notifications n'ont pas été autorisées.",
    "Daily reminder": "Rappel quotidien",
    "At your usual time, if you haven't practised yet.": "À ton heure habituelle, si tu n'as pas encore pratiqué.",
    "Keep my streak": "Garder ma série",
    "In the evening, when you're on a streak of 2 days or more.": "Le soir, quand tu as une série de 2 jours ou plus.",
    "Gentle return": "Retour en douceur",
    "After 3 days off, then more and more spaced out, and never more than 3.": "Après 3 jours sans pratique, puis de plus en plus espacés, et jamais plus de 3.",
    "Reminders are on for this device.": "Les rappels sont allumés sur cet appareil.",
    "Customize: time, days, quiet hours": "Personnaliser : heure, jours, heures calmes",
    "Auto (learns your usual time)": "Auto (apprend ton heure habituelle)",
    "Time": "Heure",
    "Quiet from": "Calme de",
    "Days": "Jours",
    "Save settings": "Enregistrer les réglages",
    "Choose at least one day.": "Choisis au moins un jour.",
    "Turn reminders off and on again on this device.": "Coupe puis rallume les rappels sur cet appareil.",
    "Saved. Your reminders follow these settings.": "Enregistré. Tes rappels suivent ces réglages.",
    "Send a test notification": "Envoyer une notification de test",
    "Sent! It should appear in a few seconds.": "Envoyée ! Elle devrait apparaître dans quelques secondes.",
    "Turn off": "Éteindre",
    "Reminders are off for this device.": "Les rappels sont coupés sur cet appareil.",
    "Nice practice! Want a gentle reminder tomorrow around this time?": "Belle pratique ! Tu veux un petit rappel demain vers cette heure-ci ?",
    "One a day at most, never at night, and never once you've practised.": "Un par jour au plus, jamais la nuit, et jamais quand tu as déjà pratiqué.",
    "Yes, remind me": "Oui, rappelle-moi",
    "Done! See you tomorrow on the mat. 🌿": "C'est fait ! À demain sur le tapis. 🌿",
    "You can change or turn off reminders on your Progress page.": "Tu peux changer ou couper les rappels sur ta page Progrès.",
    "Each session you finish is added as Mindful Minutes. YogaVela never reads your health data.": "Chaque séance terminée est ajoutée en minutes de pleine conscience. YogaVela ne lit jamais tes données de santé.",
    "Misty mountains": "Montagnes dans la brume",
    "Let your whole body rest.": "Laisse tout ton corps se reposer.",
    "Nothing to do. Just breathe.": "Rien à faire. Respire, simplement.",
    "Let the floor hold you.": "Laisse le sol te porter.",
    "Soft face, soft shoulders, soft belly.": "Visage détendu, épaules détendues, ventre détendu.",
    "No alignment tips for this pose yet: just enjoy it.": "Pas encore de conseils d'alignement pour cette posture : profite, simplement.",
    "Finish the session": "Terminer la séance",
    "Finish the session (→)": "Terminer la séance (→)",
    "Well done. Your practice is complete.": "Bravo. Ta pratique est terminée.",
    "Sessions shorter than a minute aren't added to your progress.": "Les séances de moins d'une minute ne sont pas ajoutées à tes progrès.",
    "You're offline: your session is saved on this device and will sync later.": "Tu es hors ligne : ta séance est gardée sur cet appareil et sera synchronisée plus tard.",
    "Thank you. Noted on your Progress page.": "Merci. C'est noté sur ta page Progrès.",
    "↻ Practice again": "↻ Pratiquer à nouveau",
    "See my progress →": "Voir mes progrès →",
    "This session": "Cette séance",
    "Custom breathing pace": "Rythme de respiration personnalisé",
    "Seconds per breath": "Secondes par respiration",
    "Use this pace": "Utiliser ce rythme",
    "How long one breath lasts (in and out). Slower is calmer; try it with the breathing circle.": "La durée d'une respiration (inspiration et expiration). Plus lent, c'est plus calme ; essaie avec le cercle de respiration.",
    "Relaxed": "Détendu",
    "Energised": "Plein d'énergie",
    "Tired": "Fatigué",
    "minute": "minute",
    "minutes": "minutes",
    "pose": "posture",
    "poses": "postures",
    "Whole body": "Tout le corps",
    "A new session made just for you": "Une nouvelle séance faite pour toi",
    "A brand-new session made for you in one tap: warm-up, salutations, standing and floor poses, then Savasana.": "Une séance toute neuve faite pour toi en un geste : échauffement, salutations, postures debout et au sol, puis Savasana.",
    "In Yin: a few long, quiet holds on the floor.": "En Yin : quelques longues tenues calmes au sol.",
    "On your iPhone: open Control Center, tap Screen Mirroring, then choose your TV (AirPlay). Turn your phone sideways.": "Sur ton iPhone : ouvre le centre de contrôle, touche Recopie de l'écran, puis choisis ta télé (AirPlay). Tourne ton téléphone à l'horizontale.",
    "On Android: swipe down twice, then tap Cast, Smart View or Screen Cast and choose your TV. Turn your phone sideways.": "Sur Android : balaie deux fois vers le bas, touche Caster, Smart View ou Diffuser l'écran et choisis ta télé. Tourne ton téléphone à l'horizontale.",
    "On a Mac: click Control Center, then Screen Mirroring, and choose your TV (AirPlay).": "Sur un Mac : clique sur le centre de contrôle, puis Recopie de l'écran, et choisis ta télé (AirPlay).",
    "In Chrome: menu ⋮, then Cast…, and choose your TV (Chromecast). Or connect your computer to the TV with an HDMI cable.": "Dans Chrome : menu ⋮, puis Caster…, et choisis ta télé (Chromecast). Ou branche ton ordinateur à la télé avec un câble HDMI.",
    "The TV view shows the figure and the pose in large. To see it on your TV, share your screen:": "La vue télé montre le personnage et la posture en grand. Pour la voir sur ta télé, partage ton écran :",
    "The voice and the sounds play on the TV too. To leave the TV view: “✕ Exit TV view” or the Esc key.": "La voix et les sons passent aussi sur la télé. Pour quitter la vue télé : « ✕ Quitter la vue télé » ou la touche Échap.",
    "Turn the voice on to use live coaching.": "Allume la voix pour utiliser le coaching en direct.",
    "Breathe in slowly. And breathe out.": "Inspire lentement. Et expire.",
    "Root": "Racine",
    "Sacral": "Sacré",
    "Solar plexus": "Plexus solaire",
    "Heart": "Cœur",
    "Throat": "Gorge",
    "Third eye": "Troisième œil",
    "Crown": "Couronne",
    // V42 : le bilan d'alignement et le guide « Comment poser le téléphone ».
    "Alignment Check-up": "Bilan d'alignement",
    "A few poses in a row, 30 seconds each, then your recap and an AI summary.": "Quelques postures à la suite, 30 secondes chacune, puis ton récapitulatif et un résumé IA.",
    "A few poses in a row, 30 seconds each, then your recap.": "Quelques postures à la suite, 30 secondes chacune, puis ton récapitulatif.",
    "With the areas you want to look after, there aren't enough poses for a check-up. You can still check one pose at a time.": "Avec les zones que tu veux ménager, il n'y a pas assez de postures pour un bilan. Tu peux quand même vérifier une posture à la fois.",
    "No practice profile yet: we start with beginner poses.": "Pas encore de profil de pratique : on commence par des postures pour débutants.",
    "Your usual point": "Ton point habituel",
    "📱 Put your phone in front of you, so it sees your whole body. You won't need to move it.": "📱 Pose ton téléphone devant toi, pour qu'il voie tout ton corps. Tu n'auras pas besoin de le bouger.",
    "📱 Put your phone to your side, so it sees your whole body in profile. You won't need to move it.": "📱 Pose ton téléphone sur le côté, pour qu'il voie tout ton corps de profil. Tu n'auras pas besoin de le bouger.",
    "Please allow the camera. The first time, the AI model takes a moment to load…": "Autorise la caméra. La première fois, le modèle d'IA met un moment à se charger…",
    "The timer is waiting for you: step back into the picture.": "Le chrono t'attend : reviens dans l'image.",
    "Step back so your whole body is in the picture.": "Recule pour que tout ton corps soit dans l'image.",
    "I can see you. Get into the pose…": "Je te vois. Installe-toi dans la posture…",
    "Switch sides…": "Change de côté…",
    "Keep breathing.": "Continue de respirer.",
    "Keep breathing": "Continue de respirer",
    "I can't see your whole body from the right side yet. Step back a little, or tap Start now.": "Je ne vois pas encore tout ton corps du bon côté. Recule un peu, ou touche Commencer maintenant.",
    "Switch sides.": "Change de côté.",
    "Face the camera": "Mets-toi face à la caméra",
    "Stay sideways to the camera": "Reste de profil par rapport à la caméra",
    "Hold. Fifteen seconds on each side": "Tiens. Quinze secondes de chaque côté",
    "Hold for thirty seconds": "Tiens trente secondes",
    "Hold": "Tiens",
    "Last pose": "Dernière posture",
    "Get ready": "Prépare-toi",
    "Stop the check-up?": "Arrêter le bilan ?",
    "You haven't finished a pose yet: you can start again on this page without using more credits.": "Tu n'as encore terminé aucune posture : tu peux recommencer sur cette page sans utiliser d'autres crédits.",
    "You'll see the recap of the poses you've done. A new check-up will use credits again.": "Tu verras le récapitulatif des postures faites. Un nouveau bilan utilisera à nouveau des crédits.",
    "Stop": "Arrêter",
    "Keep going": "Continuer",
    "Check-up stopped. You can start again on this page without using more credits.": "Bilan arrêté. Tu peux recommencer sur cette page sans utiliser d'autres crédits.",
    "I couldn't measure your poses well enough this time. Try more light, and step back a little.": "Je n'ai pas pu mesurer assez bien tes postures cette fois. Essaie avec plus de lumière, et recule un peu.",
    "🎉 All the points we checked were in the right range. Beautiful practice!": "🎉 Tous les points vérifiés étaient dans la bonne zone. Belle pratique !",
    "Not measured (skipped, or not seen well enough)": "Non mesurée (passée, ou pas assez bien vue)",
    "✓ Nicely aligned": "✓ Bien alignée",
    "🎯 Work on this first: ": "🎯 À travailler d'abord : ",
    "🎯 Work on this first:": "🎯 À travailler d'abord :",
    "3 poses": "3 postures",
    "4 poses": "4 postures",
    "↻ Other poses": "↻ Autres postures",
    "▶︎ Start my check-up": "▶︎ Commencer mon bilan",
    "▶ Start my check-up": "▶ Commencer mon bilan",
    "Check one pose instead": "Vérifier plutôt une seule posture",
    "Start now": "Commencer maintenant",
    "Skip pose": "Passer la posture",
    "Your recap": "Ton récapitulatif",
    "New check-up": "Nouveau bilan",
    "My alignment": "Mon alignement",
    "Number of poses": "Nombre de postures",
    "AI summary": "Résumé IA",
    "15 s each side": "15 s de chaque côté",
    "On the floor, against a wall": "Au sol, contre un mur",
    "Lean your phone against a wall or a water bottle, screen towards you.": "Appuie ton téléphone contre un mur ou une bouteille d'eau, l'écran vers toi.",
    "2 to 3 metres away": "À 2 ou 3 mètres",
    "That's 7 to 10 feet. Your whole body should fit, hands and feet included.": "Tout ton corps doit tenir dans l'image, mains et pieds compris.",
    "Light in front of you": "La lumière devant toi",
    "Avoid a bright window behind you.": "Évite une fenêtre lumineuse derrière toi.",
    "Turn your side to the phone": "Mets-toi de profil par rapport au téléphone",
    "Most poses are checked from the side. The app tells you when to face it instead.": "La plupart des postures se vérifient de profil. L'appli te dit quand te mettre de face.",
    "A phone leaning against a wall on the floor, 2 to 3 metres from a person whose whole body is in view, with the light behind the phone.": "Un téléphone appuyé contre un mur, au sol, à 2 ou 3 mètres d'une personne entièrement visible, avec la lumière derrière le téléphone.",
    "More tips ▾": "Plus de conseils ▾",
    "Less ▴": "Moins ▴",
    "🎯 Check alignment": "🎯 Vérifier l'alignement",
    "🎯 Check alignment with the camera": "🎯 Vérifier l'alignement à la caméra",
    "Choose this pose": "Choisir cette posture",
    "Start this flow": "Lancer ce flow",
    "Scroll left": "Défiler à gauche",
    "Scroll right": "Défiler à droite",
    "Add a whole sun salutation": "Ajouter toute une salutation au soleil",
    "My morning flow": "Mon flow du matin",
    "Right side": "Côté droit",
    "Left side": "Côté gauche",
    // Les respirations
    "Inhale": "Inspire",
    "Exhale": "Expire",
    "Arrive and breathe": "Installe-toi et respire",
    "Starting position": "Position de départ",
    "1 breath": "1 respiration",
    "Roll up slowly": "Déroule-toi lentement",
    "Walk to the front and stand": "Avance à l'avant du tapis et redresse-toi",
    "Stand up and breathe": "Redresse-toi et respire",
    "Rest, then change sides": "Repos, puis change de côté",
    "Lie down and let go": "Allonge-toi et relâche tout",
    "Vinyasa: exhale": "Vinyasa : expire",
    "Counter pose": "Contre-posture",
    "Get into the pose": "Mets-toi en place",
    // Practice
    "Breathe in, breathe out.": "Inspire, expire.",
    "Choose a flow": "Choisir un flow",
    "How many rounds": "Combien de tours",
    "1 round": "1 tour",
    "We couldn't find that flow: it may have been deleted, or saved in another account. Here's another one to practise.":
        "Ce flow est introuvable : il a peut-être été supprimé, ou enregistré dans un autre compte. En voici un autre à pratiquer.",
    "Side": "Profil",
    "Front": "Face",
    "View": "Vue",
    "Start": "Commencer",
    "Pause": "Pause",
    "Resume": "Reprendre",
    "▶︎ Resume": "▶︎ Reprendre",
    "↺ Restart": "↺ Recommencer",
    "🔊 Voice on": "🔊 Voix activée",
    "🔇 Voice off": "🔇 Voix coupée",
    "🎯 Live coaching on": "🎯 Coaching en direct activé",
    "🎯 Live coaching off": "🎯 Coaching en direct coupé",
    "🔕 Bell off": "🔕 Cloche coupée",
    "🔔 Bell on": "🔔 Cloche activée",
    "📺 TV view": "📺 Vue télé",
    // 28 décembre 2026 : le vrai deuxième écran (tv.html, ecran-tele.js)
    "🔗 Connect a TV": "🔗 Relier une télé",
    // 28 décembre 2026 : « Breathe » (respiration.html)
    "Breathe": "Respirer",
    "🌬️ Breathe": "🌬️ Respirer",
    "YogaVela: breathe": "YogaVela : respirer",
    "A few slow minutes of guided breathing, anywhere.": "Quelques minutes de respiration guidée, où tu veux.",
    "No mat needed: 1 to 10 minutes of guided breathing to calm down, focus or fall asleep.": "Pas besoin de tapis : 1 à 10 minutes de respiration guidée pour te calmer, te concentrer ou t'endormir.",
    "Breathe now": "Respirer maintenant",
    "Choose an exercise": "Choisis un exercice",
    "Exercise": "Exercice",
    "Duration": "Durée",
    "Calm breathing": "Respiration calme",
    "5 s in, 5 s out": "5 s inspire, 5 s expire",
    "An even, slow rhythm of six breaths a minute. A good start for anyone.": "Un rythme régulier et lent de six respirations par minute. Un bon début pour tout le monde.",
    "Longer exhale": "Expiration longue",
    "4 s in, 6 s out": "4 s inspire, 6 s expire",
    "Breathing out a little longer than you breathe in helps many people slow down.": "Expirer un peu plus longtemps qu'on inspire aide beaucoup de gens à ralentir.",
    "Box breathing": "Respiration carrée",
    "4 s in, hold 4, out 4, hold 4": "4 s inspire, retiens 4, expire 4, retiens 4",
    "Four equal sides, like a square. Helps you focus. Keep the holds soft, never strained.": "Quatre côtés égaux, comme un carré. Aide à te concentrer. Des rétentions douces, jamais forcées.",
    "4-7-8 for sleep": "4-7-8 pour dormir",
    "4 s in, hold 7, out 8": "4 s inspire, retiens 7, expire 8",
    "A slow rhythm for the evening. Start with a few rounds; if the hold feels long, shorten it.": "Un rythme lent pour le soir. Commence par quelques cycles ; si la rétention te paraît longue, raccourcis-la.",
    "Hold the breath": "Retiens ton souffle",
    "Ready": "Prêt",
    "Well done. Take a moment before you get up.": "Bravo. Prends un moment avant de te relever.",
    "Breathe through your nose if you can, without forcing. If you feel dizzy, go back to your normal breathing.": "Respire par le nez si tu peux, sans forcer. Si la tête te tourne, reprends ta respiration normale.",
    "🔗 TV connected · Disconnect": "🔗 Télé reliée · Déconnecter",
    "📺 Connect a TV": "📺 Relier une télé",
    "📺 TV screen": "📺 Écran télé",
    "Type below the 4-digit code shown on the TV.": "Tape ci-dessous le code à 4 chiffres affiché sur la télé.",
    "Place your phone 2 to 3 m away, facing you: it films, the TV shows the session in large and speaks.": "Pose ton téléphone à 2 ou 3 m, face à toi : il filme, la télé montre la séance en grand et parle.",
    "TV code": "Code de la télé",
    "Scan with your phone's camera": "Scanne avec l'appareil photo de ton téléphone",
    "or tap “🔗 Connect a TV” in Practice, Align or the Check-up, and type:": "ou touche « 🔗 Relier une télé » dans Pratique, Alignement ou le Bilan, et tape :",
    "QR code to connect your phone": "QR code pour relier ton téléphone",
    "Once connected, your phone remembers this screen: next time, it connects by itself. Signed in with the same account on both, even a new phone does.": "Une fois relié, ton téléphone se souvient de cet écran : la prochaine fois, il se relie tout seul. Avec le même compte connecté sur les deux, même un nouveau téléphone le fait.",
    "⬇️ Install YogaVela TV on this computer": "⬇️ Installer YogaVela TV sur cet ordinateur",
    "⬇️ Install YogaVela": "⬇️ Installer YogaVela",
    "Connecting to your TV…": "Connexion à ta télé…",
    "📺 Connected to your TV": "📺 Relié à ta télé",
    "📡 Cast to a TV": "📡 Caster sur une télé",
    "📡 Casting · Stop": "📡 Diffusion · Arrêter",
    "The Chromecast didn't answer. Try again, or use “🔗 Connect a TV”.": "Le Chromecast n'a pas répondu. Réessaie, ou utilise « 🔗 Relier une télé ».",
    "Only numbers are sent to the TV (the pose, your skeleton points, the tips): never the video.": "Seuls des chiffres partent vers la télé (la posture, les points de ton squelette, les conseils) : jamais la vidéo.",
    "Connect": "Relier",
    "Connecting…": "Connexion…",
    "Type the 4 digits shown on the TV.": "Tape les 4 chiffres affichés sur la télé.",
    "No internet connection: the TV link needs internet.": "Pas de connexion internet : la liaison avec la télé a besoin d'internet.",
    "No TV answered with this code. Check the 4 digits on the TV screen, and that the TV page is still open.": "Aucune télé n'a répondu à ce code. Vérifie les 4 chiffres sur l'écran de la télé, et que la page est toujours ouverte.",
    "The TV link isn't available right now. Check your internet connection and try again.": "La liaison avec la télé n'est pas disponible pour le moment. Vérifie ta connexion internet et réessaie.",
    "YogaVela on your TV": "YogaVela sur ta télé",
    "Your phone films you and gives the tips. This screen shows your session in large, and speaks.": "Ton téléphone te filme et donne les conseils. Cet écran montre ta séance en grand, et parle.",
    "Show my code": "Afficher mon code",
    "This also turns on the sound of this screen.": "Cela active aussi le son de cet écran.",
    "Connect your phone": "Relie ton téléphone",
    "On your phone, in Practice, Align or the Check-up, tap “🔗 Connect a TV” and type:": "Sur ton téléphone, dans Pratique, Alignement ou le Bilan, touche « 🔗 Relier une télé » et tape :",
    "Only numbers and text travel from your phone to this screen: never the video.": "Seuls des chiffres et du texte voyagent de ton téléphone vers cet écran : jamais la vidéo.",
    "New code": "Nouveau code",
    "No internet connection: this screen needs internet to connect to your phone.": "Pas de connexion internet : cet écran a besoin d'internet pour se relier à ton téléphone.",
    "The connection isn't available right now. Check the internet connection, then tap “New code”.": "La connexion n'est pas disponible pour le moment. Vérifie la connexion internet, puis touche « Nouveau code ».",
    "The phone is no longer connected. Type this new code on your phone to continue.": "Le téléphone n'est plus relié. Tape ce nouveau code sur ton téléphone pour continuer.",
    "Connected": "Relié",
    "Start your session on your phone": "Lance ta séance sur ton téléphone",
    "Choose your poses on your phone": "Choisis tes postures sur ton téléphone",
    "Check-up done": "Bilan terminé",
    "Paused": "En pause",
    "📺 TV view on": "📺 Vue télé activée",
    "✕ Exit TV view": "✕ Quitter la vue télé",
    "📺 Practise on your TV": "📺 Pratiquer sur ta télé",
    "⚙️ Session settings": "⚙️ Réglages de la séance",
    "Breathing & holds": "Respiration et tenues",
    "Quick breath (2.5 s)": "Respiration rapide (2,5 s)",
    "Calm breath (4 s)": "Respiration calme (4 s)",
    "Slow breath (5 s)": "Respiration lente (5 s)",
    "Ashtanga breath (8 s)": "Respiration Ashtanga (8 s)",
    "Custom…": "Personnalisé…",
    "Holds: as planned": "Tenues : comme prévu",
    "Longer holds on key poses": "Tenir plus longtemps les postures clés",
    "Deep stretches, hip openers and inversions last 1.5 times longer.":
        "Les étirements profonds, les ouvertures de hanches et les inversions durent 1,5 fois plus longtemps.",
    "Sound, voice & figure": "Son, voix et personnage",
    "No background sound": "Pas de fond sonore",
    "🌊 Ocean waves": "🌊 Vagues",
    "🌧️ Soft rain": "🌧️ Pluie douce",
    "🌙 Savasana: soft music": "🌙 Savasana : musique douce",
    "🌙 Savasana: guided + music": "🌙 Savasana : guidée + musique",
    "🌙 Savasana: silence": "🌙 Savasana : silence",
    "🧍 Figure: woman": "🧍 Personnage : femme",
    "🧍 Figure: man": "🧍 Personnage : homme",
    "💇 Hair: long": "💇 Cheveux : longs",
    "💇 Hair: ponytail": "💇 Cheveux : queue de cheval",
    "💇 Hair: bun": "💇 Cheveux : chignon",
    "💇 Hair: braid": "💇 Cheveux : tresse",
    "💇 Hair: bob": "💇 Cheveux : carré",
    "💇 Hair: short": "💇 Cheveux : courts",
    "Camera": "Caméra",
    "📷 Turn on camera": "📷 Allumer la caméra",
    "Turn on camera": "Allumer la caméra",
    "📷 Turn off camera": "📷 Éteindre la caméra",
    "Previous pose": "Posture précédente",
    "Previous pose (←)": "Posture précédente (←)",
    "Next pose": "Posture suivante",
    "Next pose (→)": "Posture suivante (→)",
    "Session options": "Options de la séance",
    "The voice corrects your pose during long holds, using the camera.":
        "La voix corrige ta posture pendant les longues tenues, grâce à la caméra.",
    "Breathing pace": "Rythme de respiration",
    "Breaths per pose": "Respirations par posture",
    "Background sound": "Fond sonore",
    "Voice": "Voix",
    "Figure": "Personnage",
    "Hair": "Cheveux",
    "Time left": "Temps restant",
    "Up next": "À suivre",
    "Well done!": "Bravo !",
    "How do you feel?": "Comment te sens-tu ?",
    "Practice again": "Pratiquer encore",
    "Back to flows": "Retour aux flows",
    "Turn on the camera to get alignment tips during your flow. The video stays on your device.":
        "Allume la caméra pour recevoir des conseils d'alignement pendant ton flow. La vidéo reste sur ton appareil.",
    // Alignment
    "Check your alignment": "Vérifie ton alignement",
    "Live tips from the camera. The video stays on your device.": "Des conseils en direct grâce à la caméra. La vidéo reste sur ton appareil.",
    "Pose to practise": "Posture à pratiquer",
    "Change pose": "Changer de posture",
    "🔁 Alignment Check-up": "🔁 Bilan d'alignement",
    "3 or 4 poses chosen for your level, 30 seconds each, then a recap with an AI summary.":
        "3 ou 4 postures choisies pour ton niveau, 30 secondes chacune, puis un récapitulatif avec un résumé par l'IA.",
    "The video stays on your device: it is never sent over the internet.":
        "La vidéo reste sur ton appareil : elle n'est jamais envoyée sur internet.",
    "✨ AI feedback": "✨ Bilan par l'IA",
    "AI feedback": "Bilan par l'IA",
    "Log in (top right) to get AI feedback on your pose.": "Connecte-toi (en haut à droite) pour obtenir le bilan de ta posture par l'IA.",
    "📱 How to place your phone": "📱 Comment poser ton téléphone",
    "Coach options": "Options du coach",
    "✓ Whole body in view": "✓ Tout le corps est visible",
    "Step back": "Recule",
    "Move left": "Va à gauche",
    "Move right": "Va à droite",
    "Come closer": "Rapproche-toi",
    "No one in view": "Personne dans l'image",
    "More light needed": "Il faut plus de lumière",
    // Progress
    "Your progress": "Tes progrès",
    "Your practice, day after day.": "Ta pratique, jour après jour.",
    "You are not logged in: these statistics belong to the guest profile. Log in (top right) to keep your own.":
        "Tu n'es pas connecté·e : ces statistiques sont celles du profil invité. Connecte-toi (en haut à droite) pour garder les tiennes.",
    "🎯 My alignment": "🎯 Mon alignement",
    "🔔 Reminders": "🔔 Rappels",
    "Welcome to your practice 🌿": "Bienvenue dans ta pratique 🌿",
    "▶︎ Start your first practice": "▶︎ Commencer ta première séance",
    "Start your first practice →": "Commencer ta première séance →",
    "Sessions": "Séances",
    "Minutes practised": "Minutes de pratique",
    "Day streak 🔥": "Jours d'affilée 🔥",
    "Different poses": "Postures différentes",
    "Your practice calendar": "Ton calendrier de pratique",
    "Less": "Moins",
    "More": "Plus",
    "This month": "Ce mois-ci",
    "Monthly goal": "Objectif du mois",
    "Badges": "Badges",
    "Last 7 days": "Les 7 derniers jours",
    "Your top poses": "Tes postures préférées",
    "No poses yet.": "Pas encore de postures.",
    "Recent sessions": "Séances récentes",
    "No sessions yet.": "Pas encore de séances.",
    "Delete my alignment history": "Effacer mon historique d'alignement",
    "Practice reminders": "Rappels de pratique",
    "Log in (top right) to turn on practice reminders.": "Connecte-toi (en haut à droite) pour activer les rappels de pratique.",
    "Turn on reminders": "Activer les rappels",
    "My alignment score": "Mon score d'alignement",
    "📤 Share my progress": "📤 Partager mes progrès",
    "First practice": "Première séance",
    "Finish your first session.": "Termine ta première séance.",
    "Complete 5 sessions.": "Fais 5 séances.",
    "Complete 10 sessions.": "Fais 10 séances.",
    "Complete 50 sessions.": "Fais 50 séances.",
    "3 days in a row": "3 jours d'affilée",
    "Practise 3 days in a row.": "Pratique 3 jours d'affilée.",
    "A full week": "Une semaine complète",
    "Practise 7 days in a row.": "Pratique 7 jours d'affilée.",
    "First hour": "Première heure",
    "Practise 60 minutes in total.": "Pratique 60 minutes en tout.",
    "Explorer": "Exploration",
    "Try 20 different poses.": "Essaie 20 postures différentes.",
    "Full session": "Séance complète",
    "Finish a session of 10 minutes or more.": "Termine une séance de 10 minutes ou plus.",
    "Early bird": "Lève-tôt",
    "Practise before 8 am.": "Pratique avant 8 h.",
    "Expand all": "Tout déplier",
    "Your calendar, streaks and badges will appear here after your first session. A good place to start:":
        "Ton calendrier, tes séries et tes badges apparaîtront ici après ta première séance. Pour bien commencer :",
    "Your camera checks, pose by pose: scores, progress and your usual point to work on. Only numbers are kept, never images, and the live tips adapt to them.":
        "Tes vérifications à la caméra, posture par posture : notes, progrès et ton point habituel à travailler. Seuls des chiffres sont gardés, jamais d'image, et les conseils en direct s'y adaptent.",
    "No camera checks yet. Turn on the camera in": "Pas encore de vérification à la caméra. Allume la caméra dans",
    "or during a Practice session: your scores will show up here.": "ou pendant une séance : tes notes apparaîtront ici.",
    "Save it in my account too (to find it on my other devices)": "L'enregistrer aussi dans mon compte (pour le retrouver sur mes autres appareils)",
    "Your history stays on this device. Log in to save it in your account too.": "Ton historique reste sur cet appareil. Connecte-toi pour l'enregistrer aussi dans ton compte.",
    "Turn them on and YogaVela picks the right moment: one a day at most, at your usual practice time, never at night, and never once you've practised.":
        "Active-les et YogaVela choisit le bon moment : un par jour au plus, à ton heure habituelle, jamais la nuit, et jamais si tu as déjà pratiqué.",
    "Hold the pose for 8 seconds. The AI reads your joint angles (only numbers, never the video) and gives you a short personal summary.":
        "Tiens la posture 8 secondes. L'IA lit les angles de tes articulations (des chiffres seulement, jamais la vidéo) et te donne un court bilan personnel.",
    "Tap a pose to add it, or hold and drag it to the right place in your flow. One-sided poses are added for both sides.":
        "Touche une posture pour l'ajouter, ou maintiens-la et glisse-la au bon endroit. Les postures d'un seul côté sont ajoutées des deux côtés.",
    "📷 The camera coach needs a free account: 7 days of Premium on us.": "📷 Le coach caméra demande un compte gratuit : 7 jours de Premium offerts.",
    "📷 Try the camera coach free for 60 seconds, no account needed.": "📷 Essaie le coach caméra gratuitement pendant 60 secondes, sans compte.",
    "That was your free camera try. Create a free account to keep going: 7 days of Premium on us.": "C'était ton essai gratuit de la caméra. Crée un compte gratuit pour continuer : 7 jours de Premium offerts.",
    // Les programmes (Today)
    "7 days toward your toes": "7 jours vers tes orteils",
    "A week of gentle forward folds for the back of the legs. No forcing: progress comes slowly.":
        "Une semaine de flexions avant douces pour l'arrière des jambes. Sans forcer : les progrès viennent doucement.",
    "Back care week": "Une semaine pour le dos",
    "Five calm sessions to move the spine in every direction. Stop if anything hurts.":
        "Cinq séances calmes pour bouger la colonne dans tous les sens. Arrête si quelque chose fait mal.",
    "Morning habit": "L'habitude du matin",
    "Seven short mornings to build a daily habit. The best time is the one you keep.":
        "Sept matins courts pour prendre une habitude. Le meilleur moment est celui qu'on garde.",
    "Calm evenings": "Des soirées calmes",
    "Five slow evening sessions to put the day down before bed. Dim the lights and take your time.":
        "Cinq séances lentes le soir pour poser la journée avant de dormir. Baisse la lumière et prends ton temps.",
    "Meet your hamstrings": "Fais connaissance avec tes ischios",
    "Hips help the fold": "Les hanches aident la flexion",
    "Move everything": "Tout bouger",
    "A little deeper, still gentle": "Un peu plus loin, toujours en douceur",
    "Care for your back": "Prendre soin de ton dos",
    "Long, quiet holds": "De longues tenues tranquilles",
    "Notice how far you've come": "Vois le chemin parcouru",
    "Gentle movement": "Bouger en douceur",
    "Release and rest": "Relâcher et se reposer",
    "Again, a little easier": "Encore, un peu plus facile",
    "Free hips, happy back": "Hanches libres, dos heureux",
    "Your back routine": "Ta routine pour le dos",
    "Three sun salutations": "Trois salutations au soleil",
    "A full wake-up": "Un réveil complet",
    "Back to the sun": "Retour au soleil",
    "Find your rhythm": "Trouve ton rythme",
    "Five salutations": "Cinq salutations",
    "Almost a habit": "Presque une habitude",
    "A stronger salutation": "Une salutation plus tonique",
    "Slow down before bed": "Ralentir avant de dormir",
    "Let go of the day's tension": "Lâcher les tensions de la journée",
    "Soft hips, slow breath": "Hanches souples, souffle lent",
    "Your evening ritual": "Ton rituel du soir",
    // Les thèmes des faits yoga
    "Breath": "Respiration", "Chakras": "Chakras", "History": "Histoire", "Philosophy": "Philosophie",
    "Sanskrit": "Sanskrit", "Styles": "Styles", "Symbols": "Symboles", "Tip": "Astuce",
    // Apple Santé
    "YogaVela never reads your health data.": "YogaVela ne lit jamais tes données de santé.",
    // Le choix de la langue
    "🌐 Français": "🌐 Français",
    "🌐 English": "🌐 English",
};

// Les phrases dites par la voix (sans le point final : voix-humaine.js coupe le texte en phrases).
const VOIX_FR = {
    "Inhale": "Inspire",
    "Exhale": "Expire",
    "Well done": "Bravo",
    "Your practice is complete": "Ta pratique est terminée",
    "You're in frame": "Tu es dans le cadre",
    "Switch sides": "Change de côté",
    "Check-up complete": "Bilan terminé",
    "Good, hold it there": "Bien, reste comme ça",
    "That's it, well done": "C'est ça, bravo",
    "Great, keep breathing": "Très bien, continue de respirer",
    "Step back so I can see you": "Recule pour que je te voie",
    "Breathe in slowly": "Inspire lentement",
    "And breathe out": "Et expire",
    "Let your arms rest a little away from your body, palms facing up": "Laisse tes bras reposer un peu écartés du corps, paumes vers le ciel",
    "Let your feet fall open": "Laisse tes pieds s'ouvrir",
    "Close your eyes": "Ferme les yeux",
    "Let your breath become natural, without controlling it": "Laisse ta respiration devenir naturelle, sans la contrôler",
    "Relax your feet, your ankles, and your legs": "Détends tes pieds, tes chevilles et tes jambes",
    "Let them feel heavy": "Laisse-les devenir lourdes",
    "Soften your belly": "Relâche ton ventre",
    "Let your back sink into the floor": "Laisse ton dos s'enfoncer dans le sol",
    "Relax your hands, your arms, and your shoulders": "Détends tes mains, tes bras et tes épaules",
    "Release your jaw": "Desserre la mâchoire",
    "Soften your eyes and your forehead": "Détends tes yeux et ton front",
    "Nothing to do now": "Plus rien à faire maintenant",
    "Simply rest, and notice the calm": "Repose-toi simplement, et observe le calme",
    "Slowly deepen your breath": "Approfondis lentement ta respiration",
    "Move your fingers and your toes": "Bouge les doigts et les orteils",
    "When you're ready, roll onto your side": "Quand tu es prêt·e, roule sur le côté",
    "Get into the pose": "Mets-toi en place",
};

// Le texte que la voix française dira, ou null s'il reste une phrase non traduite (la voix
// anglaise dit alors tout le texte : jamais deux langues dans une même annonce).
// nomsNeutres : les noms sanskrits, qui se disent tels quels dans les deux langues.
function texteVoixFr(texte, nomsNeutres = new Set()) {
    const phrases = String(texte || "").split(/(?<=[.!?])\s+(?=\S)/).map((p) => p.replace(/\s+/g, " ").trim().replace(/[.\s]+$/, "")).filter(Boolean);
    if (!phrases.length) return null;
    const traduites = [];
    for (const phrase of phrases) {
        if (Object.prototype.hasOwnProperty.call(VOIX_FR, phrase)) traduites.push(VOIX_FR[phrase]);
        else if (nomsNeutres.has(phrase)) traduites.push(phrase);
        else if (aUneTraductionFr(phrase)) traduites.push(traduireFr(phrase));
        // Version 43 : les textes des postures (descriptions, conseils) finissent par un point.
        else if (aUneTraductionFr(phrase + ".")) traduites.push(traduireFr(phrase + ".").replace(/[.\s]+$/, ""));
        else return null;
    }
    return traduites.join(". ") + ".";
}

// Les jours et les mois (calendrier de Progress, dates des séances).
const JOURS_FR = { Mon: "lun.", Tue: "mar.", Wed: "mer.", Thu: "jeu.", Fri: "ven.", Sat: "sam.", Sun: "dim." };
const MOIS_FR = { Jan: "janv.", Feb: "févr.", Mar: "mars", Apr: "avr.", May: "mai", Jun: "juin", Jul: "juil.",
    Aug: "août", Sep: "sept.", Oct: "oct.", Nov: "nov.", Dec: "déc." };

const pluriel = (n, un, plusieurs) => n + " " + (Number(n) > 1 ? plusieurs : un);
const majusculeFr = (texte) => texte.charAt(0).toUpperCase() + texte.slice(1);
const minusculeFr = (texte) => texte.charAt(0).toLowerCase() + texte.slice(1);
// « 30 December » → « 30 décembre » (les dates de credits.js sont écrites en anglais).
const MOIS_LONGS_FR = { January: "janvier", February: "février", March: "mars", April: "avril", May: "mai", June: "juin", July: "juillet", August: "août", September: "septembre", October: "octobre", November: "novembre", December: "décembre" };
const dateFr = (texte) => texte.replace(/\b(January|February|March|April|May|June|July|August|September|October|November|December)\b/, (mois) => MOIS_LONGS_FR[mois]);

// Une respiration d'étape : « Hold for 8 breaths, Right side · key pose ».
function traduireRespirationFr(texte) {
    const [debut, ...cle] = texte.split(" · ");
    const morceaux = debut.split(", ").map((morceau) => {
        let m;
        if ((m = morceau.match(/^(Hold|Rest) for (\d+) breaths$/))) return (m[1] === "Hold" ? "Tiens " : "Repos, ") + pluriel(m[2], "respiration", "respirations");
        if ((m = morceau.match(/^then (\d+) breaths$/))) return "puis " + pluriel(m[1], "respiration", "respirations");
        // V42 : les tenues Yin, en minutes (« Hold for 3 minutes », « Rest for 30 seconds »).
        if ((m = morceau.match(/^(Hold|Rest) for (\d+(?:\.\d+)?) (minutes?|seconds)$/))) {
            const nombre = m[2].replace(".", ",");
            return (m[1] === "Hold" ? "Tiens " : "Repos, ") + nombre + (m[3] === "seconds" ? " secondes" : nombre === "1" ? " minute" : " minutes");
        }
        if ((m = morceau.match(/^Repeat (\d+) times$/))) return "Répète " + m[1] + " fois";
        if ((m = morceau.match(/^Round (\d+) of (\d+)$/))) return "Tour " + m[1] + " sur " + m[2];
        if (morceau === "right leg forward") return "jambe droite devant";
        if (morceau === "left leg forward") return "jambe gauche devant";
        const exact = dictionnaireFr(morceau);
        return exact === undefined ? null : exact;
    });
    if (morceaux.some((m) => m === null)) return null;
    const suite = cle.map((c) => (c === "key pose" ? "posture clé" : null));
    if (suite.some((c) => c === null)) return null;
    return [morceaux.join(", "), ...suite].join(" · ");
}

// Les textes avec un nombre ou un nom : [modèle, traduction].
const QUALIFICATIFS_SANSKRIT_FR = {
    "variation": "variante", "Yin variation": "variante Yin", "quad stretch": "étirement de la cuisse", "low": "basse",
    "Yoga Mudra": "Yoga Mudra", "knees lifted": "genoux levés", "open hip": "hanche ouverte", "forward fold": "penché en avant",
    "full": "complète", "seated arms": "bras, assis", "preparation": "préparation", "cactus arms": "bras en cactus",
    "on tiptoes": "sur la pointe des pieds", "toes tucked": "orteils retournés", "forearm variation": "variante sur l'avant-bras",
    "leg lifted": "jambe levée",
};

// La raison de la séance conseillée de Today (accueil-regles.js : « For a, b. »)
const RAISONS_SEANCE_FR = {
    "more flexibility": "plus de souplesse",
    "relaxation and better sleep": "te détendre et mieux dormir",
    "more energy": "plus d'énergie",
    "strength and balance": "la force et l'équilibre",
    "a happier back": "un dos plus heureux",
    "a good start to the day": "bien commencer la journée",
    "a calm end to the day": "finir la journée en douceur",
};

const MODELES_FR = [
    [/^For ((?:more flexibility|relaxation and better sleep|more energy|strength and balance|a happier back|a good start to the day|a calm end to the day)(?:, )?)+\.$/,
        (m) => "Pour " + m[0].slice(4, -1).split(", ").map((r) => RAISONS_SEANCE_FR[r]).join(", ") + "."],
    [/^(.+) · (Right side|Left side)$/, (m) => traduireFr(m[1]) + " · " + TRADUCTIONS_FR[m[2]]],
    // V42 (revue) : les noms des cartes lus par le lecteur d'écran.
    [/^(.+?)((?:, expert|, high risk)*): (see details|choose this pose)$/, (m) => traduireFr(m[1]) +
        m[2].replace(", expert", ", experte").replace(", high risk", ", risque élevé") + (m[3] === "see details" ? " : voir la fiche" : " : choisir cette posture")],
    [/^(.+?), (Beginner|Intermediate|Advanced) \((easier|more challenging)\)((?:, expert|, high risk)*)$/, (m) => traduireFr(m[1]) + ", " +
        TRADUCTIONS_FR[m[2]].toLowerCase() + " (" + (m[3] === "easier" ? "plus facile" : "plus difficile") + ")" +
        m[4].replace(", expert", ", experte").replace(", high risk", ", risque élevé")],
    // Les précisions entre parenthèses de quelques noms sanskrits.
    [/^(.+) \(([^()]+)\)$/, (m) => QUALIFICATIFS_SANSKRIT_FR[m[2]] ? traduireFr(m[1]) + " (" + QUALIFICATIFS_SANSKRIT_FR[m[2]] + ")" : null],
    [/^(.+) in Sirsasana$/, (m) => m[1] + " en Sirsasana"],
    [/^(\d+) poses, with tips and easier variations\.$/, (m) => m[1] + " postures, avec des conseils et des variantes plus faciles."],
    [/^All the poses and guided flows\. A free account adds (\d+) days of Premium, then (\d+) credits for the camera coach and the AI\.$/,
        (m) => "Toutes les postures et les flows guidés. Un compte gratuit offre " + m[1] + " jours de Premium, puis " + m[2] + " crédits pour le coach caméra et l'IA."],
    [/^📅 (.+) · Day (\d+) of (\d+)$/, (m) => "📅 " + traduireFr(m[1]) + " · Jour " + m[2] + " sur " + m[3]],
    [/^📅 (.+) · (\d+) of (\d+) days done ✓$/, (m) => "📅 " + traduireFr(m[1]) + " · " + m[2] + " jours sur " + m[3] + " faits ✓"],
    [/^📅 (.+) · complete 🎉$/, (m) => "📅 " + traduireFr(m[1]) + " · terminé 🎉"],
    [/^Your program: (.+) · (.+)\. Show it\.$/, (m) => "Ton programme : " + traduireFr("📅 " + m[1] + " · " + m[2]).slice(3) + ". L'afficher."],
    [/^Week (\d+)$/, (m) => "Semaine " + m[1]],
    [/^(\d+) sessions a week, (.+) each, chosen from your answers\. Go at your own pace\.$/,
        (m) => m[1] + " séances par semaine, " + m[2] + " chacune, choisies d'après tes réponses. Avance à ton rythme."],
    [/^(.+): see details$/, (m) => traduireFr(m[1]) + " : voir la fiche"],
    // « Add Goddess Pose (Utkata Konasana) » : on traduit le nom, le sanskrit reste.
    [/^Add (.+)$/, (m) => "Ajouter " + (traduireFr(m[1]) !== m[1] ? traduireFr(m[1]) : m[1].replace(/^(.+?) \(/, (tout, nom) => traduireFr(nom) + " ("))],
    [/^\+ Add (.+)$/, (m) => "+ Ajouter " + traduireFr(m[1])],
    [/^Hide the poses of (.+)$/, (m) => "Masquer les postures de " + traduireFr(m[1])],
    // V42 : le bilan d'alignement (circuit.js).
    [/^Pose (\d+) of (\d+)$/, (m) => "Posture " + m[1] + " sur " + m[2]],
    // V42 (revue) : les compteurs de la bienvenue et du questionnaire.
    [/^Welcome · (\d+) of (\d+)$/, (m) => "Bienvenue · " + m[1] + " sur " + m[2]],
    [/^Question (\d+) of (\d+)$/, (m) => "Question " + m[1] + " sur " + m[2]],
    [/^Then: (.+)$/, (m) => "Ensuite : " + traduireFr(m[1])],
    [/^On your TV or computer, open the browser and go to (.+)$/, (m) => "Sur ta télé ou ton ordinateur, ouvre le navigateur et va sur " + m[1]],
    [/^Code (\d{4})$/, (m) => "Code " + m[1]],
    [/^Signed in as (.+): your phone connects by itself when you open Practice, Align or the Check-up with the same account\.$/,
        (m) => "Connecté·e en tant que " + m[1] + " : ton téléphone se relie tout seul quand tu ouvres Pratique, Alignement ou le Bilan avec le même compte."],
    [/^Next: (.+)$/, (m) => "Ensuite : " + traduireFr(m[1])],
    [/^(\d+) rounds · (\d+:\d\d)$/, (m) => m[1] + " cycles · " + m[2]],
    [/^Round (\d+) of (\d+) · (\d+:\d\d) left$/, (m) => "Cycle " + m[1] + " sur " + m[2] + " · reste " + m[3]],
    [/^(\d+:\d\d) left$/, (m) => "reste " + m[1]],
    [/^(\d+) min$/, (m) => m[1] + " min"],
    [/^Saved in your progress: (\d+) min of breathing\.$/, (m) => "Enregistré dans tes progrès : " + m[1] + " min de respiration."],
    [/^(First|Next|Last) pose: (.+)$/, (m) => ({ First: "Première", Next: "Posture suivante", Last: "Dernière" })[m[1]] + (m[1] === "Next" ? " : " : " posture : ") + traduireFr(m[2])],
    [/^Alignment (\d+)%$/, (m) => "Alignement " + m[1] + " %"],
    [/^Average alignment: (\d+)%$/, (m) => "Alignement moyen : " + m[1] + " %"],
    [/^Last time: (\d+)%$/, (m) => "La dernière fois : " + m[1] + " %"],
    [/^Chosen for your level: (Beginner|Intermediate|Advanced)\.(.*)$/, (m) => "Choisies pour ton niveau : " + TRADUCTIONS_FR[m[1]].toLowerCase() + "." +
        m[2].replace(" Your usual points are included.", " Tes points habituels sont inclus.").replace(" The areas you want to look after are respected.", " Les zones que tu veux ménager sont respectées.")],
    [/^No practice profile yet: we start with beginner poses\.(.+)$/, (m) => TRADUCTIONS_FR["No practice profile yet: we start with beginner poses."] +
        m[1].replace(" Your usual points are included.", " Tes points habituels sont inclus.").replace(" The areas you want to look after are respected.", " Les zones que tu veux ménager sont respectées.")],
    [/^One thing to work on, in (.+?): (.+)$/, (m) => "Un point à travailler, dans " + traduireFr(m[1]) + " : " + traduireFr(m[2])],
    // V42 : la fiche d'une posture et le titre d'une séance « Surprise me ».
    [/^Usually held for (\d+) breaths( on each side)?\.$/, (m) => "Tenue en général " + pluriel(m[1], "respiration", "respirations") + (m[2] ? " de chaque côté." : ".")],
    [/^Usually repeated (\d+) times, one movement per breath\.$/, (m) => "Répétée en général " + m[1] + " fois, un mouvement par respiration."],
    [/^Usually a transition: one breath\.$/, () => "En général une transition : une respiration."],
    [/^Targeted areas?: (.+)$/, (m) => {
        const noms = { spine: "colonne", hips: "hanches", hamstrings: "ischio-jambiers", shoulders: "épaules", wrists: "poignets", knees: "genoux", core: "sangle abdominale", neck: "nuque" };
        const zones = m[1].split(", ");
        return zones.every((z) => noms[z]) ? (zones.length > 1 ? "Zones travaillées : " : "Zone travaillée : ") + zones.map((z) => noms[z]).join(", ") : null;
    }],
    [/^(🎲 )?Surprise: (\d+)-min (Vinyasa|Hatha|Yin)( · (.+))?$/, (m) => {
        const zones = { "Whole body": "Tout le corps", Hips: "Hanches", Hamstrings: "Ischio-jambiers", Back: "Dos", Shoulders: "Épaules", Core: "Sangle abdominale" };
        return (m[1] || "") + "Surprise : " + m[3] + " de " + m[2] + " min" + (m[5] ? " · " + (zones[m[5]] || traduireFr(m[5])) : "");
    }],
    // V42 : les phrases avec un nombre ou un nom trouvées pendant la grande vérification.
    [/^Your streak: (\d+) days? 🔥 Keep it going today\.$/, (m) => "Ta série : " + pluriel(m[1], "jour", "jours") + " 🔥 Continue aujourd'hui."],
    [/^Your flow: (\d+) poses?(.*)$/, (m) => "Ton flow : " + pluriel(m[1], "posture", "postures") + traduireFr(m[2])],
    [/^Starting level: (Beginner|Intermediate|Advanced)\. It's only a starting point: Today also follows what you actually practise, and every flow stays open to you\.$/,
        (m) => "Niveau de départ : " + TRADUCTIONS_FR[m[1]].toLowerCase() + ". Ce n'est qu'un point de départ : Aujourd'hui suit aussi ce que tu pratiques vraiment, et tous les flows te restent ouverts."],
    [/^You asked to go easy on your (.+?): read the precautions, go gently(, or try an easier variation below)?\.$/, (m) => {
        const noms = { knees: "genoux", "lower back": "bas du dos", wrists: "poignets", neck: "nuque", pregnancy: "grossesse" };
        return "Tu as demandé à ménager : " + m[1].split(" and ").map((n) => noms[n] || n).join(" et ") + ". Lis les précautions, vas-y doucement" +
            (m[2] ? ", ou essaie une variante plus facile ci-dessous." : ".");
    }],
    [/^⚠️ High risk: (.+?) Skip it unless a teacher has taught it to you\.$/, (m) => "⚠️ Risque élevé : " +
        m[1].split(/(?<=\.) /).map((phrase) => traduireFr(phrase)).join(" ") + " Passe-la si un professeur ne te l'a pas apprise."],
    [/^Your usual point: (.+?) \((\d+) of your last (\d+)\)$/, (m) => "Ton point habituel : " + minusculeFr(traduireFr(majusculeFr(m[1]))) + " (" + m[2] + " sur tes " + m[3] + " dernières)"],
    [/^Your usual point: (.+?)\.?$/, (m) => "Ton point habituel : " + minusculeFr(traduireFr(majusculeFr(m[1]))) + "."],
    [/^🎯 Your usual point in (.+?): (.+) \((\d+) of your last (\d+) checks\)\.$/, (m) => "🎯 Ton point habituel dans " + traduireFr(m[1]) + " : " +
        minusculeFr(traduireFr(majusculeFr(m[2]))) + " (" + m[3] + " de tes " + m[4] + " dernières vérifications)."],
    [/^The average of your scores over the last 14 days, pose by pose \((\d+) poses?\)\.$/, (m) => "La moyenne de tes notes sur les 14 derniers jours, posture par posture (" + pluriel(m[1], "posture", "postures") + ")."],
    [/^Auto: recommended for this flow \((.+) s\)$/, (m) => "Auto : conseillé pour ce flow (" + m[1] + " s)"],
    [/^Warm up before (.+): start with gentler poses\.$/, (m) => "Échauffe-toi avant " + traduireFr(m[1]) + " : commence par des postures plus douces."],
    [/^Your flow is for beginners but has advanced poses: (.+)\.$/, (m) => "Ton flow est pour débutants mais contient des postures avancées : " + m[1].split(", ").map((n) => traduireFr(n)).join(", ") + "."],
    [/^⚠️ Expert pose · (.+)$/, (m) => "⚠️ Posture experte · " + traduireFr(m[1])],
    [/^After you tap, you have (\d+) seconds to get back on your mat, then hold the pose for (\d+) seconds\. The AI reads your joint angles \(only numbers, never the video\) and gives you a short personal summary\.$/, (m) => "Après le clic, tu as " + m[1] + " secondes pour retourner sur ton tapis, puis tu tiens la posture " + m[2] + " secondes. L'IA lit les angles de tes articulations (seulement des nombres, jamais la vidéo) et te donne un court résumé personnel."],
    [/^Get ready… (\d+) s$/, (m) => "Prépare-toi… " + m[1] + " s"],
    [/^Hold still… (\d+) s$/, (m) => "Ne bouge plus… " + m[1] + " s"],
    [/^Hold the pose for (\d+) seconds\. The AI reads your joint angles \(only numbers, never the video\) and gives you a short personal summary\.$/, (m) => "Tiens la posture " + m[1] + " secondes. L'IA lit les angles de tes articulations (seulement des nombres, jamais la vidéo) et te donne un court résumé personnel."],
    [/^€(\d+[.,]\d+) \/ (year|month)$/, (m) => m[1].replace(".", ",") + " € / " + (m[2] === "year" ? "an" : "mois")],
    [/^(Instagram|TikTok|YouTube|Facebook|Pinterest|X), (@.+) \(opens in a new tab\)$/, (m) => m[1] + ", " + m[2] + " (s'ouvre dans un nouvel onglet)"],
    [/^🎯 Your usual point here: (.+) \((\d+) of your last (\d+) checks\)\.(.*)$/, (m) =>
        "🎯 Ton point habituel ici : " + minusculeFr(traduireFr(majusculeFr(m[1]))) + " (" + m[2] + " de tes " + m[3] + " dernières vérifications)." + traduireFr(m[4])],
    [/^🎯 (\d+) earlier checks? of this pose(, last score (\d+)%)?\.(.*)$/, (m) =>
        "🎯 " + pluriel(m[1], "vérification précédente", "vérifications précédentes") + " de cette posture" + (m[2] ? ", dernière note " + m[3] + " %" : "") + "." + traduireFr(m[4])],
    [/^Level: (beginner|intermediate|advanced)\.$/, (m) => "Niveau : " + { beginner: "débutant", intermediate: "intermédiaire", advanced: "avancé" }[m[1]] + "."],
    [/^Tips adapted to your level: (Beginner|Intermediate|Advanced)\.$/, (m) => "Conseils adaptés à ton niveau : " + TRADUCTIONS_FR[m[1]].toLowerCase() + "."],
    [/^📷 Camera coach included in your free trial \((.+)\)\.$/, (m) => "📷 Coach caméra compris dans ton essai gratuit (" + traduireFr(m[1]) + ")."],
    [/^Create a free account to try the camera coach: (\d+) days of Premium are on us\.$/, (m) => "Crée un compte gratuit pour essayer le coach caméra : " + m[1] + " jours de Premium offerts."],
    [/^Create a free account: (\d+) days of Premium are on us, no card needed: the camera coach and the AI, unlimited\.$/, (m) => "Crée un compte gratuit : " + m[1] + " jours de Premium offerts, sans carte : le coach caméra et l'IA, en illimité."],
    [/^You're on your free Premium trial: (.+)\.$/, (m) => "Tu profites de ton essai gratuit de Premium : " + traduireFr(m[1]) + "."],
    [/^(\d+) days left$/, (m) => "encore " + m[1] + " jours"],
    [/^last day$/, () => "dernier jour"],
    [/^Everything is unlimited until (.+)\. Nothing is charged when it ends: you simply go back to credits\. To keep everything unlimited:$/, (m) => "Tout est illimité jusqu'au " + dateFr(m[1]) + ". Rien n'est payé à la fin : tu repasses simplement aux crédits. Pour garder tout en illimité :"],
    [/^You're Premium until (.+): the camera coach and the AI are unlimited\.$/, (m) => "Tu es Premium jusqu'au " + dateFr(m[1]) + " : le coach caméra et l'IA sont illimités."],
    [/^Cancelling stops the renewal: Premium stays active until (.+)\.$/, (m) => "Résilier arrête le renouvellement : Premium reste actif jusqu'au " + dateFr(m[1]) + "."],
    [/^Camera session: (\d+) credits · Alignment Check-up: (\d+) credits · AI feedback: (\d+) credits · AI flow: (\d+) credits$/, (m) => "Séance caméra : " + m[1] + " crédits · Bilan d'alignement : " + m[2] + " crédits · Bilan IA : " + m[3] + " crédits · Flow IA : " + m[4] + " crédits"],
    [/^Your alignment score today: (\d+)\.$/, (m) => "Ton score d'alignement aujourd'hui : " + m[1] + "."],
    [/^(\d+) (a month ago|at your first checks), (\d+) today( \((?:[+-]?\d+|steady)\))\.$/, (m) => m[1] + (m[2] === "a month ago" ? " il y a un mois, " : " à tes premières vérifications, ") + m[3] + " aujourd'hui" + m[4].replace("steady", "stable") + "."],
    [/^Favourite flow: (.+)$/, (m) => "Flow préféré : " + traduireFr(m[1])],
    [/^New badge: (.+)$/, (m) => "Nouveau badge : " + traduireFr(m[1])],
    [/^🎉 You finished the program “(.+)”!$/, (m) => "🎉 Tu as terminé le programme « " + traduireFr(m[1]) + " » !"],
    [/^Continue with (Google|Apple)$/, (m) => "Continuer avec " + m[1]],
    [/^Auto \(now around (.+)\)$/, (m) => "Auto (en ce moment vers " + m[1] + ")"],
    [/^Your password needs at least (\d+) characters\.$/, (m) => "Ton mot de passe doit avoir au moins " + m[1] + " caractères."],
    [/^Choose a longer password \(at least (\d+) characters\)\.$/, (m) => "Choisis un mot de passe plus long (au moins " + m[1] + " caractères)."],
    [/^A longer session made of (\d+) flows in a row\.$/, (m) => "Une séance plus longue, faite de " + m[1] + " flows à la suite."],
    [/^Your session couldn't be saved\. (.+)$/, (m) => "Ta séance n'a pas pu être enregistrée. " + traduireFr(m[1])],
    [/^Your flow couldn't be (saved|deleted)\. (.+)$/, (m) => "Ton flow n'a pas pu être " + (m[1] === "saved" ? "enregistré" : "supprimé") + ". " + traduireFr(m[2])],
    [/^Breaths for (.+)$/, (m) => "Respirations pour " + traduireFr(m[1])],
    [/^Make my own version of (.+)$/, (m) => "Faire ma version de " + traduireFr(m[1])],
    [/^Showing results for “(.+)” · (.+)$/, (m) => "Résultats pour « " + m[1] + " » · " + traduireFr(m[2])],
    [/^Practice calendar: (\d+) days with practice$/, (m) => "Calendrier de pratique : " + pluriel(m[1], "jour", "jours") + " de pratique"],
    [/^Almost done! We sent a confirmation link to (.+?)\. (.+)$/, (m) => "Presque fini ! Nous avons envoyé un lien de confirmation à " + m[1] + ". " + traduireFr(m[2])],
    [/^(.+) ⓘ$/, (m) => (aUneTraductionFr(m[1]) ? traduireFr(m[1]) + " ⓘ" : null)],
    [/^↕ (\d+) variations?$/, (m) => "↕ " + pluriel(m[1], "variante", "variantes")],
    [/^With a teacher only\.( Start with: (.+)\.)?$/, (m) => "Avec un professeur seulement." + (m[2] ? " Commence par : " + m[2].split(", ").map(traduireFr).join(", ") + "." : "")],
    [/^Show the poses of (.+)$/, (m) => "Voir les postures de " + traduireFr(m[1])],
    // V42 : « Hamstring Release · 16 min », « Sun Salutation A × 3 · 2 min » (programmes).
    [/^(.+?)( × \d+)? · (\d+) min$/, (m) => (aUneTraductionFr(m[1]) ? traduireFr(m[1]) + (m[2] || "") + " · " + m[3] + " min" : null)],
    // « Advanced · ⚠️ Expert · ⚠️ High risk » : chaque morceau se traduit seul.
    [/^(Beginner|Intermediate|Advanced)( · .+)$/, (m) => [m[1], ...m[2].split(" · ").slice(1)].map(traduireFr).join(" · ")],
    [/^Play (.+)$/, (m) => "Lancer " + traduireFr(m[1])],
    [/^Make my own version of (.+)$/, (m) => "Créer ma version de " + m[1]],
    [/^Hello (.+) 👋$/, (m) => "Bonjour " + m[1] + " 👋"],
    [/^Today's yoga fact · (.+)$/, (m) => "Le fait yoga du jour · " + traduireFr(m[1])],
    [/^· (.+)$/, (m) => (aUneTraductionFr(m[1]) ? "· " + traduireFr(m[1]) : null)],
    [/^⏱︎ (\d+) min · (\d+) steps?$/, (m) => "⏱︎ " + m[1] + " min · " + pluriel(m[2], "étape", "étapes")],
    [/^⏱︎ (\d+) min · (.+)$/, (m) => "⏱︎ " + m[1] + " min · " + traduireFr(m[2])],
    [/^(\d+) min · (Beginner|Intermediate|Advanced)$/, (m) => m[1] + " min · " + TRADUCTIONS_FR[m[2]]],
    [/^\+ (\d+) steps?$/, (m) => "+ " + pluriel(m[1], "étape", "étapes")],
    [/^Step (\d+) of (\d+) · (.+) · (.+) left$/, (m) => "Étape " + m[1] + " sur " + m[2] + " · " + m[3] + " · reste " + m[4]],
    [/^(\d+) of (\d+) poses$/, (m) => m[1] + " postures sur " + m[2]],
    [/^(\d+) of (\d+) days done$/, (m) => m[1] + " jour" + (m[1] > 1 ? "s" : "") + " fait" + (m[1] > 1 ? "s" : "") + " sur " + m[2]],
    [/^All \((\d+)\)$/, (m) => "Tous (" + m[1] + ")"],
    [/^Your flows \((\d+)\)$/, (m) => "Tes flows (" + m[1] + ")"],
    [/^Recommended flows \((\d+)\)$/, (m) => "Flows conseillés (" + m[1] + ")"],
    [/^Traditional flows \((\d+)\)$/, (m) => "Flows traditionnels (" + m[1] + ")"],
    [/^Yin flows \((\d+)\)$/, (m) => "Flows Yin (" + m[1] + ")"],
    // V42 : le bandeau du style dans la fenêtre de création (flow.js).
    [/^(🌊|🪷|🌙) This flow is (Vinyasa|Hatha|Yin)\. (.+?\.) (For .+)$/, (m) => {
        const suites = {
            "For Hatha, hold more poses for 5 breaths or more.": "Pour du Hatha, tiens plus de postures 5 respirations ou plus.",
            "For Hatha, hold the poses for 5 to 10 breaths.": "Pour du Hatha, tiens les postures de 5 à 10 respirations.",
            "For Vinyasa, link more poses with 1 or 2 breaths. For Yin, hold floor poses for 20 breaths or more.":
                "Pour du Vinyasa, enchaîne plus de postures en 1 ou 2 respirations. Pour du Yin, tiens les postures au sol 20 respirations ou plus.",
        };
        return TRADUCTIONS_FR[m[3]] && suites[m[4]] ? m[1] + " Ce flow est du " + m[2] + ". " + TRADUCTIONS_FR[m[3]] + " " + suites[m[4]] : null;
    }],
    [/^(\d+) rounds$/, (m) => m[1] + " tours"],
    [/^Holds: (\d+) breaths$/, (m) => "Tenues : " + m[1] + " respirations"],
    [/^Custom: (.+)$/, (m) => "Personnalisé : " + m[1].replace(".", ",")],
    [/^Auto: (Vinyasa|Hatha|Yin) breath \((.+)\)$/, (m) => "Auto : respiration " + m[1] + " (" + m[2].replace(".", ",") + ")"],
    [/^Breath: (.+)$/, (m) => "Respiration : " + m[1].replace(".", ",")],
    [/^(Day|Jour) (\d+): (.+)$/, (m) => "Jour " + m[2] + " : " + traduireFr(m[3])],
    [/^(\d+) sessions$/, (m) => m[1] + " séances"],
    [/^(\d+) min$/, (m) => m[1] + " min"],
    [/^of your (\d+)-minute goal$/, (m) => "de ton objectif de " + m[1] + " minutes"],
    [/^(\d+) min to go\. A little each day is enough\.$/, (m) => "Encore " + m[1] + " min. Un peu chaque jour suffit."],
    [/^Monthly goal: (\d+) min$/, (m) => "Objectif du mois : " + m[1] + " min"],
    [/^(.+): not earned yet$/, (m) => traduireFr(m[1]) + " : pas encore gagné"],
    [/^Practice calendar: (\d+) days? with practice$/, (m) => "Calendrier de pratique : " + pluriel(m[1], "jour", "jours") + " de pratique"],
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun), (Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d+)(: no practice)?$/,
        (m) => JOURS_FR[m[1]] + " " + m[3] + " " + MOIS_FR[m[2]] + (m[4] ? " : pas de pratique" : "")],
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/, (m) => JOURS_FR[m[1]]],
    [/^✦ (\d+) credits?$/, (m) => "✦ " + pluriel(m[1], "crédit", "crédits")],
    [/^✦ Free trial · (\d+) days left$/, (m) => "✦ Essai gratuit · encore " + m[1] + " jours"],
    [/^✦ Free trial · last day$/, () => "✦ Essai gratuit · dernier jour"],
    [/^Save my sessions to (.+)$/, (m) => "Enregistrer mes séances dans " + (m[1] === "Apple Health" ? "Santé" : m[1])],
    // Une étiquette « Nom : valeur » (listes déroulantes) : chaque moitié se traduit seule.
    [/^([^:]{2,40}): (.+)$/, (m) => {
        const avant = TRADUCTIONS_FR[m[1]];
        return avant ? avant + " : " + traduireFr(m[2]) : null;
    }],
    // V42 : « Sukhasana · Arrive and settle », « Ashva Sanchalanasana · Sleeping Swan · Left side »
    // (le nom sanskrit et la note d'une étape, Practice) : chaque morceau se traduit seul.
    [/^(.+?) · (.+)$/, (m) => {
        const morceaux = [m[1], ...m[2].split(" · ")];
        const traduits = morceaux.map((morceau) => traduireFr(morceau));
        return traduits.some((t, i) => t !== morceaux[i]) ? traduits.join(" · ") : null;
    }],
];

// Un texte → sa traduction française (ou le texte tel quel s'il n'est pas encore traduit).
function traduireFr(texte) {
    const propre = String(texte).replace(/\s+/g, " ").trim();
    if (!propre) return texte;
    const exact = dictionnaireFr(propre);
    if (exact !== undefined) return exact;
    const respiration = traduireRespirationFr(propre);
    if (respiration) return respiration;
    for (const [modele, remplacer] of MODELES_FR) {
        const m = propre.match(modele);
        if (m) {
            const traduit = remplacer(m);
            if (traduit) return traduit;
        }
    }
    return texte;
}

// Ce texte a-t-il une traduction ? (pour la voix : une phrase non traduite garde la voix anglaise)
function aUneTraductionFr(texte) {
    return traduireFr(texte) !== texte;
}

// --- La page ---
const ATTRIBUTS_TRADUITS = ["aria-label", "placeholder", "title", "alt"];
const BALISES_IGNOREES = new Set(["SCRIPT", "STYLE", "TEXTAREA", "CODE", "svg"]);

function traduireNoeudTexte(noeud) {
    const texte = noeud.data;
    if (!/[A-Za-z]/.test(texte)) return;
    const traduit = traduireFr(texte);
    if (traduit === texte) return;
    // On garde les espaces autour (mise en page).
    const debut = texte.match(/^\s*/)[0];
    const fin = texte.match(/\s*$/)[0];
    noeud.data = debut + typographieFr(traduit) + fin;
}

function traduireElement(element) {
    // V42 : un dessin (svg) garde ses textes intérieurs, mais son aria-label se traduit.
    if (!element || element.nodeType !== 1 || (BALISES_IGNOREES.has(element.tagName) && element.tagName !== "svg") ||
        element.closest("[translate='no']")) return;
    for (const attribut of ATTRIBUTS_TRADUITS) {
        const valeur = element.getAttribute(attribut);
        if (valeur && /[A-Za-z]/.test(valeur)) {
            const traduit = traduireFr(valeur);
            if (traduit !== valeur) element.setAttribute(attribut, traduit);
        }
    }
    if (element.tagName === "INPUT" && ["button", "submit"].includes(element.type) && element.value) {
        const traduit = traduireFr(element.value);
        if (traduit !== element.value) element.value = traduit;
    }
}

function traduireArbre(racine) {
    if (!racine) return;
    if (racine.nodeType === 3) {
        if (racine.parentElement && !BALISES_IGNOREES.has(racine.parentElement.tagName) && !racine.parentElement.closest("[translate='no']")) {
            traduireNoeudTexte(racine);
        }
        return;
    }
    if (racine.nodeType !== 1 && racine.nodeType !== 9 && racine.nodeType !== 11) return;
    if (racine.nodeType === 1) traduireElement(racine);
    const parcours = document.createTreeWalker(racine, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, {
        acceptNode(noeud) {
            const parent = noeud.nodeType === 3 ? noeud.parentElement : noeud;
            if (parent && (BALISES_IGNOREES.has(parent.tagName) || parent.closest("[translate='no']"))) {
                // Un dessin : son aria-label se traduit, puis on ne descend pas dedans.
                if (noeud.nodeType === 1 && noeud.tagName === "svg") traduireElement(noeud);
                return NodeFilter.FILTER_REJECT;
            }
            return NodeFilter.FILTER_ACCEPT;
        },
    });
    while (parcours.nextNode()) {
        const noeud = parcours.currentNode;
        if (noeud.nodeType === 3) traduireNoeudTexte(noeud);
        else traduireElement(noeud);
    }
}

function demarrerTraduction() {
    document.documentElement.lang = "fr";
    const document_ = document;
    document_.title = traduireFr(document_.title.replace(/ · YogaVela$/, "")) + (document_.title.endsWith(" · YogaVela") ? " · YogaVela" : "");
    traduireArbre(document_.body);
    new MutationObserver((changements) => {
        for (const changement of changements) {
            if (changement.type === "characterData") traduireArbre(changement.target);
            else if (changement.type === "attributes") traduireElement(changement.target);
            else changement.addedNodes.forEach(traduireArbre);
        }
    }).observe(document_.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRIBUTS_TRADUITS });
}

// Le lien du pied de page : « 🌐 Français » (ou « 🌐 English » pour revenir).
function creerChoixLangue() {
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "choix-langue";
    bouton.setAttribute("translate", "no");
    const autre = langueActuelle() === "fr" ? "en" : "fr";
    bouton.textContent = "🌐 " + LANGUES[autre] + (autre === "fr" ? " (beta)" : "");
    bouton.lang = autre;
    bouton.addEventListener("click", () => changerLangue(autre));
    return bouton;
}

if (typeof document !== "undefined" && langueActuelle() === "fr") {
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrerTraduction);
    else demarrerTraduction();
}

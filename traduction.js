// YogaVela en français (version 41, idée du comparatif ; première étape, « bêta »).
//
// L'interface est écrite en anglais dans le code. Quand la personne choisit « Français » (lien
// en bas de chaque page, gardé sous iaYoga.langue), ce fichier remplace les textes affichés par
// leur traduction : les textes exacts (TRADUCTIONS_FR) et ceux qui contiennent un nombre ou un nom
// (MODELES_FR). Les textes ajoutés plus tard par le code sont traduits aussi (MutationObserver).
// Ce qui n'est pas encore traduit reste en anglais : les postures (noms anglais, descriptions,
// conseils) et les flows viendront dans une deuxième étape. Les noms sanskrits ne changent pas.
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
    "Next": "Suivante",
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
    "Search: a pose, hips, back…": "Chercher : une posture, hanches, dos…",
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
    "Get into the pose": "Installe-toi dans la posture",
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
    "Let your arms rest a little away from your body, palms facing up": "Laisse tes bras reposer un peu loin du corps, paumes vers le ciel",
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
    "Get into the pose": "Installe-toi dans la posture",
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
        else return null;
    }
    return traduites.join(". ") + ".";
}

// Les jours et les mois (calendrier de Progress, dates des séances).
const JOURS_FR = { Mon: "lun.", Tue: "mar.", Wed: "mer.", Thu: "jeu.", Fri: "ven.", Sat: "sam.", Sun: "dim." };
const MOIS_FR = { Jan: "janv.", Feb: "févr.", Mar: "mars", Apr: "avr.", May: "mai", Jun: "juin", Jul: "juil.",
    Aug: "août", Sep: "sept.", Oct: "oct.", Nov: "nov.", Dec: "déc." };

const pluriel = (n, un, plusieurs) => n + " " + (Number(n) > 1 ? plusieurs : un);

// Une respiration d'étape : « Hold for 8 breaths, Right side · key pose ».
function traduireRespirationFr(texte) {
    const [debut, ...cle] = texte.split(" · ");
    const morceaux = debut.split(", ").map((morceau) => {
        let m;
        if ((m = morceau.match(/^(Hold|Rest) for (\d+) breaths$/))) return (m[1] === "Hold" ? "Tiens " : "Repos, ") + pluriel(m[2], "respiration", "respirations");
        if ((m = morceau.match(/^then (\d+) breaths$/))) return "puis " + pluriel(m[1], "respiration", "respirations");
        if ((m = morceau.match(/^Repeat (\d+) times$/))) return "Répète " + m[1] + " fois";
        if ((m = morceau.match(/^Round (\d+) of (\d+)$/))) return "Tour " + m[1] + " sur " + m[2];
        if (morceau === "right leg forward") return "jambe droite devant";
        if (morceau === "left leg forward") return "jambe gauche devant";
        return Object.prototype.hasOwnProperty.call(TRADUCTIONS_FR, morceau) ? TRADUCTIONS_FR[morceau] : null;
    });
    if (morceaux.some((m) => m === null)) return null;
    const suite = cle.map((c) => (c === "key pose" ? "posture clé" : null));
    if (suite.some((c) => c === null)) return null;
    return [morceaux.join(", "), ...suite].join(" · ");
}

// Les textes avec un nombre ou un nom : [modèle, traduction].
const MODELES_FR = [
    [/^(.+): see details$/, (m) => traduireFr(m[1]) + " : voir la fiche"],
    [/^Add (.+)$/, (m) => "Ajouter " + m[1]],
    [/^Hide the poses of (.+)$/, (m) => "Masquer les postures de " + m[1]],
    [/^Play (.+)$/, (m) => "Lancer " + m[1]],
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
    [/^(\d+) rounds$/, (m) => m[1] + " tours"],
    [/^Holds: (\d+) breaths$/, (m) => "Tenues : " + m[1] + " respirations"],
    [/^Custom: (.+)$/, (m) => "Personnalisé : " + m[1].replace(".", ",")],
    [/^Auto: (Vinyasa|Hatha) breath \((.+)\)$/, (m) => "Auto : respiration " + m[1] + " (" + m[2].replace(".", ",") + ")"],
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
];

// Un texte → sa traduction française (ou le texte tel quel s'il n'est pas encore traduit).
function traduireFr(texte) {
    const propre = String(texte).replace(/\s+/g, " ").trim();
    if (!propre) return texte;
    if (Object.prototype.hasOwnProperty.call(TRADUCTIONS_FR, propre)) return TRADUCTIONS_FR[propre];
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
    noeud.data = debut + traduit + fin;
}

function traduireElement(element) {
    if (!element || element.nodeType !== 1 || BALISES_IGNOREES.has(element.tagName) || element.closest("[translate='no']")) return;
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
            if (parent && (BALISES_IGNOREES.has(parent.tagName) || parent.closest("[translate='no']"))) return NodeFilter.FILTER_REJECT;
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

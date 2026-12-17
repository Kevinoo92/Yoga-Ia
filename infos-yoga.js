// La bannière « info yoga » de Today (version 27, idée de Kevin) : une petite info par jour
// (chakras, sanskrit, histoire, souffle, styles, postures, philosophie, conseils).
// Les textes sont rédigés par nous, courts et prudents : jamais de promesse médicale.
// Pour en ajouter une : une ligne de plus ici. « chakra » (1 à 7) choisit le symbole affiché ;
// sans lui, on voit le Om.

const INFOS_YOGA = [
    { theme: "Sanskrit", texte: "“Yoga” comes from the Sanskrit root yuj, “to join” or “to yoke”: bringing body, breath and mind together." },
    { theme: "Chakras", chakra: 1, texte: "Muladhara, the root chakra, sits at the base of the spine. Its symbol has four petals and its element is earth: steadiness." },
    { theme: "Breath", texte: "Breathing out a little longer than you breathe in is a simple way to settle down. Try 4 counts in, 6 counts out." },
    { theme: "History", texte: "The International Day of Yoga is celebrated every 21 June. The United Nations chose the date in 2014." },
    { theme: "Poses", texte: "Savasana means “corpse pose”. Lying still looks easy, yet many teachers call it the hardest pose to master." },
    { theme: "Philosophy", texte: "Ahimsa, non-harming, is the first guideline of classical yoga. It includes being kind to your own body on the mat." },
    { theme: "Styles", texte: "Vinyasa links each movement to a breath. The word is often translated as “to place in a special way”." },
    { theme: "Tip", texte: "Ten minutes most days often beats one long session now and then. Small and regular builds the habit." },
    { theme: "Sanskrit", texte: "“Asana” first meant “seat”: the steady, comfortable position used for meditation." },
    { theme: "Chakras", chakra: 2, texte: "Svadhisthana, the sacral chakra, is linked to water, flow and creativity. Its symbol has six petals and a crescent moon." },
    { theme: "Breath", texte: "Breathing through the nose warms, moistens and filters the air. Most yoga styles prefer it during poses." },
    { theme: "History", texte: "UNESCO added yoga to its list of humanity's intangible cultural heritage in 2016." },
    { theme: "Poses", texte: "Warrior poses are named after Virabhadra, a fierce warrior of Hindu mythology created by the god Shiva." },
    { theme: "Philosophy", texte: "The Yoga Sutras describe eight limbs of yoga. The physical poses are only one of them." },
    { theme: "Styles", texte: "Ashtanga means “eight limbs”. In this style, the poses always follow the same order." },
    { theme: "Tip", texte: "In Downward Dog, bend your knees as much as you like. A long back matters more than straight legs." },
    { theme: "Sanskrit", texte: "“Namaste” joins namas, “bow”, and te, “to you”. It is a respectful greeting." },
    { theme: "Chakras", chakra: 3, texte: "Manipura, the solar plexus chakra, means “city of jewels”. Its element is fire: energy and confidence." },
    { theme: "Breath", texte: "Ujjayi means “victorious”. This breath makes a soft ocean sound at the back of the throat." },
    { theme: "History", texte: "The Yoga Sutras, attributed to the sage Patanjali, gather just under 200 short phrases. Only a handful are about poses." },
    { theme: "Poses", texte: "Tree Pose changes every day, and that's normal. Look at one still point to help your balance." },
    { theme: "Philosophy", texte: "Santosha means contentment: being at ease with where you are today, even if the pose looks different tomorrow." },
    { theme: "Styles", texte: "In Yin yoga, poses are held for several minutes with relaxed muscles. Slow, quiet and deeper than it looks." },
    { theme: "Tip", texte: "Keep a block or a thick book nearby. Bringing the floor closer isn't cheating: it's good alignment." },
    { theme: "Sanskrit", texte: "Om is often described as three sounds, A, U and M, followed by silence. It is chanted to open or close a practice." },
    { theme: "Chakras", chakra: 4, texte: "Anahata, the heart chakra, means “unstruck”: a sound made without anything touching. Its element is air." },
    { theme: "Breath", texte: "Pranayama is the yoga of breathing. Prana means life force, and also breath." },
    { theme: "History", texte: "The Hatha Yoga Pradipika, a 15th-century manual, describes only 15 poses. Our library has many more!" },
    { theme: "Poses", texte: "Cobra Pose is Bhujangasana: bhujanga means serpent. Let the back lift you, and keep the hands light." },
    { theme: "Philosophy", texte: "Patanjali describes a pose in two words: sthira and sukha, steady and at ease. Look for both." },
    { theme: "Styles", texte: "Hatha literally means “force”. A traditional reading also sees ha as the sun and tha as the moon." },
    { theme: "Tip", texte: "Never skip the rest at the end. A few quiet minutes let your body take in the practice." },
    { theme: "Sanskrit", texte: "“Chakra” means wheel. Yoga tradition pictures seven main ones along the spine, like spinning lotus flowers." },
    { theme: "Chakras", chakra: 5, texte: "Vishuddha, the throat chakra, means “purification”. Its symbol has sixteen petals and its element is space." },
    { theme: "Breath", texte: "Nadi Shodhana, alternate nostril breathing, means “cleansing the channels”. It is practised sitting, slowly, without strain." },
    { theme: "History", texte: "T. Krishnamacharya taught several famous teachers, such as B.K.S. Iyengar, Pattabhi Jois and Indra Devi." },
    { theme: "Poses", texte: "Dancer Pose, Natarajasana, is named after Nataraja: Shiva as the lord of the dance." },
    { theme: "Philosophy", texte: "Satya means truthfulness. On the mat: being honest about what your body needs today." },
    { theme: "Styles", texte: "Iyengar yoga made props popular: blocks, belts and chairs help each body find a precise pose." },
    { theme: "Tip", texte: "Discomfort can be part of a stretch; sharp pain never is. Come out gently if you feel it." },
    { theme: "Sanskrit", texte: "“Drishti” is the point where you rest your gaze. A quiet gaze helps balance and focus." },
    { theme: "Chakras", chakra: 6, texte: "Ajna, the third eye chakra, sits between the eyebrows. Its symbol has only two petals and stands for intuition." },
    { theme: "Breath", texte: "Holding your breath in a pose? It's a sign to ease off a little until the breath flows again." },
    { theme: "History", texte: "Indra Devi opened a yoga studio in Hollywood in the late 1940s and helped make yoga popular in the West." },
    { theme: "Poses", texte: "Chair Pose is Utkatasana: utkata means powerful or fierce. Your thighs probably agree." },
    { theme: "Philosophy", texte: "Aparigraha means non-grasping: practising without clinging to the result, or to your neighbour's split." },
    { theme: "Styles", texte: "Restorative yoga uses cushions and blankets so that the body is fully supported, with almost no effort." },
    { theme: "Tip", texte: "Most people prefer to practise two or three hours after a big meal. A light stomach makes twists kinder." },
    { theme: "Sanskrit", texte: "“Shanti” means peace. It is often said three times at the end of a practice." },
    { theme: "Chakras", chakra: 7, texte: "Sahasrara, the crown chakra, is the “thousand-petalled” lotus at the top of the head: connection and calm." },
    { theme: "Breath", texte: "As a rule of thumb, breathe in to open or lift, and breathe out to fold or twist." },
    { theme: "History", texte: "The rainbow colours of the chakras are fairly recent: they spread in the West during the 20th century." },
    { theme: "Poses", texte: "Tadasana, Mountain Pose, looks like simply standing. It is the base of every other standing pose." },
    { theme: "Philosophy", texte: "Svadhyaya means self-study. Noticing how you feel after each session is already a form of it." },
    { theme: "Symbols", texte: "The lotus grows out of muddy water and opens clean. In yoga, it stands for calm that rises through difficulty." },
    { theme: "Tip", texte: "Your two sides are never identical. Notice the difference, and give both the same number of breaths." },
    { theme: "Sanskrit", texte: "“Mudra” means seal or gesture. Joining thumb and index finger is one of the best known: Chin or Jnana Mudra." },
    { theme: "Symbols", texte: "A mandala is a circular design that leads the eye to its centre. It is often used as a support for meditation." },
];

// Le numéro du jour, à l'heure de la personne : il augmente de 1 à chaque minuit.
function numeroDuJour(maintenant) {
    return Math.round(Date.UTC(maintenant.getFullYear(), maintenant.getMonth(), maintenant.getDate()) / 86400000);
}

// L'info du jour : la même toute la journée, une autre le lendemain. « decalage » : combien
// de fois la personne a touché « Another one ».
function infoYogaDuJour(maintenant, decalage = 0, infos = INFOS_YOGA) {
    return infos[(numeroDuJour(maintenant) + decalage) % infos.length];
}

// Remplit la bannière (accueil.html). Le symbole vient de decor.js.
function afficherInfoYoga(zone, maintenant = new Date()) {
    let decalage = 0;
    const symbole = document.createElement("span");
    const textes = document.createElement("div");
    textes.className = "textes-info-yoga";
    textes.setAttribute("aria-live", "polite"); // la nouvelle info est lue à voix haute
    const theme = document.createElement("p");
    theme.className = "theme-info-yoga";
    const texte = document.createElement("p");
    texte.className = "texte-info-yoga";
    textes.append(theme, texte);
    const bouton = document.createElement("button");
    bouton.type = "button";
    bouton.className = "bouton-secondaire petit";
    bouton.textContent = "Another one";

    function montrer() {
        const info = infoYogaDuJour(maintenant, decalage);
        theme.textContent = (decalage === 0 ? "Today's yoga fact" : "Yoga fact") + " · " + info.theme;
        texte.textContent = info.texte;
        symbole.className = "symbole-info-yoga chakra-" + (info.chakra || 7);
        symbole.replaceChildren(info.chakra ? creerChakra(info.chakra) : creerOm());
    }
    bouton.addEventListener("click", () => {
        decalage++;
        montrer();
    });
    montrer();
    zone.replaceChildren(symbole, textes, bouton);
}

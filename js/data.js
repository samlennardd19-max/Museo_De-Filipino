
/* =========================================
   MUSEO DE FILIPINO
   Shared Website Data
========================================= */

// All artwork records are stored here.
const ART = [];

// Six official artwork categories.
const CATS = {
  painting: "Paintings",
  sculpture: "Sculptures",
  artifact: "Historical Artifacts",
  photo: "Historical Photographs",
  document: "Documents & Manuscripts",
  print: "Prints & Illustration"
};

// Add artwork records from each Philippine region.
// Optional imageUrl and imageSource fields store artwork image links and source pages.
function addArt(region, rows) {
  rows.forEach(([
    cat,
    id,
    title,
    by,
    year,
    place,
    wiki,
    about,
    why,
    imageUrl,
    imageSource
  ]) => {
    // Ignore categories that are not part of the six official categories.
    if (!CATS[cat]) return;

    ART.push({
      region,
      cat,
      id,
      title,
      by,
      year,
      place,
      wiki,
      about,
      why,
      imageUrl: imageUrl || "",
      imageSource: imageSource || ""
    });
  });
}

// Homepage slideshow artwork IDs.
const SLIDES = [
  "spoliarium",
  "parisian-life",
  "virgins",
  "bustamante",
  "angry-christ",
  "kiukok-fishermen"
];

// Philippine history timeline.

const HISTORY = [
  [
    "890–710 BCE",
    "The Manunggul Jar",
    "A remarkable burial jar was created in Palawan. Its lid shows two figures riding a boat, representing beliefs about the journey to the afterlife."
  ],
  [
    "900 CE",
    "The Laguna Copperplate Inscription",
    "The inscription records a debt settlement and carries the Saka year 822, equivalent to 900 CE. It is the earliest known dated written record found in the Philippines."
  ],
  [
    "1521",
    "The Battle of Mactan",
    "On April 27, warriors of Mactan led by Lapulapu defeated the expedition of Ferdinand Magellan. Magellan was killed during the battle."
  ],
  [
    "1565",
    "The Spanish Settlement in Cebu",
    "Miguel López de Legazpi established the first permanent Spanish settlement in the Philippines in Cebu."
  ],
  [
    "1872",
    "The Gomburza Execution",
    "Fathers Mariano Gomez, Jose Burgos, and Jacinto Zamora were executed on February 17 after being accused of involvement in the Cavite Mutiny. Their deaths influenced the growth of Filipino nationalism."
  ],
  [
    "1884",
    "Filipino Artists Gain Recognition in Madrid",
    "Juan Luna won a gold medal for Spoliarium, while Félix Resurrección Hidalgo received a silver medal for Las Vírgenes Cristianas Expuestas al Populacho."
  ],
  [
    "1892",
    "The Katipunan Is Founded",
    "Andres Bonifacio and fellow revolutionaries established the Katipunan on July 7. The secret organization sought Philippine independence from Spain."
  ],
  [
    "1896",
    "The Philippine Revolution Begins",
    "On August 23, Katipuneros gathered at Pugad Lawin and resolved to begin an uprising against Spanish colonial rule."
  ],
  [
    "1898",
    "The Declaration of Philippine Independence",
    "On June 12, independence from Spain was proclaimed in Kawit, Cavite. Ambrosio Rianzares Bautista read the declaration, and the Philippine flag was unfurled."
  ],
  [
    "1946",
    "Philippine Independence Is Recognized",
    "On July 4, the United States formally recognized the Republic of the Philippines as an independent state. This is distinct from the June 12, 1898 declaration."
  ],
  [
    "1986",
    "The EDSA People Power Revolution",
    "From February 22 to 25, Filipinos gathered along EDSA in a major peaceful movement. Corazon Aquino took her oath as president on February 25."
  ]
];


/* Shared data. Artwork rows live in data-luzon.js, data-visayas.js, data-mindanao.js.
   Row format: [category, id, title, creator, year, where to see it, wikipedia title (for a picture), about, why it matters]
   Own photo? Save it as assets/images/<id>.jpg and it is used first. */
const ART = [];
const CATS = {
  painting: "Paintings",
  sculpture: "Sculptures",
  artifact: "Historical Artifacts",
  photo: "Historical Photographs",
  document: "Documents & Manuscripts",
  traditional: "Traditional Arts & Textiles",
  architecture: "Architecture & Heritage",
  print: "Prints & Illustration"
};
function addArt(region, rows) {
  rows.forEach(([cat, id, title, by, year, place, wiki, about, why]) =>
    ART.push({ region, cat, id, title, by, year, place, wiki, about, why }));
}
// Homepage slideshow (paintings)
const SLIDES = ["spoliarium", "parisian-life", "virgins", "madonna-slums", "angry-christ", "kiukok-fishermen"];

const HISTORY = [
  ["c. 890 BC","Early burial art","The Manunggul Jar shows beliefs about the afterlife."],
  ["900 CE","First dated record","The Laguna Copperplate Inscription is written."],
  ["1521","Magellan arrives","The expedition reaches the Visayas; Lapu-Lapu wins the Battle of Mactan."],
  ["1565","Spanish colonization","Legazpi's expedition starts a permanent settlement in Cebu."],
  ["1872","Gomburza","The execution of three priests stirs national feeling."],
  ["1884","Filipino artists shine","Luna and Hidalgo win medals in Madrid."],
  ["1896","Revolution","The Katipunan rises against Spanish rule."],
  ["1898","Independence declared","June 12, in Kawit, Cavite."],
  ["1946","Independence recognized","The United States recognizes Philippine independence."],
  ["1986","People Power","A peaceful revolution restores democracy."]
];

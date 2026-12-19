const $ = (s) => document.querySelector(s);
const $$ = (s) => document.querySelectorAll(s);
const REGION_NAMES = { luzon: "Luzon", visayas: "Visayas", mindanao: "Mindanao" };

/* ---------- Side menu toggle ---------- */
function setMenu(open) {
  $("#drawer").classList.toggle("open", open);
  $("#overlay").classList.toggle("show", open);
  $("#menuBtn").setAttribute("aria-expanded", open);
}
$("#menuBtn").addEventListener("click", () => setMenu(!$("#drawer").classList.contains("open")));
$("#overlay").addEventListener("click", () => setMenu(false));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });

/* ---------- Favorites (saved in the browser) ---------- */
function getFavs() {
  try { return JSON.parse(localStorage.getItem("favs")) || []; } catch { return []; }
}
function toggleFav(id) {
  const favs = getFavs();
  const next = favs.includes(id) ? favs.filter((f) => f !== id) : [...favs, id];
  try { localStorage.setItem("favs", JSON.stringify(next)); } catch {}
  return next.includes(id);
}

/* ---------- Pictures: local file first, then Wikipedia (only when "wiki" is set) ---------- */
function picture(a) {
  return `<div class="pic" data-id="${a.id}"><span>${a.title}</span></div>`;
}
const cache = {};
function findImage(a) {
  cache[a.id] ??= new Promise((resolve) => {
    const local = new Image();
    local.onload = () => resolve(local.src);
    local.onerror = () => {
      if (!a.wiki) return resolve(null);
      fetch("https://en.wikipedia.org/api/rest_v1/page/summary/" + encodeURIComponent(a.wiki))
        .then((r) => r.json())
        .then((d) => resolve(d.thumbnail?.source || null))
        .catch(() => resolve(null));
    };
    local.src = `assets/images/${a.id}.jpg`;
  });
  return cache[a.id];
}
// Load a picture only when it scrolls near the screen
const seen = "IntersectionObserver" in window
  ? new IntersectionObserver((entries) => entries.forEach((en) => {
      if (en.isIntersecting) { seen.unobserve(en.target); fillPicture(en.target); }
    }), { rootMargin: "200px" })
  : null;
async function fillPicture(box) {
  const art = ART.find((a) => a.id === box.dataset.id);
  const src = await findImage(art);
  if (src && !box.querySelector("img")) {
    box.insertAdjacentHTML("beforeend", `<img src="${src}" alt="${art.title}" onerror="this.remove()">`);
  }
}
function loadPictures(root = document) {
  root.querySelectorAll(".pic").forEach((box) => (seen ? seen.observe(box) : fillPicture(box)));
}

/* ---------- Cards and detail popup ---------- */
function card(a, showRegion) {
  return `<button class="card" data-id="${a.id}">${picture(a)}
    <span class="tag">${CATS[a.cat]}${showRegion ? " · " + REGION_NAMES[a.region] : ""}</span>
    <b>${a.title}</b><small>${a.by || ""}${a.year ? " · " + a.year : ""}</small></button>`;
}
function openArt(id) {
  const a = ART.find((x) => x.id === id);
  $("#modalBody").innerHTML = `${picture(a)}
    <span class="tag">${CATS[a.cat]} · ${REGION_NAMES[a.region]}</span>
    <h2>${a.title}</h2>
    <dl class="facts">
      ${a.by ? `<div><dt>Artist / creator</dt><dd>${a.by}</dd></div>` : ""}
      ${a.year ? `<div><dt>Year</dt><dd>${a.year}</dd></div>` : ""}
      ${a.place ? `<div><dt>Where to see it</dt><dd>${a.place}</dd></div>` : ""}
    </dl>
    <h3>About</h3><p>${a.about}</p>
    ${a.why ? `<h3>Why it matters</h3><p>${a.why}</p>` : ""}
    <div class="actions"><button class="btn" id="favBtn">${getFavs().includes(id) ? "♥ Saved" : "♡ Save to favorites"}</button>
    <a class="btn" target="_blank" rel="noopener" href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(a.wiki || a.title)}">Read more</a></div>`;
  $("#favBtn").addEventListener("click", (e) => {
    e.target.textContent = toggleFav(id) ? "♥ Saved" : "♡ Save to favorites";
    document.dispatchEvent(new Event("favschange"));
  });
  loadPictures($("#modalBody"));
  $("#modal").showModal();
}
document.addEventListener("click", (e) => {
  const c = e.target.closest(".card[data-id]");
  if (c) openArt(c.dataset.id);
});
$("#closeModal").addEventListener("click", () => $("#modal").close());
$("#modal").addEventListener("click", (e) => { if (e.target === $("#modal")) $("#modal").close(); });

/* ---------- Home slideshow (changes every 5 seconds) ---------- */
const slider = $("#slider");
if (slider) {
  const slides = SLIDES.map((id) => ART.find((a) => a.id === id));
  let now = 0, timer;
  slider.innerHTML = slides.map((a) => `<article class="slide">${picture(a)}
    <div class="caption"><span class="tag">${REGION_NAMES[a.region]}</span><h2>${a.title}</h2>
    <p>${a.by}${a.year ? " · " + a.year : ""}</p><button class="card btn" data-id="${a.id}">View artwork</button></div></article>`).join("");
  $("#dots").innerHTML = slides.map((a) => `<button aria-label="Show ${a.title}"></button>`).join("");
  function go(i) {
    now = (i + slides.length) % slides.length;
    $$(".slide").forEach((s, n) => { s.classList.toggle("active", n === now); s.inert = n !== now; });
    $$("#dots button").forEach((d, n) => d.classList.toggle("active", n === now));
    clearTimeout(timer);
    timer = setTimeout(() => go(now + 1), 5000);
  }
  $$("#dots button").forEach((d, n) => d.addEventListener("click", () => go(n)));
  $("#prev").addEventListener("click", () => go(now - 1));
  $("#next").addEventListener("click", () => go(now + 1));
  go(0);
  loadPictures(slider);
}

/* ---------- Home: category shortcuts and region counts ---------- */
const catLinks = $("#catLinks");
if (catLinks) {
  catLinks.innerHTML = Object.entries(CATS).map(([k, v]) =>
    `<a class="chip" href="collection.html#${k}">${v}</a>`).join("");
  $$(".region .count").forEach((el) => {
    el.textContent = ART.filter((a) => a.region === el.dataset.region).length + " works";
  });
}

/* ---------- Region pages: category tabs ---------- */
const hall = $("#hall");
if (hall) {
  const region = hall.dataset.region;
  const items = ART.filter((a) => a.region === region);
  const cats = Object.keys(CATS).filter((c) => items.some((a) => a.cat === c));
  let current = location.hash.slice(1);
  if (current !== "all" && !cats.includes(current)) current = cats[0];

  $("#tabs").innerHTML = [["all", "All"], ...cats.map((c) => [c, CATS[c]])].map(([k, v]) =>
    `<button class="chip" data-cat="${k}">${v} <span>${k === "all" ? items.length : items.filter((a) => a.cat === k).length}</span></button>`).join("");

  function showCat(cat) {
    current = cat;
    const shown = items.filter((a) => cat === "all" || a.cat === cat);
    hall.innerHTML = shown.map((a) => card(a, cat === "all")).join("");
    $$("#tabs .chip").forEach((b) => b.classList.toggle("active", b.dataset.cat === cat));
    $("#catTitle").textContent = cat === "all" ? `All works in ${REGION_NAMES[region]}` : CATS[cat];
    loadPictures(hall);
  }
  $("#tabs").addEventListener("click", (e) => {
    const b = e.target.closest(".chip");
    if (b) { showCat(b.dataset.cat); history.replaceState(null, "", "#" + b.dataset.cat); }
  });
  showCat(current);
}

/* ---------- Collection: search and filters ---------- */
const all = $("#all");
if (all) {
  $("#cat").innerHTML += Object.entries(CATS).map(([k, v]) => `<option value="${k}">${v}</option>`).join("");
  if (CATS[location.hash.slice(1)]) $("#cat").value = location.hash.slice(1);
  function render() {
    const q = $("#search").value.trim().toLowerCase();
    const region = $("#region").value, cat = $("#cat").value, favs = getFavs();
    const found = ART.filter((a) =>
      (!region || a.region === region) && (!cat || a.cat === cat) &&
      (!$("#onlyFavs").checked || favs.includes(a.id)) &&
      `${a.title} ${a.by} ${a.place} ${a.about}`.toLowerCase().includes(q));
    all.innerHTML = found.map((a) => card(a, true)).join("") || "<p>No artwork found.</p>";
    $("#count").textContent = `${found.length} of ${ART.length} works`;
    loadPictures(all);
  }
  ["#search", "#region", "#cat", "#onlyFavs"].forEach((s) => $(s).addEventListener("input", render));
  document.addEventListener("favschange", render);
  render();
}

/* ---------- History timeline ---------- */
const line = $("#timeline");
if (line) {
  line.innerHTML = HISTORY.map(([year, title, text]) =>
    `<li><button aria-expanded="false"><b>${year}</b> ${title}</button><p>${text}</p></li>`).join("");
  line.addEventListener("click", (e) => {
    const btn = e.target.closest("button");
    if (btn) btn.setAttribute("aria-expanded", btn.parentElement.classList.toggle("open"));
  });
}

/* ---------- Spotlight that follows the pointer ---------- */
document.addEventListener("pointermove", (e) => {
  document.body.style.setProperty("--x", e.clientX + "px");
  document.body.style.setProperty("--y", e.clientY + "px");
});

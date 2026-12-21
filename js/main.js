
/* =========================================
   MUSEO DE FILIPINO
   Main JavaScript
========================================= */

const $ = (selector) => document.querySelector(selector);
const $$ = (selector) => document.querySelectorAll(selector);

const REGION_NAMES = {
  luzon: "Luzon",
  visayas: "Visayas",
  mindanao: "Mindanao"
};

// Prevent special characters in content from breaking HTML.
function escapeHTML(value = "") {
  return String(value).replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[char]);
}

// Display only the six selected artwork categories.
const visibleART = ART.filter((art) => CATS[art.cat]);

/* =========================================
   1. SIDE NAVIGATION
========================================= */

const menuBtn = $("#menuBtn");
const drawer = $("#drawer");
const overlay = $("#overlay");

function setMenu(open) {
  if (!menuBtn || !drawer || !overlay) return;

  drawer.classList.toggle("open", open);
  overlay.classList.toggle("show", open);

  menuBtn.setAttribute("aria-expanded", String(open));
  drawer.setAttribute("aria-hidden", String(!open));
  overlay.setAttribute("aria-hidden", String(!open));

  if (open) {
    drawer.querySelector("a")?.focus();
  } else {
    menuBtn.focus();
  }
}

menuBtn?.addEventListener("click", () => {
  setMenu(!drawer.classList.contains("open"));
});

overlay?.addEventListener("click", () => setMenu(false));

drawer?.querySelectorAll("a").forEach((link) => {
  link.addEventListener("click", () => setMenu(false));
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && drawer?.classList.contains("open")) {
    setMenu(false);
  }
});

/* =========================================
   2. FAVORITES
   Saved locally in the visitor's browser
========================================= */

function getFavs() {
  try {
    const saved = JSON.parse(localStorage.getItem("favs"));
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function toggleFav(id) {
  const favorites = getFavs();

  const updated = favorites.includes(id)
    ? favorites.filter((item) => item !== id)
    : [...favorites, id];

  try {
    localStorage.setItem("favs", JSON.stringify(updated));
  } catch (error) {
    console.warn("Unable to save favorites:", error);
  }

  document.dispatchEvent(new Event("favschange"));

  return updated.includes(id);
}



/* =========================================
   3. ARTWORK IMAGES
   Unique and artwork-specific image loading
========================================= */

const imageCache = Object.create(null);
const imageOwners = new Map();

// Existing Luzon images stored in category folders.
const LOCAL_IMAGE_PATHS = {
  "spoliarium": "assets/images/luzon/paintings/Spoliarium.jpg",
  "parisian-life": "assets/images/luzon/paintings/The_Parisian_Life.jpg",
  "virgins": "assets/images/luzon/paintings/Las_Virgenes_Cristianas_Expuestas_Al_Populacho_(The_Christian_Virgins.jpg",
  "bustamante": "assets/images/luzon/paintings/El_Asesinato_del_Gobernador_Fernando_Bustamante_y_su_Hijo.jpg",
  "oblation": "assets/images/luzon/sculptures/UPOblationOr-01.jpg",
  "people-power-monument": "assets/images/luzon/sculptures/People_Power_Monument.jpg",
  "bulul": "assets/images/luzon/sculptures/Bulul_Ifugao_sculpture.jpg",
  "manunggul": "assets/images/luzon/historical_Artifacts/Manunggul_Jar.jpg",
  "callao-man": "assets/images/luzon/historical_Artifacts/callao_man.jpg",
  "copperplate": "assets/images/luzon/historical_Artifacts/Laguna_Copperplate_Inscription.jpg",
  "doctrina": "assets/images/luzon/documents _&_Manuscripts/Doctrina-cristiana.jpg",
  "fili": "assets/images/luzon/documents _&_Manuscripts/El_Filibusterismo_facsimilie_cover.jpg",
  "noli": "assets/images/luzon/documents _&_Manuscripts/Noli_Me_Tangere.jpg",
  "declaration": "assets/images/luzon/documents _&_Manuscripts/Philippine_independence.jpg",
  "malolos-congress": "assets/images/luzon/historical_Photographs/Sesyon ng Kongreso ng Malolos sa Simbahan ng Barasoain, Bulacan.jpg",
  "darna": "assets/images/luzon/Prints & Illustration/Darna_2003_comics.jpg",
  "pugad-baboy": "assets/images/luzon/Prints & Illustration/Pugad Baboy.jpg",
  "slice-of-life": "assets/images/luzon/Prints & Illustration/Slice of Life.jpg"
};

// Remove generic words before comparing artwork titles.
function imageWords(value) {
  const stopWords = new Set([
    "the", "a", "an", "of", "and", "for", "in", "on", "at",
    "art", "artwork", "series", "painting", "paintings",
    "sculpture", "sculptures", "monument", "statue",
    "historical", "photograph", "photographs", "illustration",
    "illustrations", "document", "manuscript", "artifact",
    "artifacts", "print", "prints", "file", "image"
  ]);

  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/lapu[\s-]+lapu/g, "lapulapu")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(word => word.length > 2 && !stopWords.has(word));
}

function sameName(first, second) {
  return imageWords(first).join(" ") === imageWords(second).join(" ");
}

// Only accept files whose names match the artwork title.
function matchesArtwork(candidate, art) {
  const wanted = imageWords(art.title);
  const found = new Set(imageWords(candidate));

  if (!wanted.length) return false;

  const matched = wanted.filter(word => found.has(word)).length;
  const required = wanted.length === 1
    ? 1
    : Math.max(2, Math.ceil(wanted.length * 0.6));

  return matched >= required;
}

// Give every artwork its own image.
function imageKey(url) {
  try {
    const parsed = new URL(url, document.baseURI);
    parsed.search = "";
    parsed.hash = "";
    return parsed.href;
  } catch {
    return url;
  }
}

function verifyImage(url, art) {
  if (!url) return Promise.resolve(null);

  return new Promise(resolve => {
    const image = new Image();

    image.onload = () => {
      const key = imageKey(image.src);
      const owner = imageOwners.get(key);

      if (owner && owner !== art.id) {
        resolve(null);
        return;
      }

      imageOwners.set(key, art.id);
      resolve(image.src);
    };

    image.onerror = () => resolve(null);
    image.src = url;
  });
}

// Search the actual artwork page, not the artist's profile.
async function getWikipediaImage(art) {
  const titles = [art.title];

  if (art.wiki && !sameName(art.wiki, art.by)) {
    titles.push(art.wiki);
  }

  for (const title of [...new Set(titles)]) {
    try {
      const response = await fetch(
        "https://en.wikipedia.org/api/rest_v1/page/summary/" +
        encodeURIComponent(title)
      );

      if (!response.ok) continue;

      const data = await response.json();

      if (!matchesArtwork(data.title || "", art)) continue;

      const source =
        data.thumbnail?.source || data.originalimage?.source;

      const validImage = await verifyImage(source, art);

      if (validImage) return validImage;
    } catch (error) {
      console.warn("Wikipedia lookup failed:", title);
    }
  }

  return null;
}

// Search Wikimedia Commons using the artwork title and creator.
async function getCommonsImage(art) {
  try {
    const params = new URLSearchParams({
      action: "query",
      generator: "search",
      gsrsearch: `${art.title} ${art.by || ""}`,
      gsrnamespace: "6",
      gsrlimit: "15",
      prop: "imageinfo",
      iiprop: "url",
      iiurlwidth: "900",
      format: "json",
      origin: "*"
    });

    const response = await fetch(
      "https://commons.wikimedia.org/w/api.php?" + params
    );

    if (!response.ok) return null;

    const data = await response.json();
    const pages = Object.values(data.query?.pages || {});

    for (const page of pages) {
      if (!matchesArtwork(page.title, art)) continue;

      const info = page.imageinfo?.[0];
      const source = info?.thumburl || info?.url;

      const validImage = await verifyImage(source, art);

      if (validImage) return validImage;
    }
  } catch (error) {
    console.warn("Commons lookup failed:", art.title);
  }

  return null;
}

// Try available sources in order.
function findImage(art) {
  if (!art) return Promise.resolve(null);

  if (!imageCache[art.id]) {
    imageCache[art.id] = (async () => {
      const sources = [
        art.imageUrl,
        LOCAL_IMAGE_PATHS[art.id],
        `assets/images/${encodeURIComponent(art.id)}.jpg`
      ];

      for (const source of sources) {
        const image = await verifyImage(source, art);
        if (image) return image;
      }

      const wikipedia = await getWikipediaImage(art);
      if (wikipedia) return wikipedia;

      return await getCommonsImage(art);
    })();
  }

  return imageCache[art.id];
}

function picture(art) {
  return `
    <div class="pic" data-id="${escapeHTML(art.id)}">
      <span>${escapeHTML(art.title)}</span>
    </div>
  `;
}

async function fillPicture(box) {
  if (!box || box.dataset.loaded === "true") return;

  box.dataset.loaded = "true";

  const art = visibleART.find(item => item.id === box.dataset.id);
  if (!art) return;

  const source = await findImage(art);

  if (!source || !box.isConnected) return;

  const image = document.createElement("img");

  image.src = source;
  image.alt = art.title;
  image.loading = "lazy";
  image.decoding = "async";

  image.onerror = () => image.remove();

  box.append(image);
}

const seen = "IntersectionObserver" in window
  ? new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          seen.unobserve(entry.target);
          fillPicture(entry.target);
        }
      });
    }, { rootMargin: "200px" })
  : null;

function loadPictures(root = document) {
  root.querySelectorAll(".pic").forEach(box => {
    if (seen) {
      seen.observe(box);
    } else {
      fillPicture(box);
    }
  });
}


/* =========================================
   4. ARTWORK CARDS AND DETAILS
========================================= */

function card(art, showRegion = false) {
  const category = CATS[art.cat] || "Uncategorized";

  return `
    <button class="card" type="button" data-id="${escapeHTML(art.id)}">
      ${picture(art)}

      ${art.imageSource ? `
  <small class="image-credit">
    Image source:
    <a href="${escapeHTML(art.imageSource)}"
       target="_blank"
       rel="noopener noreferrer">
      View original source
    </a>
  </small>
` : ""}

      <span class="tag">
        ${escapeHTML(category)}
        ${showRegion ? " · " + escapeHTML(REGION_NAMES[art.region] || "") : ""}
      </span>

      <b>${escapeHTML(art.title)}</b>

      <small>
        ${escapeHTML(art.by || "")}
        ${art.year ? " · " + escapeHTML(art.year) : ""}
      </small>
    </button>
  `;
}

function openArt(id) {
  const art = visibleART.find((item) => item.id === id);
  const modal = $("#modal");
  const modalBody = $("#modalBody");

  if (!art || !modal || !modalBody) return;

  const category = CATS[art.cat] || "Uncategorized";
  const region = REGION_NAMES[art.region] || "Philippines";

  const searchTerm = encodeURIComponent(art.wiki || art.title);

  modalBody.innerHTML = `
    ${picture(art)}

    <span class="tag">
      ${escapeHTML(category)} · ${escapeHTML(region)}
    </span>

    <h2>${escapeHTML(art.title)}</h2>

    <dl class="facts">
      ${art.by ? `
        <div>
          <dt>Artist / Creator</dt>
          <dd>${escapeHTML(art.by)}</dd>
        </div>
      ` : ""}

      ${art.year ? `
        <div>
          <dt>Year / Period</dt>
          <dd>${escapeHTML(art.year)}</dd>
        </div>
      ` : ""}

      ${art.place ? `
        <div>
          <dt>Where to see it</dt>
          <dd>${escapeHTML(art.place)}</dd>
        </div>
      ` : ""}
    </dl>

    <h3>About</h3>
    <p>${escapeHTML(art.about || "Information is currently unavailable.")}</p>

    ${art.why ? `
      <h3>Why it matters</h3>
      <p>${escapeHTML(art.why)}</p>
    ` : ""}

    <div class="actions">
      <button class="btn" type="button" id="favBtn">
        ${getFavs().includes(id) ? "♥ Saved" : "♡ Save to favorites"}
      </button>

      <a class="btn"
         target="_blank"
         rel="noopener noreferrer"
         href="https://en.wikipedia.org/w/index.php?search=${searchTerm}">
        Read more
      </a>
    </div>
  `;

  const favoriteButton = $("#favBtn");

  favoriteButton?.addEventListener("click", () => {
    const saved = toggleFav(id);

    favoriteButton.textContent = saved
      ? "♥ Saved"
      : "♡ Save to favorites";
  });

  loadPictures(modalBody);

  if (!modal.open) {
    modal.showModal();
  }
}

// Open artwork details through event delegation.
document.addEventListener("click", (event) => {
  const artworkCard = event.target.closest(".card[data-id]");

  if (artworkCard) {
    openArt(artworkCard.dataset.id);
  }
});

// Modal controls.
const modal = $("#modal");

$("#closeModal")?.addEventListener("click", () => {
  modal?.close();
});

modal?.addEventListener("click", (event) => {
  if (event.target === modal) {
    modal.close();
  }
});

/* =========================================
   5. HOMEPAGE SLIDESHOW
========================================= */

const slider = $("#slider");

if (slider) {
  const slides = SLIDES
    .map((id) => visibleART.find((art) => art.id === id))
    .filter(Boolean);

  let currentSlide = 0;
  let timer = null;
  let paused = false;

  const dots = $("#dots");
  const previousButton = $("#prev");
  const nextButton = $("#next");

  const reducedMotion = window.matchMedia(
    "(prefers-reduced-motion: reduce)"
  );

  slider.innerHTML = slides.map((art) => `
    <article class="slide">
      ${picture(art)}

      <div class="caption">
        <span class="tag">
          ${escapeHTML(REGION_NAMES[art.region] || "")}
        </span>

        <h2>${escapeHTML(art.title)}</h2>

        <p>
          ${escapeHTML(art.by || "")}
          ${art.year ? " · " + escapeHTML(art.year) : ""}
        </p>

        <button class="card btn" type="button"
                data-id="${escapeHTML(art.id)}">
          View artwork
        </button>
      </div>
    </article>
  `).join("");

  if (dots) {
    dots.innerHTML = slides.map((art, index) => `
      <button type="button"
              aria-label="Show slide ${index + 1}: ${escapeHTML(art.title)}"
              aria-pressed="false">
      </button>
    `).join("");
  }

  function stopSlideshow() {
    clearTimeout(timer);
    timer = null;
  }

  function startSlideshow() {
    stopSlideshow();

    if (paused || reducedMotion.matches || slides.length < 2) return;

    timer = setTimeout(() => {
      goToSlide(currentSlide + 1);
    }, 5000);
  }

  function goToSlide(index) {
    if (!slides.length) return;

    currentSlide = (index + slides.length) % slides.length;

    $$(".slide").forEach((slide, position) => {
      const active = position === currentSlide;

      slide.classList.toggle("active", active);
      slide.inert = !active;
      slide.setAttribute("aria-hidden", String(!active));
    });

    if (dots) {
      dots.querySelectorAll("button").forEach((dot, position) => {
        const active = position === currentSlide;

        dot.classList.toggle("active", active);
        dot.setAttribute("aria-pressed", String(active));
      });
    }

    startSlideshow();
  }

  dots?.addEventListener("click", (event) => {
    const dot = event.target.closest("button");
    if (!dot) return;

    const index = [...dots.children].indexOf(dot);

    if (index >= 0) goToSlide(index);
  });

  previousButton?.addEventListener("click", () => {
    goToSlide(currentSlide - 1);
  });

  nextButton?.addEventListener("click", () => {
    goToSlide(currentSlide + 1);
  });

  slider.addEventListener("mouseenter", () => {
    paused = true;
    stopSlideshow();
  });

  slider.addEventListener("mouseleave", () => {
    paused = false;
    startSlideshow();
  });

  slider.addEventListener("focusin", () => {
    paused = true;
    stopSlideshow();
  });

  slider.addEventListener("focusout", (event) => {
    if (!slider.contains(event.relatedTarget)) {
      paused = false;
      startSlideshow();
    }
  });

  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      stopSlideshow();
    } else {
      startSlideshow();
    }
  });

  reducedMotion.addEventListener?.("change", startSlideshow);

  goToSlide(0);
  loadPictures(slider);
}

/* =========================================
   6. HOMEPAGE CATEGORY SHORTCUTS
========================================= */

const catLinks = $("#catLinks");

if (catLinks) {
  catLinks.innerHTML = Object.entries(CATS).map(([key, label]) => `
    <a class="chip" href="collection.html#${encodeURIComponent(key)}">
      ${escapeHTML(label)}
    </a>
  `).join("");

  $$(".region .count").forEach((element) => {
    const region = element.dataset.region;

    const count = visibleART.filter((art) => art.region === region).length;

    element.textContent = `${count} works`;
  });
}

/* =========================================
   7. REGION PAGES AND CATEGORY TABS
========================================= */

const hall = $("#hall");

if (hall) {
  const region = hall.dataset.region;

  const items = visibleART.filter((art) => art.region === region);

  const categories = Object.keys(CATS).filter((category) =>
    items.some((art) => art.cat === category)
  );

  let currentCategory = location.hash.slice(1);

  if (currentCategory !== "all" &&
      !categories.includes(currentCategory)) {
    currentCategory = "all";
  }

  const tabs = $("#tabs");
  const categoryTitle = $("#catTitle");

  if (tabs) {
    const availableTabs = [
      ["all", "All"],
      ...categories.map((category) => [category, CATS[category]])
    ];

    tabs.innerHTML = availableTabs.map(([key, label]) => `
      <button class="chip" type="button" data-cat="${escapeHTML(key)}">
        ${escapeHTML(label)}
        <span>
          ${key === "all"
            ? items.length
            : items.filter((art) => art.cat === key).length}
        </span>
      </button>
    `).join("");

    function showCategory(category) {
      currentCategory = category;

      const displayed = items.filter((art) =>
        category === "all" || art.cat === category
      );

      hall.innerHTML = displayed.length
        ? displayed.map((art) => card(art, category === "all")).join("")
        : "<p>No artworks available in this category.</p>";

      tabs.querySelectorAll(".chip").forEach((button) => {
        const active = button.dataset.cat === category;

        button.classList.toggle("active", active);
        button.setAttribute("aria-pressed", String(active));
      });

      if (categoryTitle) {
        categoryTitle.textContent = category === "all"
          ? `All works in ${REGION_NAMES[region] || region}`
          : CATS[category];
      }

      loadPictures(hall);
    }

    tabs.addEventListener("click", (event) => {
      const button = event.target.closest(".chip[data-cat]");
      if (!button) return;

      const category = button.dataset.cat;

      showCategory(category);
      history.replaceState(null, "", `#${category}`);
    });

    showCategory(currentCategory);
  }
}


/* =========================================
   8. COLLECTION SEARCH AND FILTERS
========================================= */

const all = $("#all");

if (all) {
  const searchInput = $("#search");
  const regionFilter = $("#region");
  const categoryFilter = $("#cat");
  const favoritesOnly = $("#onlyFavs");
  const countDisplay = $("#count");

  // Normalize text for flexible and case-insensitive search.
  function normalizeSearch(value) {
    return String(value || "")
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, " ")
      .trim();
  }

  if (categoryFilter) {
    categoryFilter.innerHTML += Object.entries(CATS)
      .map(([key, label]) =>
        `<option value="${escapeHTML(key)}">${escapeHTML(label)}</option>`
      )
      .join("");

    const hashCategory = location.hash.slice(1);

    if (CATS[hashCategory]) {
      categoryFilter.value = hashCategory;
    }
  }

  function renderCollection() {
    const query = normalizeSearch(searchInput?.value || "");
    const searchTerms = query.split(/\s+/).filter(Boolean);

    const region = regionFilter?.value || "";
    const category = categoryFilter?.value || "";
    const favorites = getFavs();

    const results = visibleART.filter((art) => {
      const matchesRegion = !region || art.region === region;
      const matchesCategory = !category || art.cat === category;

      const matchesFavorite =
        !favoritesOnly?.checked || favorites.includes(art.id);

      const searchableText = normalizeSearch([
        art.title,
        art.by,
        art.year,
        art.place,
        art.about,
        art.why,
        CATS[art.cat],
        REGION_NAMES[art.region]
      ].join(" "));

      const matchesSearch = searchTerms.every((term) =>
        searchableText.includes(term)
      );

      return matchesRegion &&
        matchesCategory &&
        matchesFavorite &&
        matchesSearch;
    });

    all.innerHTML = results.length
      ? results.map((art) => card(art, true)).join("")
      : "<p>No artwork found. Try another keyword or filter.</p>";

    if (countDisplay) {
      countDisplay.textContent =
        `${results.length} of ${visibleART.length} works`;
    }

    loadPictures(all);
  }

  searchInput?.addEventListener("input", renderCollection);

  [regionFilter, categoryFilter, favoritesOnly]
    .filter(Boolean)
    .forEach((element) => {
      element.addEventListener("change", renderCollection);
    });

  document.addEventListener("favschange", renderCollection);

  window.addEventListener("storage", (event) => {
    if (event.key === "favs") renderCollection();
  });

  renderCollection();
}


/* =========================================
   9. HISTORY TIMELINE
========================================= */

const timeline = $("#timeline");

if (timeline) {
  timeline.innerHTML = HISTORY.map(([year, title, description]) => `
    <li>
      <button type="button" aria-expanded="false">
        <b>${escapeHTML(year)}</b>
        ${escapeHTML(title)}
      </button>

      <p>${escapeHTML(description)}</p>
    </li>
  `).join("");

  timeline.addEventListener("click", (event) => {
    const button = event.target.closest("button");

    if (!button) return;

    const item = button.closest("li");
    if (!item) return;

    const isOpen = item.classList.toggle("open");

    button.setAttribute("aria-expanded", String(isOpen));
  });
}

/* =========================================
   10. POINTER SPOTLIGHT
========================================= */

if (window.matchMedia("(pointer: fine)").matches) {
  document.addEventListener("pointermove", (event) => {
    document.body.style.setProperty("--x", `${event.clientX}px`);
    document.body.style.setProperty("--y", `${event.clientY}px`);
  });
}


/* 11. Responsive Device Preview */

// Hide the preview launcher inside the preview iframe.
const previewDialog = $("#devicePreview");

if (window.self !== window.top) {
  $("#devicePreviewLauncher")?.remove();
  previewDialog?.remove();

} else if (previewDialog) {

  const previewModes = {
    desktop: {
      label: "Desktop",
      width: 1366,
      height: 900
    },
    tablet: {
      label: "Tablet",
      width: 768,
      height: 1024
    },
    phone: {
      label: "Phone",
      width: 390,
      height: 844
    }
  };

  const previewFrame = $("#previewFrame");
  const previewIframe = $("#previewIframe");
  const previewStage = $("#previewStage");
  const previewStatus = $("#devicePreviewStatus");
  const closePreview = $("#closeDevicePreview");

  let lastPreviewTrigger = null;
  let activePreviewMode = "desktop";

  // Fit the complete device frame inside the preview window.
  function fitPreview() {
    const device = previewModes[activePreviewMode];

    if (!device || !previewStage || !previewFrame) return;

    const frameWidth = device.width + 16;
    const frameHeight = device.height + 16;

    const availableWidth = previewStage.clientWidth - 24;
    const availableHeight = previewStage.clientHeight - 24;

    if (availableWidth <= 0 || availableHeight <= 0) return;

    const scale = Math.min(
      availableWidth / frameWidth,
      availableHeight / frameHeight,
      1
    );

    previewFrame.style.width = `${frameWidth}px`;
    previewFrame.style.height = `${frameHeight}px`;

    previewFrame.style.transform =
      `translate(-50%, -50%) scale(${scale})`;
  }

  // Change the selected device dimensions.
  function setPreviewMode(mode) {
    const device = previewModes[mode];

    if (!device || !previewFrame || !previewIframe) return;

    activePreviewMode = mode;

    previewIframe.style.width = `${device.width}px`;
    previewIframe.style.height = `${device.height}px`;

    if (previewStatus) {
      previewStatus.textContent =
        `${device.label} · ${device.width} × ${device.height}`;
    }

    document.querySelectorAll("[data-open-preview]").forEach((button) => {
      const selected = button.dataset.openPreview === mode;

      button.classList.toggle("active", selected);
      button.setAttribute("aria-pressed", String(selected));
    });

    fitPreview();
  }

  // Open the preview window.
  function openDevicePreview(mode, trigger) {
    lastPreviewTrigger = trigger;

    setPreviewMode(mode);

    if (!previewIframe.hasAttribute("src")) {
      previewIframe.src = "index.html";
    }

    if (!previewDialog.open) {
      previewDialog.showModal();
    }

    requestAnimationFrame(() => {
      fitPreview();
      closePreview?.focus();
    });
  }

  // Connect the three homepage device buttons.
  document.querySelectorAll("[data-open-preview]").forEach((button) => {
    button.addEventListener("click", () => {
      openDevicePreview(button.dataset.openPreview, button);
    });
  });

  // Close the preview window.
  closePreview?.addEventListener("click", () => {
    previewDialog.close();
  });

  // Clicking the backdrop closes the preview.
  previewDialog.addEventListener("click", (event) => {
    if (event.target === previewDialog) {
      previewDialog.close();
    }
  });

  // Restore keyboard focus after closing.
  previewDialog.addEventListener("close", () => {
    lastPreviewTrigger?.focus();
  });

  // Recalculate whenever the preview window changes size.
  if ("ResizeObserver" in window && previewStage) {
    const previewObserver = new ResizeObserver(() => {
      fitPreview();
    });

    previewObserver.observe(previewStage);
  } else {
    window.addEventListener("resize", fitPreview);
  }

  // Recalculate after the iframe finishes loading.
  previewIframe?.addEventListener("load", () => {
    fitPreview();
  });

  // Set the initial device.
  setPreviewMode("desktop");
}


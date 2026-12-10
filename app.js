"use strict";

const initialEntries = [
  {
    id: "moment-1",
    song: "Sweet Disposition",
    artist: "The Temper Trap",
    date: "2026-12-06",
    mood: "joy",
    story: "Cesta podél pobřeží, otevřená okna a tahle písnička pořád dokola.",
    place: "Pobřežní silnice u Pacifiku",
    art: "peach"
  },
  {
    id: "moment-2",
    song: "Garden Song",
    artist: "Phoebe Bridgers",
    date: "2026-12-03",
    mood: "calm",
    story: "Tiché ráno doma, káva a chvíle bez spěchu.",
    place: "Doma",
    art: "lavender"
  },
  {
    id: "moment-3",
    song: "Dreams",
    artist: "Fleetwood Mac",
    date: "2026-11-29",
    mood: "nostalgia",
    story: "Starý gramofon, deštivé odpoledne a písnička, kterou znám nazpaměť.",
    place: "Obývák",
    art: "yellow"
  },
  {
    id: "moment-4",
    song: "Good Days",
    artist: "SZA",
    date: "2026-11-24",
    mood: "hope",
    story: "Po náročném týdnu jsem vyrazil ven a konečně na chvíli vypnul.",
    place: "Stezka podél řeky",
    art: "blue"
  },
  {
    id: "moment-5",
    song: "Sunday Best",
    artist: "Surfaces",
    date: "2026-11-19",
    mood: "joy",
    story: "Vaření doma se změnilo v taneční přestávku.",
    place: "Doma",
    art: "rose"
  },
  {
    id: "moment-6",
    song: "Holocene",
    artist: "Bon Iver",
    date: "2026-11-12",
    mood: "calm",
    story: "Ranní výšlap, chladný vzduch a výhled, kvůli kterému stálo za to vstát.",
    place: "Hora Tamalpais",
    art: "amber"
  },
  {
    id: "moment-7",
    song: "Skinny Love",
    artist: "Bon Iver",
    date: "2026-12-01",
    mood: "sadness",
    story: "Těžší večer a písnička, která sedla přesně do nálady.",
    place: "Temná kuchyň",
    art: "blue"
  },
  {
    id: "moment-8",
    song: "Don't Stop Me Now",
    artist: "Queen",
    date: "2026-11-08",
    mood: "energy",
    story: "Cestou za město jsme zpívali tak nahlas, že nešlo myslet na nic jiného.",
    place: "Cesta za městem",
    art: "yellow"
  },
  {
    id: "moment-9",
    song: "Lover",
    artist: "Taylor Swift",
    date: "2026-11-02",
    mood: "love",
    story: "Náš první tanec na koncertě. Tenhle song od té doby patří k nám.",
    place: "Malý klub",
    art: "rose"
  }
];

const moodNames = {
  joy: "Radost",
  calm: "Klid",
  nostalgia: "Nostalgie",
  hope: "Naděje",
  sadness: "Smutek",
  energy: "Energie",
  love: "Láska"
};
const monthNames = Array.from({ length: 12 }, (_, month) => (
  new Intl.DateTimeFormat("cs-CZ", { month: "short" }).format(new Date(new Date().getFullYear(), month, 1))
));
const moodOrder = ["joy", "calm", "nostalgia", "hope", "sadness", "energy", "love"];
const weekdaysLocative = ["neděli", "pondělí", "úterý", "středu", "čtvrtek", "pátku", "sobotu"];
const navigationNames = {
  overview: "Přehled",
  journal: "Můj deník",
  library: "Knihovna písní",
  stats: "Moje statistiky"
};
let persistenceAvailable = true;
let activeMoodFilter = "all";
let activeLibraryFilter = "all";
let journalNewestFirst = true;
let toastTimer;

function readStoredValue(key, fallback) {
  try {
    const stored = localStorage.getItem(key);
    return stored === null ? fallback : JSON.parse(stored);
  } catch (error) {
    persistenceAvailable = false;
    console.error("LifeBeats: Nepodařilo se načíst uložená data.", error);
    return fallback;
  }
}

let savedEntries = readStoredValue("lifebeats.entries", []);
let favoriteIds = readStoredValue("lifebeats.favorites", []);
if (!Array.isArray(savedEntries)) savedEntries = [];
if (!Array.isArray(favoriteIds)) favoriteIds = [];
let entries = [...initialEntries, ...savedEntries].filter((entry) => (
  entry &&
  typeof entry.id === "string" &&
  typeof entry.song === "string" &&
  typeof entry.artist === "string" &&
  typeof entry.date === "string" &&
  Object.prototype.hasOwnProperty.call(moodNames, entry.mood)
));

const pageElements = Array.from(document.querySelectorAll("[data-page]"));
const toast = document.getElementById("toast");
const dialog = document.getElementById("moment-dialog");

function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;"
  })[character]);
}

function czechPlural(count, singular, few, many) {
  const lastTwoDigits = count % 100;
  if (lastTwoDigits >= 11 && lastTwoDigits <= 14) return many;
  const lastDigit = count % 10;
  if (lastDigit === 1) return singular;
  if (lastDigit >= 2 && lastDigit <= 4) return few;
  return many;
}

function formatDate(dateString, options) {
  const date = new Date(`${dateString}T12:00:00`);
  return new Intl.DateTimeFormat("cs-CZ", options).format(date);
}

function sortedEntries(newestFirst) {
  return [...entries].sort((a, b) => {
    const order = a.date.localeCompare(b.date);
    return newestFirst ? -order : order;
  });
}

function showToast(message) {
  toast.textContent = message;
  toast.classList.add("is-visible");
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function saveState() {
  if (!persistenceAvailable) return false;
  try {
    localStorage.setItem("lifebeats.entries", JSON.stringify(entries.filter((entry) => entry.userAdded)));
    localStorage.setItem("lifebeats.favorites", JSON.stringify(favoriteIds));
    return true;
  } catch (error) {
    persistenceAvailable = false;
    console.error("LifeBeats: Nepodařilo se uložit změny.", error);
    return false;
  }
}

function switchView(viewName, updateAddress) {
  if (!Object.prototype.hasOwnProperty.call(navigationNames, viewName)) return;
  pageElements.forEach((page) => {
    const isActive = page.dataset.page === viewName;
    page.hidden = !isActive;
    page.classList.toggle("is-visible", isActive);
  });
  document.querySelectorAll("[data-view]").forEach((button) => {
    const isActive = button.dataset.view === viewName;
    button.classList.toggle("is-active", isActive);
    if (isActive) button.setAttribute("aria-current", "page");
    else button.removeAttribute("aria-current");
  });
  document.getElementById("current-section").textContent = navigationNames[viewName];
  if (updateAddress && window.location.hash !== `#${viewName}`) {
    window.history.replaceState(null, "", `#${viewName}`);
  }
  window.scrollTo({
    top: 0,
    behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth"
  });
}

function renderRecentSongs() {
  const recentGrid = document.getElementById("recent-grid");
  recentGrid.innerHTML = sortedEntries(true).slice(0, 3).map((entry) => `
    <article class="recent-card">
      <div class="album-art art-${escapeHtml(entry.art || "amber")}" aria-hidden="true"></div>
      <div class="recent-copy">
        <strong>${escapeHtml(entry.song)}</strong>
        <span>${escapeHtml(entry.artist)}</span>
        <small>${escapeHtml(formatDate(entry.date, { month: "short", day: "numeric" }))} · ${escapeHtml(moodNames[entry.mood])}</small>
      </div>
    </article>
  `).join("");
}

function renderTimeline() {
  const timeline = document.getElementById("timeline-list");
  const filtered = sortedEntries(journalNewestFirst).filter((entry) => (
    activeMoodFilter === "all" || entry.mood === activeMoodFilter
  ));
  document.getElementById("all-moment-count").textContent = String(entries.length).padStart(2, "0");
  if (filtered.length === 0) {
    timeline.innerHTML = '<div class="timeline-empty">Pro tuhle náladu tu zatím nic není. Přidej nový záznam nebo zkus jiný filtr.</div>';
    return;
  }

  const grouped = filtered.reduce((groups, entry) => {
    const group = groups.find((item) => item.date === entry.date);
    if (group) group.entries.push(entry);
    else groups.push({ date: entry.date, entries: [entry] });
    return groups;
  }, []);

  timeline.innerHTML = grouped.map((group) => `
    <section class="timeline-day" aria-label="${escapeHtml(formatDate(group.date, { weekday: "long", month: "long", day: "numeric" }))}">
      <div class="timeline-date"><strong>${escapeHtml(formatDate(group.date, { day: "2-digit" }))}</strong><span>${escapeHtml(formatDate(group.date, { month: "short" }))}</span></div>
      <div class="timeline-items">
        ${group.entries.map((entry) => `
          <article class="timeline-entry">
            <div class="entry-topline"><span class="entry-mood"><i class="mood-dot mood-${escapeHtml(entry.mood)}"></i>${escapeHtml(moodNames[entry.mood])}</span><time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatDate(entry.date, { weekday: "short" }))}</time></div>
            <div class="entry-song">
              <div class="album-art art-${escapeHtml(entry.art || "amber")}" aria-hidden="true"></div>
              <div class="entry-song-copy"><strong>${escapeHtml(entry.song)}</strong><span>${escapeHtml(entry.artist)}</span></div>
            </div>
            ${entry.story ? `<p class="entry-story">${escapeHtml(entry.story)}</p>` : ""}
            ${entry.place ? `<div class="entry-place"><span aria-hidden="true">⌖</span>${escapeHtml(entry.place)}</div>` : ""}
          </article>
        `).join("")}
      </div>
    </section>
  `).join("");
}

function renderLibrary() {
  const searchTerm = document.getElementById("song-search").value.trim().toLowerCase();
  const sortBy = document.getElementById("sort-songs").value;
  const libraryEntries = entries.filter((entry) => {
    const matchesSearch = `${entry.song} ${entry.artist} ${entry.story || ""}`.toLowerCase().includes(searchTerm);
    const matchesFavorites = activeLibraryFilter !== "favorites" || favoriteIds.includes(entry.id);
    return matchesSearch && matchesFavorites;
  });
  if (sortBy === "title") libraryEntries.sort((a, b) => a.song.localeCompare(b.song));
  if (sortBy === "artist") libraryEntries.sort((a, b) => a.artist.localeCompare(b.artist));
  if (sortBy === "recent") libraryEntries.sort((a, b) => b.date.localeCompare(a.date));
  document.getElementById("visible-song-count").textContent = String(libraryEntries.length).padStart(2, "0");
  document.getElementById("library-total").textContent = String(entries.length).padStart(2, "0");
  document.getElementById("song-total").textContent = String(entries.length).padStart(2, "0");
  document.getElementById("song-count-label").textContent = `${czechPlural(libraryEntries.length, "skladba", "skladby", "skladeb")} v deníku`;
  document.getElementById("library-count-label").textContent = czechPlural(entries.length, "skladba", "skladby", "skladeb");
  document.getElementById("song-collection-label").textContent = `${czechPlural(entries.length, "skladba", "skladby", "skladeb")} v kolekci`;

  const songGrid = document.getElementById("song-grid");
  if (libraryEntries.length === 0) {
    songGrid.innerHTML = `<div class="library-empty"><strong>${activeLibraryFilter === "favorites" && !searchTerm ? "Zatím nemáš žádné oblíbené skladby." : "Nic jsme nenašli."}</strong>${activeLibraryFilter === "favorites" && !searchTerm ? "Oblíbenou skladbu označíš srdíčkem." : "Zkus upravit hledání nebo přidej skladbu do deníku."}</div>`;
    return;
  }

  songGrid.innerHTML = libraryEntries.map((entry) => {
    const isFavorite = favoriteIds.includes(entry.id);
    return `
      <article class="song-card">
        <div class="song-art-row">
          <div class="album-art art-${escapeHtml(entry.art || "amber")}" aria-hidden="true"></div>
          <button class="favorite-button" type="button" data-favorite="${escapeHtml(entry.id)}" aria-label="${isFavorite ? "Odebrat skladbu " + escapeHtml(entry.song) + " z oblíbených" : "Přidat skladbu " + escapeHtml(entry.song) + " mezi oblíbené"}" aria-pressed="${isFavorite}">${isFavorite ? "♥" : "♡"}</button>
        </div>
        <div class="song-card-copy"><strong>${escapeHtml(entry.song)}</strong><span>${escapeHtml(entry.artist)}</span></div>
        <div class="song-card-bottom"><span><i class="mood-dot mood-${escapeHtml(entry.mood)}"></i>${escapeHtml(moodNames[entry.mood])}</span><time datetime="${escapeHtml(entry.date)}">${escapeHtml(formatDate(entry.date, { month: "short", day: "numeric" }))}</time></div>
      </article>
    `;
  }).join("");
}

function renderStats() {
  const topSongs = sortedEntries(true).slice(0, 3);
  const moodCounts = moodOrder.map((mood) => entries.filter((entry) => entry.mood === mood).length);
  const topMoodIndex = moodCounts.reduce((bestIndex, count, index) => (
    count > moodCounts[bestIndex] ? index : bestIndex
  ), 0);
  const moodCopy = {
    joy: "Nejvíc záznamů sis uložil ve chvílích, kdy ti bylo dobře.",
    calm: "Často si ukládáš skladby spojené s klidnějšími chvílemi.",
    nostalgia: "V deníku se vracíš ke skladbám spojeným se vzpomínkami.",
    hope: "Mezi tvými záznamy nechybí ani chvíle plné naděje.",
    sadness: "Do deníku sis uložil i skladby pro těžší dny.",
    energy: "Často si vybíráš skladby, které ti dodají energii.",
    love: "Některé z tvých skladeb jsou spojené s blízkými lidmi."
  };
  document.getElementById("top-mood-name").textContent = entries.length ? moodNames[moodOrder[topMoodIndex]] : "Nový začátek";
  document.getElementById("top-mood-copy").textContent = entries.length ? moodCopy[moodOrder[topMoodIndex]] : "Až přidáš první záznam, najdeš tu jeho přehled.";
  document.getElementById("mood-donut-total").textContent = String(new Set(entries.map((entry) => entry.mood)).size).padStart(2, "0");
  document.getElementById("top-song-list").innerHTML = topSongs.map((entry, index) => `
    <li><span class="top-song-rank">0${index + 1}</span><span class="top-song-copy"><strong>${escapeHtml(entry.song)}</strong><span>${escapeHtml(entry.artist)}</span></span><span>${index === 0 ? "nejnovější" : "v deníku"}</span></li>
  `).join("");

  const monthlyMoments = Array.from({ length: 12 }, () => 0);
  entries.forEach((entry) => {
    const date = new Date(`${entry.date}T12:00:00`);
    if (date.getFullYear() === new Date().getFullYear()) monthlyMoments[date.getMonth()] += 1;
  });
  const scaleMax = Math.max(4, ...monthlyMoments);
  document.getElementById("chart-total").textContent = String(entries.length);
  const axisLabels = document.querySelectorAll(".chart-y-labels span");
  [scaleMax, Math.ceil(scaleMax * 2 / 3), Math.ceil(scaleMax / 3), 0].forEach((value, index) => {
    axisLabels[index].textContent = String(value);
  });
  document.getElementById("bar-chart").innerHTML = monthlyMoments.map((count, index) => `
    <div class="bar-column${index === new Date().getMonth() ? " is-current" : ""}" aria-label="${monthNames[index]}: ${count} ${czechPlural(count, "okamžik", "okamžiky", "okamžiků")}">
      <span style="height:${count === 0 ? 2 : Math.max(12, (count / scaleMax) * 100)}%"></span><small>${monthNames[index]}</small>
    </div>
  `).join("");
  document.getElementById("chart-graphic").setAttribute(
    "aria-label",
    `Záznamy v deníku podle měsíců: ${monthlyMoments.map((count, index) => `${monthNames[index]} ${count}`).join(", ")}. Celkem ${entries.length} ${czechPlural(entries.length, "záznam", "záznamy", "záznamů")}.`
  );

  const safeTotal = Math.max(entries.length, 1);
  let cumulative = 0;
  const gradientStops = moodOrder.map((mood, index) => {
    const start = cumulative;
    cumulative += moodCounts[index] / safeTotal * 100;
    return `var(--${mood}) ${start}% ${cumulative}%`;
  });
  document.querySelector(".mood-donut").style.background = `conic-gradient(${gradientStops.join(", ")})`;
  document.querySelector(".mood-donut").setAttribute("aria-label", `Přehled nálad: ${moodOrder.map((mood, index) => `${moodNames[mood]} ${Math.round(moodCounts[index] / safeTotal * 100)} procent`).join(", ")}`);
  const legendMarkup = moodOrder.map((mood, index) => {
    const percentage = Math.round(moodCounts[index] / safeTotal * 100);
    return `<span aria-label="${moodNames[mood]}: ${moodCounts[index]} ${czechPlural(moodCounts[index], "okamžik", "okamžiky", "okamžiků")}"><i class="mood-dot mood-${mood}"></i>${moodNames[mood]} <b>${percentage}%</b></span>`;
  }).join("");
  document.querySelectorAll(".mood-legend").forEach((legend) => {
    legend.innerHTML = legendMarkup;
  });
  document.querySelector(".mood-meter").innerHTML = moodOrder.map((mood, index) => (
    `<span class="meter-${mood}" style="width:${moodCounts[index] / safeTotal * 100}%"></span>`
  )).join("");
}

function renderAll() {
  renderRecentSongs();
  renderTimeline();
  renderLibrary();
  renderStats();
  document.getElementById("journal-count").textContent = String(entries.length).padStart(2, "0");
  document.getElementById("mood-total").textContent = String(new Set(entries.map((entry) => entry.mood)).size).padStart(2, "0");
  document.getElementById("story-total").textContent = String(entries.filter((entry) => entry.story).length).padStart(2, "0");
  document.getElementById("mood-total-label").textContent = czechPlural(
    new Set(entries.map((entry) => entry.mood)).size,
    "nálada",
    "různé nálady",
    "různých nálad"
  );
  const storyCount = entries.filter((entry) => entry.story).length;
  document.getElementById("story-total-label").textContent = czechPlural(
    storyCount,
    "záznam s poznámkou",
    "záznamy s poznámkou",
    "záznamů s poznámkou"
  );
  const latestEntry = sortedEntries(true)[0];
  if (latestEntry) {
    const weekday = new Date(`${latestEntry.date}T12:00:00`).getDay();
    document.getElementById("feature-date").textContent = `V ${weekdaysLocative[weekday]} odpoledne · ${formatDate(latestEntry.date, { month: "long", day: "numeric" })}`;
  }
}

document.querySelectorAll("[data-view]").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.view, true));
});

document.querySelectorAll("[data-view-link]").forEach((button) => {
  button.addEventListener("click", () => switchView(button.dataset.viewLink, true));
});

window.addEventListener("hashchange", () => {
  switchView(window.location.hash.slice(1) || "overview", false);
});

document.querySelectorAll("[data-mood-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeMoodFilter = button.dataset.moodFilter;
    document.querySelectorAll("[data-mood-filter]").forEach((filter) => {
      const selected = filter === button;
      filter.classList.toggle("is-selected", selected);
      filter.setAttribute("aria-pressed", String(selected));
    });
    renderTimeline();
  });
});

document.getElementById("sort-journal").addEventListener("click", (event) => {
  journalNewestFirst = !journalNewestFirst;
  event.currentTarget.setAttribute("aria-pressed", String(!journalNewestFirst));
  event.currentTarget.innerHTML = `<span aria-hidden="true">↕</span> ${journalNewestFirst ? "Od nejnovějších" : "Od nejstarších"}`;
  renderTimeline();
});

document.querySelectorAll("[data-library-filter]").forEach((button) => {
  button.addEventListener("click", () => {
    activeLibraryFilter = button.dataset.libraryFilter;
    document.querySelectorAll("[data-library-filter]").forEach((filter) => {
      const selected = filter === button;
      filter.classList.toggle("is-selected", selected);
      filter.setAttribute("aria-pressed", String(selected));
    });
    renderLibrary();
  });
});

document.getElementById("song-search").addEventListener("input", renderLibrary);
document.getElementById("sort-songs").addEventListener("change", renderLibrary);
document.getElementById("song-grid").addEventListener("click", (event) => {
  const favoriteButton = event.target.closest("[data-favorite]");
  if (!favoriteButton) return;
  const { favorite: id } = favoriteButton.dataset;
  favoriteIds = favoriteIds.includes(id)
    ? favoriteIds.filter((favoriteId) => favoriteId !== id)
    : [...favoriteIds, id];
  const saved = saveState();
  renderLibrary();
  if (!saved) showToast("Oblíbenou skladbu se nepodařilo uložit.");
});

function dateForInput(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

document.querySelectorAll("[data-open-dialog]").forEach((button) => {
  button.addEventListener("click", () => {
    const dateInput = dialog.querySelector('input[name="date"]');
    dateInput.value = dateForInput(new Date());
    dialog.showModal();
  });
});
document.querySelectorAll("[data-close-dialog]").forEach((button) => {
  button.addEventListener("click", () => dialog.close());
});
dialog.addEventListener("click", (event) => {
  if (event.target === dialog) dialog.close();
});
dialog.addEventListener("close", () => document.querySelector("[data-open-dialog]")?.focus());

document.getElementById("moment-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const entry = {
    id: `moment-${Date.now()}`,
    song: String(formData.get("song")).trim(),
    artist: String(formData.get("artist")).trim(),
    date: String(formData.get("date")),
    mood: String(formData.get("mood")),
    story: String(formData.get("story")).trim(),
    place: "",
    art: ["peach", "lavender", "yellow", "blue", "rose", "amber"][entries.length % 6],
    userAdded: true
  };
  if (!entry.song || !entry.artist || !entry.date || !moodNames[entry.mood]) return;
  entries.push(entry);
  const saved = saveState();
  renderAll();
  event.currentTarget.reset();
  dialog.close();
  showToast(saved
    ? `„${entry.song}“ bylo přidáno do deníku.`
    : "Záznam zůstane uložený jen do zavření stránky.");
});

document.querySelector(".feature-play").addEventListener("click", () => {
  showToast("Přehrávání bude dostupné po propojení hudební služby.");
});

const today = new Date();
document.getElementById("today-label").textContent = new Intl.DateTimeFormat("cs-CZ", {
  weekday: "long",
  month: "long",
  day: "numeric"
}).format(today).toUpperCase();
document.getElementById("year-badge").textContent = `ROK ${today.getFullYear()}`;
document.getElementById("moment-dialog").querySelector('input[name="date"]').max = dateForInput(today);

renderAll();
const initialView = window.location.hash.slice(1);
switchView(navigationNames[initialView] ? initialView : "overview", false);
if (!persistenceAvailable) {
  showToast("Ukládání není dostupné. Nové záznamy zůstanou jen do zavření stránky.");
}

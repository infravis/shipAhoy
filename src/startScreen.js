import { ships, init, loadShip, registerSW } from "./main.js";
import { ShipDensityMap } from "./shipDensityMap.js";
import { t } from "./i18n.js";

registerSW?.();

let picked = 0;
let showRequestId = 0;
let selectorInit;
let selectorResizeObserver;
let bgMap;

const startScreen = document.getElementById("startScreen");
const loaderElement = document.getElementById("loader");
const loaderProgress = document.getElementById("loaderProgress");
const enterBtn = document.getElementById("enterButton");
const prevBtn = document.getElementById("prevShip");
const nextBtn = document.getElementById("nextShip");
const toggleViewBtn = document.getElementById("toggleStartView");
const previewImage = document.getElementById("previewImage");
const previewPane = document.querySelector(".preview-wrap");
const visualStage = document.querySelector(".visual-stage");
const mapPane = document.getElementById("bgMapContainer");
const mapInfoBtn = document.getElementById("mapInfoButton");
const nameBox = document.getElementById("shipName");
const descBox = document.getElementById("shipDesc");
const backBtn = document.getElementById("backButton");
const acknowledgementButton = document.getElementById("acknowledgementButton");
const titleboxWrapper = document.getElementById("titleboxWrapper");
const hudBars = document.getElementById("hudBars");
const selectorRow = document.querySelector(".selector-row");
const topControls = document.getElementById("topControls");
const languageSwitcher = document.getElementById("languageSwitcher");

// The language menu lives in the ship selector card, and next to the
// sea movement button in the 3D view
function placeLanguageSwitcher(inSelector) {
  if (!languageSwitcher) return;
  if (inSelector) selectorRow.prepend(languageSwitcher);
  else topControls.appendChild(languageSwitcher);
  languageSwitcher.classList.toggle("in-selector", inSelector);
}
const infoClickHandler = ({ valueInfo, labelInfo }) => {
  descBox.innerHTML = "";

  if (valueInfo !== undefined && valueInfo !== null) {
    const primary = document.createElement("div");
    primary.className = "stat-info-primary";
    primary.textContent = valueInfo;
    descBox.appendChild(primary);
  }

  if (labelInfo) {
    const citation = document.createElement("div");
    citation.className = "stat-citation";
    citation.textContent = labelInfo;
    descBox.appendChild(citation);
  }
};

// Highlight the stat whose info is shown below (null to clear)
function setSelectedStat(selectedRow) {
  for (const row of hudBars.querySelectorAll(".stat-row")) {
    const selected = row === selectedRow;
    row.classList.toggle("is-selected", selected);
    if (row.classList.contains("has-info")) {
      row.setAttribute("aria-pressed", String(selected));
    } else {
      row.removeAttribute("aria-pressed");
    }
  }
}

function showShipInfo() {
  setSelectedStat(null);
  const ship = ships[picked];
  infoClickHandler({ valueInfo: ship.description ?? t("selector.noDescription") });
  if (ship.descriptionSource) descBox.insertAdjacentHTML("beforeend", ship.descriptionSource);
}

mapInfoBtn.onclick = () => {
  if (mapPane.classList.contains("is-active")) {
    setSelectedStat(null);
    infoClickHandler({
      valueInfo: t("selector.mapDescription")
    });
  } else {
    showShipInfo();
  }
};

const statKeys = Array.from(new Set(ships.flatMap(s => Object.keys(s.stats ?? {}))));
const statMax = {};

const toNumber = (v) => {
  if (v === undefined || v === null) return null;
  if (typeof v === "number") return v;
  if (typeof v === "string") {
    // Drop thousands separators ("17 300", "36,100") and accept decimal commas
    const normalized = v
      .replace(/(\d)[\s\u00a0\u202f,](?=\d{3}(?!\d))/g, "$1")
      .replace(/(\d),(\d)/, "$1.$2");
    const match = normalized.match(/-?\d+(?:\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
  }
  return null;
};

//compute max numeric value per stat across ships
for (const key of statKeys) {
  let max = null;
  for (const ship of ships) {
    const entry = ship.stats?.[key];
    const val = (entry && typeof entry === "object" && "value" in entry) ? entry.value : entry;
    const num = toNumber(val);
    if (num !== null) {
      max = (max === null) ? num : Math.max(max, num);
    }
  }
  statMax[key] = max;
}

const toLabel = (key) => {
  const translated = t(`stats.${key}`);
  return translated !== `stats.${key}` ? translated : toFallbackLabel(key);
};

const toFallbackLabel = (key) =>
  key.replace(/([a-z0-9])([A-Z])/g, "$1 $2")
    .replace(/_/g, " ")
    .replace(/(^|\s)([a-z])/g, (_, s, c) => s + c.toUpperCase());

//initial UI
backBtn.style.display = "none";
acknowledgementButton.style.display = "none";
titleboxWrapper.style.display = "none";
init();

function buildBars() {
  hudBars.innerHTML = "";
  for (const key of statKeys) {
    const row = document.createElement("div");
    row.className = "stat-row";
    row.dataset.key = key;
    row.innerHTML = `
      <div class="stat-bar"><div class="stat-bar-fill"></div></div>
      <span class="stat-label">${toLabel(key)}</span>
      <span class="stat-value">—</span>
    `;
    hudBars.appendChild(row);
  }
}

function updateBars(ship) {
  if (!hudBars || !ship?.stats) return;
  for (const key of statKeys) {
    const row = hudBars.querySelector(`.stat-row[data-key="${key}"]`);
    if (!row) continue;
    const statEntry = ship.stats[key];
    const value = (statEntry && typeof statEntry === "object" && "value" in statEntry)
      ? statEntry.value
      : statEntry;

    const labelInfo =
      (statEntry && typeof statEntry === "object" && statEntry.labelInfo) ??
      ship.statInfoLabel?.[key];

    const valueInfo =
      (statEntry && typeof statEntry === "object" && statEntry.valueInfo) ??
      ship.statInfoValue?.[key] ??
      ship.statInfo?.[key];

    row.querySelector(".stat-value").textContent = value ?? "—";
    const fill = row.querySelector(".stat-bar-fill");
    const maxVal = statMax[key];
    const numeric = toNumber(value);
    if (fill) {
      if (numeric !== null && maxVal && maxVal !== 0) {
        const pct = Math.min(100, Math.max(0, (numeric / maxVal) * 100));
        fill.style.width = `${pct}%`;
        fill.style.opacity = 1;
      } else {
        fill.style.width = "0%";
        fill.style.opacity = 0.15;
      }
    }

    const hasInfo = !!(labelInfo || valueInfo);

    row.classList.toggle("has-info", hasInfo);
    row.tabIndex = hasInfo ? 0 : -1;
    if (hasInfo) row.setAttribute("role", "button");
    else row.removeAttribute("role");
    row.setAttribute("aria-label", hasInfo ? t("selector.moreInfo", { statLabel: toLabel(key) }) : toLabel(key));
    const showStatInfo = () => {
      infoClickHandler({ valueInfo, labelInfo });
      setSelectedStat(row);
    };
    row.onclick = hasInfo ? showStatInfo : null;
    row.onkeydown = hasInfo
      ? (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          showStatInfo();
        }
      }
      : null;
  }
}

// The menu shows a still picture of each ship (rendered from the 3D model
// with the same camera and lighting) instead of a live 3D preview: a few KB
// per ship instead of several MB, and no second 3D renderer
const previewPath = ship => `resources/previews/${ship.name}.webp`;

function mod(n, m) {
  return ((n % m) + m) % m;
}

function show(idx) {
  const requestId = ++showRequestId;
  const ship = ships[idx];
  previewImage.src = previewPath(ship);
  previewImage.alt = ship.displayName ?? "";
  const previewReady = previewImage.decode().catch(() => {
    if (requestId === showRequestId) descBox.textContent = t("selector.loadError");
  });

  nameBox.textContent = ship.displayName ?? "—";
  showShipInfo();
  updateBars(ship);

  bgMap?.updateShipType(ship.shipDensityDataName);
  return previewReady;
}

prevBtn.onclick = () => {
  picked = mod(picked - 1, ships.length);
  show(picked);
};

nextBtn.onclick = () => {
  picked = mod(picked + 1, ships.length);
  show(picked);
};

toggleViewBtn.onclick = () => {
  const showingMap = mapPane.classList.toggle("is-active");
  if (showingMap) ensureMap();
  bgMap?.setActive(showingMap);
  previewPane.classList.toggle("is-active", !showingMap);
  updateViewToggleTexts();
  toggleViewBtn.setAttribute("aria-pressed", String(showingMap));
  window.dispatchEvent(new Event("resize"));
};

function updateViewToggleTexts() {
  const showingMap = mapPane.classList.contains("is-active");
  mapInfoBtn.title = t(showingMap ? "selector.mapInformation" : "selector.shipInformation");
  mapInfoBtn.setAttribute("aria-label", mapInfoBtn.title);
  toggleViewBtn.textContent = t(showingMap ? "selector.showShip" : "selector.showMap");
}

window.addEventListener("keydown", e => {
  if (startScreen.style.display === "none") return;
  if (e.target.closest?.("button, a, input, select, textarea")) return;

  if (e.key === "ArrowLeft") prevBtn.onclick();
  if (e.key === "ArrowRight") nextBtn.onclick();
  else if (e.key === "Enter" || e.code === "NumpadEnter" || e.key === " ") {
    e.preventDefault();
    enterBtn.click();
  }
});

// The density map (3D globe + ~250k data rows) is only created and loaded the
// first time "Show map" is clicked, so the ship menu itself opens right away
function ensureMap() {
  if (bgMap) return;
  bgMap = new ShipDensityMap(
    mapPane,
    "resources/osm_water.json",
    ships.map(s => s.shipDensityDataName)
  );
  bgMap.updateShipType(ships[picked].shipDensityDataName);
  visualStage.classList.add("is-map-loading");
  bgMap.setData("resources/shipDensityCounts.csv")
    .catch(error => {
      console.error(error);
      bgMap?.deckGL.finalize();
      bgMap = undefined;
    })
    // Keep the spinner until the first map frame (built after the data) is drawn
    .finally(() => requestAnimationFrame(() => requestAnimationFrame(() =>
      visualStage.classList.remove("is-map-loading")
    )));
}

function initSelector() {
  if (selectorInit) return selectorInit;

  selectorInit = (async () => {
    selectorResizeObserver ??= new ResizeObserver(resizeSelector);
    selectorResizeObserver.observe(visualStage);
    resizeSelector();

    buildBars();
    // Fetch the other ships' pictures now so switching is instant
    for (const ship of ships) {
      const image = new Image();
      image.src = previewPath(ship);
      image.decode().catch(() => { });
    }
    await show(picked);
  })().catch(error => {
    selectorInit = undefined;
    descBox.textContent = t("selector.initializationError");
    console.error(error);
    throw error;
  });

  return selectorInit;
}

function resizeSelector() {
  bgMap?.resize();
}

function openSelector() {
  placeLanguageSwitcher(true);
  const needsLoading = !selectorInit;
  if (needsLoading) {
    startScreen.classList.remove("is-ready");
    loaderProgress.value = 0;
    loaderElement.style.display = "";
  }

  initSelector()
    .then(() => {
      resizeSelector();
      if (needsLoading) {
        requestAnimationFrame(() => {
          startScreen.classList.add("is-ready");
          loaderElement.style.display = "none";
        });
      }
    })
    .catch(() => {
      startScreen.classList.add("is-ready");
      loaderElement.style.display = "none";
    });
}

function openShip() {
  startScreen.style.display = "none";
  placeLanguageSwitcher(false);
  loadShip(ships[picked].name, () => {
    backBtn.style.display = "";
    acknowledgementButton.style.display = "";
    titleboxWrapper.style.display = "";
  }, () => {
    startScreen.style.display = "flex";
    openSelector();
    initSelector().then(() => {
      descBox.textContent = t("selector.loadError");
    }).catch(() => { });
  });
}

enterBtn.addEventListener("click", openShip);
window.addEventListener("shipselectoropen", openSelector);

// Language changed: redraw the menu's texts where the user is
window.addEventListener("i18nchange", () => {
  updateViewToggleTexts();
  if (!selectorInit) return;
  for (const row of hudBars.querySelectorAll(".stat-row")) {
    row.querySelector(".stat-label").textContent = toLabel(row.dataset.key);
  }
  const ship = ships[picked];
  previewImage.alt = ship.displayName ?? "";
  nameBox.textContent = ship.displayName ?? "—";
  updateBars(ship);
  // Ship or map description, whichever is showing
  mapInfoBtn.onclick();
});

openShip();

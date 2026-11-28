// Sample items matching the launcher.json schema for UI preview.
// When wired to Electron IPC later, replace or update via window.launcherUI.renderItems(items).
const SAMPLE_ITEMS = window.launcherAPI.readItems()

const MODE_META = {
  external: {
    label: "Browser",
    title: "Opens in default external browser",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"></path><polyline points="15 3 21 3 21 9"></polyline><line x1="10" y1="14" x2="21" y2="3"></line></svg>`
  },
  window: {
    label: "Window",
    title: "Opens in dedicated ad-blocked window",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="2"></rect><line x1="3" y1="9" x2="21" y2="9"></line></svg>`
  },
  command: {
    label: "App",
    title: "Runs local command",
    svg: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 17 10 11 4 5"></polyline><line x1="12" y1="19" x2="20" y2="19"></line></svg>`
  }
};

const gridEl = document.getElementById("launcher-grid");
const emptyStateEl = document.getElementById("empty-state");
const itemCountEl = document.getElementById("item-count");

const clockTimeEl = document.getElementById("clock-time");
const clockDateEl = document.getElementById("clock-date");

const warningBannerEl = document.getElementById("warning-banner");
const warningMessageEl = document.getElementById("warning-message");
const warningDismissEl = document.getElementById("warning-dismiss");

const powerBtnEl = document.getElementById("power-btn");
const powerModalEl = document.getElementById("power-modal");
const powerCancelEl = document.getElementById("power-cancel-btn");
const powerConfirmEl = document.getElementById("power-confirm-btn");

const toastEl = document.getElementById("toast");
let toastTimer = null;

function showToast(message) {
  if (!toastEl) return;
  toastEl.textContent = message;
  toastEl.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toastEl.hidden = true;
  }, 2400);
}

function getInitials(name = "") {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return "?";
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

function createTile(item) {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "tile";
  tile.setAttribute("role", "listitem");

  const modeKey = MODE_META[item.mode] ? item.mode : "external";
  const modeInfo = MODE_META[modeKey];
  const modeLabel = item.mode === "window" && item.fullscreen ? "Fullscreen" : modeInfo.label;

  // Mode indicator badge
  const badge = document.createElement("span");
  badge.className = "tile-mode";
  badge.title = modeInfo.title;
  badge.innerHTML = `${modeInfo.svg}<span>${modeLabel}</span>`;
  tile.appendChild(badge);

  // Icon container with automatic fallback to initials if image is missing
  const iconWrap = document.createElement("div");
  iconWrap.className = "tile-icon-wrap";

  const fallback = document.createElement("span");
  fallback.className = "tile-fallback";
  fallback.textContent = getInitials(item.name);

  if (item.icon) {
    const img = document.createElement("img");
    img.className = "tile-icon";
    img.src = item.icon;
    img.alt = "";
    img.draggable = false;
    img.addEventListener("error", () => {
      img.remove();
      iconWrap.appendChild(fallback);
    });
    iconWrap.appendChild(img);
  } else {
    iconWrap.appendChild(fallback);
  }
  tile.appendChild(iconWrap);

  // Label
  const label = document.createElement("span");
  label.className = "tile-label";
  label.textContent = item.name || "Untitled";
  tile.appendChild(label);

  tile.addEventListener("click", () => {
    if (window.launcherAPI?.launchItem) {
      window.launcherAPI.launchItem(item);
    } else {
      showToast(`Launch "${item.name}" (${modeKey})`);
    }
  });

  return tile;
}

async function renderItems(items) {
  items = await items
  gridEl.innerHTML = "";
  if (!Array.isArray(items) || items.length === 0) {
    emptyStateEl.hidden = false;
    itemCountEl.textContent = "0 apps";
    return;
  }

  emptyStateEl.hidden = true;
  itemCountEl.textContent = `${items.length} ${items.length === 1 ? "app" : "apps"}`;

  const fragment = document.createDocumentFragment();
  for (const item of items) {
    fragment.appendChild(createTile(item));
  }
  gridEl.appendChild(fragment);
}

function setConfigWarning(message) {
  if (!message) {
    warningBannerEl.hidden = true;
    return;
  }
  warningMessageEl.textContent = message;
  warningBannerEl.hidden = false;
}

function updateClock() {
  const now = new Date();
  clockTimeEl.textContent = now.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit"
  });
  clockDateEl.textContent = now.toLocaleDateString([], {
    weekday: "short",
    month: "short",
    day: "numeric"
  });
}

// Power Off confirmation modal controls
function openPowerModal() {
  powerModalEl.hidden = false;
  powerCancelEl.focus();
}

function closePowerModal() {
  powerModalEl.hidden = true;
  powerBtnEl.focus();
}

powerBtnEl.addEventListener("click", openPowerModal);
powerCancelEl.addEventListener("click", closePowerModal);

powerModalEl.addEventListener("click", (event) => {
  if (event.target === powerModalEl) {
    closePowerModal();
  }
});

powerConfirmEl.addEventListener("click", async () => {
  const powerOff = await window.electronAPI.powerOff()
  closePowerModal();
  if (await powerOff) {
    await powerOff();
  } else {
    showToast("Power Off Requested");
  }
});

warningDismissEl.addEventListener("click", () => {
  setConfigWarning(null);
});

// Keyboard navigation for modal (Escape + Left/Right) and arrow-key navigation across UI
document.addEventListener("keydown", (event) => {
  const isArrow = ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(event.key);

  if (!powerModalEl.hidden) {
    if (event.key === "Escape") {
      event.preventDefault();
      closePowerModal();
    } else if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
      event.preventDefault();
      const target = document.activeElement === powerCancelEl ? powerConfirmEl : powerCancelEl;
      target.focus();
    }
    return;
  }

  if (!isArrow) return;

  const tiles = Array.from(gridEl.querySelectorAll(".tile"));
  if (tiles.length === 0) {
    if (document.activeElement !== powerBtnEl) {
      event.preventDefault();
      powerBtnEl.focus();
    }
    return;
  }

  if (document.activeElement === powerBtnEl) {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      tiles[0].focus();
      tiles[0].scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
    return;
  }

  const activeIndex = tiles.indexOf(document.activeElement);
  if (activeIndex === -1) {
    event.preventDefault();
    tiles[0].focus();
    tiles[0].scrollIntoView({ block: "nearest", behavior: "smooth" });
    return;
  }

  const gridStyle = window.getComputedStyle(gridEl);
  const columns = gridStyle.gridTemplateColumns.split(" ").filter(Boolean).length || 1;
  let nextIndex = activeIndex;

  if (event.key === "ArrowRight") {
    nextIndex = Math.min(tiles.length - 1, activeIndex + 1);
  } else if (event.key === "ArrowLeft") {
    nextIndex = Math.max(0, activeIndex - 1);
  } else if (event.key === "ArrowDown") {
    nextIndex = Math.min(tiles.length - 1, activeIndex + columns);
  } else if (event.key === "ArrowUp") {
    if (activeIndex < columns) {
      event.preventDefault();
      powerBtnEl.focus();
      return;
    }
    nextIndex = activeIndex - columns;
  }

  event.preventDefault();
  tiles[nextIndex].focus();
  tiles[nextIndex].scrollIntoView({ block: "nearest", behavior: "smooth" });
});

// Expose a minimal UI API for future preload/IPC integration
window.launcherUI = {
  renderItems,
  setConfigWarning,
  showToast
};

updateClock();
setInterval(updateClock, 15_000);
renderItems(SAMPLE_ITEMS);

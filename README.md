# DashboardTV

A lightweight, appliance-style Electron desktop launcher designed for a dedicated Linux TV/kiosk setup. It presents a fullscreen visual grid of curated websites, web apps, and local commands with keyboard/D-pad navigation, built-in adblocking for embedded windows, and a system Power Off control.

## Features

- **Fullscreen Launcher Grid** — Responsive dark-mode tile grid with live clock, automatic icon-to-initials fallback, and full keyboard arrow-key navigation (`ArrowUp` / `ArrowDown` / `ArrowLeft` / `ArrowRight`, `Enter`, `Escape`).
- **Per-Item Launch Modes:**
  - `external` — Opens the URL in the system's default browser (`shell.openExternal`).
  - `window` — Opens a dedicated Electron `BrowserWindow` with `@ghostery/adblocker-electron` enabled, optional `fullscreen` / `width` / `height`, in-window navigation handling, and a hover-to-reveal **Close** button at the top edge in fullscreen mode.
  - `command` — Spawns a local executable via `child_process.spawn`.
- **System Power Off** — Always-accessible Power Off button with a confirmation modal to prevent accidental shutdowns.

## Getting Started

### Prerequisites

- Node.js (v18+ recommended)
- npm

### Installation

```bash
npm install
```

### Running in Development

```bash
# Start with Electron Forge
npm start

# Or launch Electron directly
npm run start-dev
```

## Configuration (`launcher.json`)

Items are configured as a JSON array in `launcher.json`:

```json
[
  {
    "name": "Google",
    "url": "https://google.com",
    "mode": "external"
  },
  {
    "name": "HLTV",
    "url": "https://www.hltv.org",
    "mode": "window",
    "fullscreen": false,
    "width": 1280,
    "height": 800
  },
  {
    "name": "Youtube",
    "url": "https://youtube.com",
    "mode": "window",
    "fullscreen": true
  },
  {
    "name": "Browser",
    "command": "chromium",
    "mode": "command"
  }
]
```

### Item Fields

| Field | Required | Description |
| :--- | :--- | :--- |
| `name` | Yes | Display label shown on the tile. |
| `mode` | Yes | `"external"`, `"window"`, or `"command"`. |
| `url` | For `external` / `window` | Target URL to open. |
| `command` | For `command` | Local executable to spawn. |
| `icon` | No | Path/URL to an icon image (falls back to initials if omitted or missing). |
| `fullscreen` | No (`window` only) | Opens the child window in fullscreen and enables the top-edge hover close button. |
| `width` / `height` | No (`window` only) | Window dimensions when `fullscreen` is `false` (defaults to `800x600`). |

## Packaging

Build distributable packages (including `.deb` for Debian/Ubuntu) using Electron Forge:

```bash
# Package the app without creating installers
npm run package

# Build installers / .deb package into out/
npm run make
```

## License

MIT

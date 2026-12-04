# NavEngine — Modular Browser History & Tab Cycle Engine

Clean, zero-dependency ES6 modular architecture for a Browser History & Tab Cycle Engine with:
- Pure LIFO `PageStack` & isolated per-tab history (`Tab.js`)
- 12-invariant automatic `ValidationEngine` + real **Corruption Simulator**
- **Quit / Simulate Crash & Selective Session Recovery** (`StorageManager.js`)
- **Time-Travel Session Replay** (`ReplayController.js`)
- **16 Automated Tests** (`TestRunner.js`)
- **Live Chrome Side Panel Extension** (`manifest.json` + `extension/`) reusing the exact same `BrowserEngine.js`!

## Folder Structure
```text
nav-engine/
├── index.html
├── manifest.json            # Manifest V3 Chrome Extension config
├── css/styles.css
├── css/theme-pro.css         # Pro theme: dark dev-tool + glass + Arc tabs
├── js/
│   ├── PageStack.js         # LIFO stack (~50 lines)
│   ├── Tab.js               # Isolated tab model (~65 lines)
│   ├── ActionLogger.js      # Chronological audit log (~45 lines)
│   ├── ValidationEngine.js  # 12 real invariant checks (~180 lines)
│   ├── StorageManager.js    # localStorage & crash snapshots (~60 lines)
│   ├── BrowserEngine.js     # Core engine (~310 lines)
│   ├── ReplayController.js  # Time-Travel Replay (~105 lines)
│   ├── TestRunner.js        # 16 automated tests (~220 lines)
│   ├── CommandPalette.js    # Ctrl/Cmd+K command palette
│   ├── UIController.js      # DOM controller (~350 lines)
│   └── main.js              # Entry point (~12 lines)
└── extension/
    ├── background.js
    ├── sidepanel.html
    └── sidepanel.js
```

## Run Standalone App on macOS
ES6 modules require a local HTTP server (do not double-click `index.html`):
```bash
cd nav-engine
python3 -m http.server 8000
```
Open `http://localhost:8000` in your browser.

## Load Live Chrome Side Panel Extension
1. Open `chrome://extensions` in Google Chrome.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this `nav-engine/` folder.
4. Click the **NavEngine** icon in the Chrome toolbar to open the live Side Panel beside real tabs!

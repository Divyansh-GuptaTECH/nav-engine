import { BrowserEngine } from './BrowserEngine.js';
import { UIController } from './UIController.js';
import { initCommandPalette } from './CommandPalette.js';

// Boot NavEngine with localStorage persistence + Quit/Crash Recovery check
const engine = new BrowserEngine({
  persist: true,
  storageKey: 'navengine_modular_v1',
  deferRecovery: true
});

new UIController(engine);

initCommandPalette();

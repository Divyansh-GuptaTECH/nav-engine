/**
 * StorageManager — Persists full BrowserEngine state to localStorage
 * and tracks clean/crash exit snapshots for Selective Session Recovery.
 */
export class StorageManager {
  constructor(storageKey = 'navengine_modular_v1') {
    this.storageKey = storageKey;
  }

  _hasStorage() {
    try {
      return typeof globalThis !== 'undefined' && typeof globalThis.localStorage !== 'undefined';
    } catch {
      return false;
    }
  }

  save(engine, sessionStatus = 'ACTIVE') {
    if (!this._hasStorage()) return false;
    try {
      const payload = {
        version: 1,
        sessionStatus,
        savedAt: new Date().toISOString(),
        activeTabId: engine.activeTabId,
        tabCounter: engine.tabCounter,
        tabs: Array.from(engine.tabs.values()).map((t) => t.toJSON()),
        closedTabs: engine.closedTabsStack.toArray().map((t) => t.toJSON()),
        actionLog: engine.logger.toJSON()
      };
      globalThis.localStorage.setItem(this.storageKey, JSON.stringify(payload));
      return true;
    } catch {
      return false;
    }
  }

  load() {
    if (!this._hasStorage()) return null;
    try {
      const raw = globalThis.localStorage.getItem(this.storageKey);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || !Array.isArray(parsed.tabs) || parsed.tabs.length === 0) {
        return null;
      }
      return parsed;
    } catch {
      // Recover safely from corrupted JSON in localStorage
      this.clear();
      return null;
    }
  }

  markSessionEnded(engine, mode = 'QUIT') {
    return this.save(engine, mode === 'CRASHED' ? 'CRASHED' : 'QUIT');
  }

  clear() {
    if (!this._hasStorage()) return;
    try {
      globalThis.localStorage.removeItem(this.storageKey);
    } catch {
      // Ignore storage errors in restricted environments
    }
  }
}

/**
 * ActionLogger — Chronological audit trail of every user operation.
 * Completely decoupled from Tab stacks so cleared forward history stays recorded.
 */
export class ActionLogger {
  constructor(initialEntries = []) {
    this._entries = Array.isArray(initialEntries) ? [...initialEntries] : [];
  }

  record({ actionType, tabId = null, page = null, success = true, message = '' }) {
    const entry = {
      actionNumber: this._entries.length + 1,
      actionType,
      timestamp: new Date().toISOString(),
      tabId,
      page,
      success: Boolean(success),
      message
    };
    this._entries.push(entry);
    return entry;
  }

  getAll() {
    return [...this._entries];
  }

  filter(filterType = 'ALL') {
    if (filterType === 'ALL') return this.getAll();
    if (filterType === 'SUCCESS') return this._entries.filter((e) => e.success);
    if (filterType === 'FAILED') return this._entries.filter((e) => !e.success);
    return this._entries.filter((e) => e.actionType === filterType);
  }

  clear() {
    this._entries = [];
  }

  exportJSON() {
    return JSON.stringify(this._entries, null, 2);
  }

  toJSON() {
    return this.getAll();
  }

  load(entries) {
    this._entries = Array.isArray(entries) ? [...entries] : [];
  }
}

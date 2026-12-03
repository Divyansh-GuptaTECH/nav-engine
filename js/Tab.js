import { PageStack } from './PageStack.js';

export const NEW_TAB_URL = 'about:newtab';

/**
 * Tab — Represents one independent browser tab with isolated Back and Forward stacks.
 */
export class Tab {
  constructor(id, currentPage = NEW_TAB_URL, backItems = [], forwardItems = [], createdAt = null) {
    this.id = id;
    this.currentPage = currentPage || NEW_TAB_URL;
    this.backStack = PageStack.fromArray(backItems);
    this.forwardStack = PageStack.fromArray(forwardItems);
    this.createdAt = createdAt || new Date().toISOString();
  }

  /** Clean, human-readable label for the tab strip. */
  getDisplayTitle() {
    if (!this.currentPage || this.currentPage === NEW_TAB_URL) {
      return 'New Tab';
    }
    const stripped = this.currentPage.replace(/^https?:\/\//i, '').replace(/^www\./i, '');
    return stripped.length > 22 ? stripped.slice(0, 22) + '…' : stripped;
  }

  /** Fingerprint of navigation state used by ValidationEngine to verify switch-tab isolation. */
  getStateSignature() {
    return JSON.stringify({
      c: this.currentPage,
      b: this.backStack.toArray(),
      f: this.forwardStack.toArray()
    });
  }

  clone() {
    return new Tab(
      this.id,
      this.currentPage,
      this.backStack.toArray(),
      this.forwardStack.toArray(),
      this.createdAt
    );
  }

  toJSON() {
    return {
      id: this.id,
      currentPage: this.currentPage,
      backStack: this.backStack.toJSON(),
      forwardStack: this.forwardStack.toJSON(),
      createdAt: this.createdAt
    };
  }

  static fromJSON(data) {
    if (!data || typeof data.id !== 'string') {
      throw new Error('Invalid tab payload');
    }
    return new Tab(
      data.id,
      typeof data.currentPage === 'string' && data.currentPage.trim() ? data.currentPage : NEW_TAB_URL,
      Array.isArray(data.backStack) ? data.backStack : [],
      Array.isArray(data.forwardStack) ? data.forwardStack : [],
      data.createdAt || null
    );
  }
}

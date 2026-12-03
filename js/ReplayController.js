import { BrowserEngine } from './BrowserEngine.js';

/**
 * ReplayController — Time-Travel Session Debugger.
 * Replays recorded ActionLogger events step-by-step on an isolated sandbox engine
 * without touching the user's real browser state or localStorage.
 */
export class ReplayController {
  constructor(onUpdate) {
    this.onUpdate = onUpdate;
    this.active = false;
    this.events = [];
    this.currentStep = 0;
    this.sandbox = null;
    this.timer = null;
    this.speedMs = 800;
  }

  start(actionEntries) {
    const replayableTypes = new Set([
      'OPEN_TAB',
      'VISIT_PAGE',
      'BACK',
      'FORWARD',
      'SWITCH_TAB',
      'NEXT_TAB',
      'PREV_TAB',
      'CLOSE_TAB',
      'REOPEN_TAB',
      'CLEAR_HISTORY'
    ]);
    this.events = actionEntries.filter((e) => replayableTypes.has(e.actionType));
    this.active = true;
    this.currentStep = 0;
    this.stepTo(0);
  }

  stepTo(targetIndex) {
    if (!this.active) return;
    const clamped = Math.max(0, Math.min(targetIndex, this.events.length));
    this.currentStep = clamped;

    this.sandbox = new BrowserEngine({ persist: false });
    // Skip index 0 if it's the initial auto-boot OPEN_TAB for tab_1
    for (let i = 0; i < clamped; i++) {
      const ev = this.events[i];
      if (i === 0 && ev.actionType === 'OPEN_TAB' && ev.tabId === 'tab_1') continue;
      this._applyEvent(this.sandbox, ev);
    }

    if (this.onUpdate) {
      this.onUpdate({
        active: this.active,
        currentStep: this.currentStep,
        totalSteps: this.events.length,
        currentEvent: clamped > 0 ? this.events[clamped - 1] : null,
        engine: this.sandbox,
        isPlaying: Boolean(this.timer)
      });
    }
  }

  _applyEvent(eng, ev) {
    switch (ev.actionType) {
      case 'VISIT_PAGE':
        eng.visit(ev.page || '');
        break;
      case 'BACK':
        eng.back();
        break;
      case 'FORWARD':
        eng.forward();
        break;
      case 'OPEN_TAB':
        eng.openTab(ev.page || 'about:newtab');
        break;
      case 'SWITCH_TAB':
        eng.switchTab(ev.tabId);
        break;
      case 'NEXT_TAB':
        eng.nextTab();
        break;
      case 'PREV_TAB':
        eng.prevTab();
        break;
      case 'CLOSE_TAB':
        eng.closeTab(ev.tabId);
        break;
      case 'REOPEN_TAB':
        eng.reopenClosedTab();
        break;
      case 'CLEAR_HISTORY':
        eng.clearActiveTabHistory();
        break;
    }
  }

  play() {
    if (!this.active || this.timer) return;
    if (this.currentStep >= this.events.length) {
      this.stepTo(0);
    }
    this.timer = setInterval(() => {
      if (this.currentStep >= this.events.length) {
        this.pause();
        return;
      }
      this.stepTo(this.currentStep + 1);
    }, this.speedMs);
    this.stepTo(this.currentStep);
  }

  pause() {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
      this.stepTo(this.currentStep);
    }
  }

  setSpeed(ms) {
    this.speedMs = ms;
    if (this.timer) {
      this.pause();
      this.play();
    }
  }

  exit() {
    this.pause();
    this.active = false;
    this.sandbox = null;
    if (this.onUpdate) {
      this.onUpdate({ active: false });
    }
  }
}

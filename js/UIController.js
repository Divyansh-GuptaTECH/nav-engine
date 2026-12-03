import { NEW_TAB_URL } from './Tab.js';
import { ReplayController } from './ReplayController.js';
import { TestRunner } from './TestRunner.js';

/**
 * UIController — Connects DOM events to BrowserEngine and renders state snapshots.
 * Never mutates stacks directly; all state changes flow strictly through BrowserEngine.
 */
export class UIController {
  constructor(engine) {
    this.engine = engine;
    this.testRunner = new TestRunner();
    this.lastTestResults = null;
    this.activeInspectorTab = 'stacks';
    this.logFilter = 'ALL';
    this.demoTimers = [];

    this.replay = new ReplayController((state) => this._handleReplayUpdate(state));
    this.replayState = { active: false };

    this._cacheElements();
    this._bindEvents();
    this.render();

    if (this.engine.pendingRecoverySnapshot) {
      this._openRecoveryModal(this.engine.pendingRecoverySnapshot);
    }
  }

  _cacheElements() {
    this.el = {
      tabStrip: document.getElementById('tabStrip'),
      btnPrevTab: document.getElementById('btnPrevTab'),
      btnNextTab: document.getElementById('btnNextTab'),
      btnNewTab: document.getElementById('btnNewTab'),
      btnReopenTab: document.getElementById('btnReopenTab'),
      btnBack: document.getElementById('btnBack'),
      btnForward: document.getElementById('btnForward'),
      urlForm: document.getElementById('urlForm'),
      urlInput: document.getElementById('urlInput'),
      quickChips: document.getElementById('quickChips'),
      pageView: document.getElementById('pageView'),
      statusBanner: document.getElementById('statusBanner'),
      validationBadge: document.getElementById('validationBadge'),
      inspectorTabs: document.querySelectorAll('.inspector-tab'),
      inspectorBody: document.getElementById('inspectorBody'),
      btnDemo: document.getElementById('btnDemo'),
      btnReplay: document.getElementById('btnReplay'),
      btnQuit: document.getElementById('btnQuit'),
      btnCrash: document.getElementById('btnCrash'),
      btnClearHistory: document.getElementById('btnClearHistory'),
      btnReset: document.getElementById('btnReset'),
      btnInspectJson: document.getElementById('btnInspectJson'),
      replayBar: document.getElementById('replayBar'),
      replaySlider: document.getElementById('replaySlider'),
      replayLabel: document.getElementById('replayLabel'),
      btnReplayPlay: document.getElementById('btnReplayPlay'),
      btnReplayStepBack: document.getElementById('btnReplayStepBack'),
      btnReplayStepFwd: document.getElementById('btnReplayStepFwd'),
      btnReplayExit: document.getElementById('btnReplayExit'),
      closedScreen: document.getElementById('closedScreen'),
      closedScreenMsg: document.getElementById('closedScreenMsg'),
      btnRelaunch: document.getElementById('btnRelaunch'),
      recoveryModal: document.getElementById('recoveryModal'),
      recoverySubtitle: document.getElementById('recoverySubtitle'),
      recoveryList: document.getElementById('recoveryList'),
      btnRecoverSelected: document.getElementById('btnRecoverSelected'),
      btnStartFresh: document.getElementById('btnStartFresh'),
      jsonModal: document.getElementById('jsonModal'),
      jsonOutput: document.getElementById('jsonOutput'),
      btnCloseJson: document.getElementById('btnCloseJson')
    };
  }

  _bindEvents() {
    this.el.urlForm.addEventListener('submit', (e) => {
      e.preventDefault();
      if (this.replayState.active) return;
      const res = this.engine.visit(this.el.urlInput.value);
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnBack.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.back();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnForward.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.forward();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnNewTab.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.openTab();
      this._showToast(res.message, res.success);
      this.render();
      this.el.urlInput.focus();
    });

    this.el.btnPrevTab.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.prevTab();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnNextTab.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.nextTab();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnReopenTab.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.reopenClosedTab();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.quickChips.addEventListener('click', (e) => {
      const btn = e.target.closest('[data-url]');
      if (!btn || this.replayState.active) return;
      const res = this.engine.visit(btn.dataset.url);
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.inspectorTabs.forEach((btn) => {
      btn.addEventListener('click', () => {
        this.activeInspectorTab = btn.dataset.tab;
        this.render();
      });
    });

    this.el.btnDemo.addEventListener('click', () => this._runDemo());
    this.el.btnReplay.addEventListener('click', () => {
      if (this.replayState.active) {
        this.replay.exit();
      } else {
        this.replay.start(this.engine.logger.getAll());
      }
    });

    this.el.btnReplayPlay.addEventListener('click', () => {
      if (this.replayState.isPlaying) this.replay.pause();
      else this.replay.play();
    });
    this.el.btnReplayStepBack.addEventListener('click', () => this.replay.stepTo(this.replay.currentStep - 1));
    this.el.btnReplayStepFwd.addEventListener('click', () => this.replay.stepTo(this.replay.currentStep + 1));
    this.el.replaySlider.addEventListener('input', (e) => this.replay.stepTo(Number(e.target.value)));
    this.el.btnReplayExit.addEventListener('click', () => this.replay.exit());

    this.el.btnQuit.addEventListener('click', () => this._triggerClose('QUIT'));
    this.el.btnCrash.addEventListener('click', () => this._triggerClose('CRASHED'));
    this.el.btnRelaunch.addEventListener('click', () => {
      this.el.closedScreen.classList.add('hidden');
      if (this.engine.pendingRecoverySnapshot) {
        this._openRecoveryModal(this.engine.pendingRecoverySnapshot);
      }
    });

    this.el.btnRecoverSelected.addEventListener('click', () => {
      const checked = Array.from(this.el.recoveryList.querySelectorAll('input:checked')).map((i) => i.value);
      if (checked.length === 0) {
        this._showToast('Select at least one tab or click Start Fresh.', false);
        return;
      }
      const res = this.engine.recoverSession(checked);
      this.el.recoveryModal.classList.add('hidden');
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnStartFresh.addEventListener('click', () => {
      this.engine.discardRecoveryAndStartFresh();
      this.el.recoveryModal.classList.add('hidden');
      this._showToast('Started a fresh browser session.', true);
      this.render();
    });

    this.el.btnClearHistory.addEventListener('click', () => {
      if (this.replayState.active) return;
      const res = this.engine.clearActiveTabHistory();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnReset.addEventListener('click', () => {
      if (confirm('Reset browser? This clears all open tabs, stacks, and action logs.')) {
        this._stopDemo();
        if (this.replayState.active) this.replay.exit();
        this.engine.resetBrowser();
        this._showToast('Browser reset cleanly.', true);
        this.render();
      }
    });

    this.el.btnInspectJson.addEventListener('click', () => {
      this.el.jsonOutput.textContent = JSON.stringify(this._activeEngine().getFullStateSnapshot(), null, 2);
      this.el.jsonModal.classList.remove('hidden');
    });
    this.el.btnCloseJson.addEventListener('click', () => this.el.jsonModal.classList.add('hidden'));

    // Keyboard shortcuts: Alt+[ / Alt+] cycle tabs, Alt+Shift+T reopen closed tab
    window.addEventListener('keydown', (e) => {
      if (this.replayState.active) return;
      if (e.altKey && e.key === '[') {
        e.preventDefault();
        this.engine.prevTab();
        this.render();
      } else if (e.altKey && e.key === ']') {
        e.preventDefault();
        this.engine.nextTab();
        this.render();
      } else if (e.altKey && e.shiftKey && e.key.toLowerCase() === 't') {
        e.preventDefault();
        this.engine.reopenClosedTab();
        this.render();
      }
    });
  }

  _activeEngine() {
    return this.replayState.active && this.replayState.engine ? this.replayState.engine : this.engine;
  }

  _handleReplayUpdate(state) {
    this.replayState = state;
    this.el.replayBar.classList.toggle('hidden', !state.active);
    if (state.active) {
      this.el.replaySlider.max = String(state.totalSteps);
      this.el.replaySlider.value = String(state.currentStep);
      this.el.btnReplayPlay.textContent = state.isPlaying ? 'Pause' : 'Play';
      const evDesc = state.currentEvent
        ? `#${state.currentEvent.actionNumber} ${state.currentEvent.actionType} ${state.currentEvent.page || state.currentEvent.tabId || ''}`
        : 'Initial State';
      this.el.replayLabel.textContent = `Step ${state.currentStep}/${state.totalSteps}: ${evDesc}`;
    }
    this.render();
  }

  _triggerClose(mode) {
    this._stopDemo();
    if (this.replayState.active) this.replay.exit();
    this.engine.quitSession(mode);
    this.el.closedScreenMsg.textContent =
      mode === 'CRASHED'
        ? 'Unexpected crash simulated! Your tabs and exact LIFO stacks were safely snapshotted in localStorage.'
        : 'Browser closed cleanly. Relaunch to test Selective Tab Recovery.';
    this.el.closedScreen.classList.remove('hidden');
  }

  _openRecoveryModal(snapshot) {
    const modeLabel = snapshot.sessionStatus === 'CRASHED' ? 'Unexpected Crash Detected' : 'Previous Session Available';
    this.el.recoverySubtitle.textContent = `${modeLabel} · Saved ${new Date(snapshot.savedAt).toLocaleTimeString()} · Pick which tabs (with stacks) to restore:`;
    this.el.recoveryList.innerHTML = snapshot.tabs
      .map(
        (t) => `
        <label class="recovery-item">
          <input type="checkbox" value="${t.id}" checked />
          <div>
            <strong>${this._esc(t.id)} — ${this._esc(t.currentPage)}</strong>
            <div class="muted">Back Stack: ${t.backStack.length} · Forward Stack: ${t.forwardStack.length}</div>
          </div>
        </label>`
      )
      .join('');
    this.el.recoveryModal.classList.remove('hidden');
  }

  _stopDemo() {
    this.demoTimers.forEach((id) => clearTimeout(id));
    this.demoTimers = [];
  }

  _runDemo() {
    this._stopDemo();
    if (this.replayState.active) this.replay.exit();
    this.engine.resetBrowser();
    this.render();

    const steps = [
      () => this.engine.visit('google.com'),
      () => this.engine.visit('youtube.com'),
      () => this.engine.visit('wikipedia.org'),
      () => this.engine.back(),
      () => this.engine.back(),
      () => this.engine.visit('amazon.in'), // Proves Forward Stack gets cleared!
      () => this.engine.openTab(),
      () => this.engine.visit('github.com'),
      () => this.engine.visit('leetcode.com'),
      () => this.engine.switchTab('tab_1')
    ];

    steps.forEach((stepFn, i) => {
      const id = setTimeout(() => {
        const res = stepFn();
        this._showToast(`Demo: ${res.message}`, res.success);
        this.render();
      }, (i + 1) * 550);
      this.demoTimers.push(id);
    });
  }

  _showToast(msg, ok = true) {
    this.el.statusBanner.textContent = msg;
    this.el.statusBanner.className = `status-banner ${ok ? 'ok' : 'warn'}`;
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  render() {
    const eng = this._activeEngine();
    const activeTab = eng.getActiveTab();

    // 1. Tabs strip
    this.el.tabStrip.innerHTML = '';
    for (const tab of eng.tabs.values()) {
      const chip = document.createElement('div');
      chip.className = `tab-chip ${tab.id === eng.activeTabId ? 'active' : ''}`;
      chip.innerHTML = `
        <span class="tab-label" title="${this._esc(tab.currentPage)}">${this._esc(tab.getDisplayTitle())}</span>
        <button class="tab-close" title="Close tab" aria-label="Close ${this._esc(tab.id)}">&times;</button>
      `;
      chip.addEventListener('click', (e) => {
        if (this.replayState.active) return;
        if (e.target.closest('.tab-close')) {
          const res = this.engine.closeTab(tab.id);
          this._showToast(res.message, res.success);
        } else {
          const res = this.engine.switchTab(tab.id);
          this._showToast(res.message, res.success);
        }
        this.render();
      });
      this.el.tabStrip.appendChild(chip);
    }

    // 2. Navigation controls & address bar
    this.el.urlInput.value = activeTab && activeTab.currentPage !== NEW_TAB_URL ? activeTab.currentPage : '';
    this.el.btnBack.dataset.empty = String(!activeTab || activeTab.backStack.isEmpty());
    this.el.btnForward.dataset.empty = String(!activeTab || activeTab.forwardStack.isEmpty());
    this.el.btnReopenTab.textContent = `↺ Reopen (${eng.closedTabsStack.size()})`;

    // 3. Validation badge
    const v = eng.lastValidation;
    if (v) {
      this.el.validationBadge.textContent = `${v.status} (${v.passed}/${v.total})`;
      this.el.validationBadge.className = `val-badge ${v.status === 'PASS' ? 'pass' : 'fail'}`;
    }

    // 4. Simulated page viewport
    if (!activeTab) {
      this.el.pageView.innerHTML = `<div class="page-card error"><h2>Dangling Active Tab</h2><p>activeTabId "${this._esc(eng.activeTabId)}" does not point to any open tab.</p></div>`;
    } else if (activeTab.currentPage === NEW_TAB_URL) {
      this.el.pageView.innerHTML = `
        <div class="page-card newtab">
          <div class="pill">${this._esc(activeTab.id)} · New Tab</div>
          <h2>NavEngine Browser Simulator</h2>
          <p>Enter any URL above or click a quick-visit chip to observe live LIFO stack transitions and 12-invariant validation.</p>
        </div>`;
    } else {
      this.el.pageView.innerHTML = `
        <div class="page-card">
          <div class="pill">${this._esc(activeTab.id)} · Simulated Page</div>
          <h2 class="page-url">${this._esc(activeTab.currentPage)}</h2>
          <div class="page-metrics">
            <span>Back Stack: <strong>${activeTab.backStack.size()}</strong></span>
            <span>Forward Stack: <strong>${activeTab.forwardStack.size()}</strong></span>
            <span>Open Tabs: <strong>${eng.tabs.size}</strong></span>
          </div>
        </div>`;
    }

    // 5. Inspector tabs & body
    this.el.inspectorTabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === this.activeInspectorTab));
    this._renderInspector(eng, activeTab);
  }

  _renderInspector(eng, activeTab) {
    if (this.activeInspectorTab === 'stacks') {
      const backItems = activeTab ? activeTab.backStack.toArray().reverse() : [];
      const fwdItems = activeTab ? activeTab.forwardStack.toArray().reverse() : [];
      const closedItems = eng.closedTabsStack.toArray().reverse();

      const renderList = (items, emptyText) =>
        items.length === 0
          ? `<div class="empty-slot">${emptyText}</div>`
          : items
              .map(
                (item, idx) =>
                  `<div class="stack-item ${idx === 0 ? 'top' : ''}">${idx === 0 ? '<span class="top-tag">TOP</span>' : ''}${this._esc(item)}</div>`
              )
              .join('');

      this.el.inspectorBody.innerHTML = `
        <div class="stacks-grid">
          <div class="stack-col">
            <h4>Back Stack (LIFO · ${backItems.length})</h4>
            ${renderList(backItems, 'Empty')}
          </div>
          <div class="stack-col current">
            <h4>Current Page</h4>
            <div class="stack-item current-box">${this._esc(activeTab ? activeTab.currentPage : 'NONE')}</div>
          </div>
          <div class="stack-col">
            <h4>Forward Stack (LIFO · ${fwdItems.length})</h4>
            ${renderList(fwdItems, 'Empty')}
          </div>
        </div>
        <div class="closed-strip">
          <strong>Closed Tabs Stack (${closedItems.length}):</strong>
          ${closedItems.length === 0 ? '<span class="muted">None</span>' : closedItems.map((t) => `<span class="mini-pill">${this._esc(t.id)}: ${this._esc(t.getDisplayTitle())}</span>`).join('')}
        </div>`;
    } else if (this.activeInspectorTab === 'validation') {
      const v = eng.lastValidation;
      this.el.inspectorBody.innerHTML = `
        <div class="toolbar-row">
          <span class="muted">Prove validation is real — inject a structural bug:</span>
          <div class="btn-row">
            <button class="btn danger" data-corrupt="dangling_tab">Dangling Active Tab</button>
            <button class="btn danger" data-corrupt="shared_stack">Shared Stack Ref</button>
            <button class="btn danger" data-corrupt="null_entry">Null Stack Entry</button>
            ${eng.isCorrupted ? '<button class="btn primary" id="btnRestoreHealthy">Restore Healthy State</button>' : ''}
          </div>
        </div>
        <div class="checks-list">
          ${v.checks
            .map(
              (c) => `
            <div class="check-row ${c.passed ? 'pass' : 'fail'}">
              <span class="check-pill">${c.passed ? 'PASS' : 'FAIL'}</span>
              <div>
                <strong>${this._esc(c.name)}</strong>
                <div class="muted">${this._esc(c.detail)}</div>
              </div>
            </div>`
            )
            .join('')}
        </div>`;

      this.el.inspectorBody.querySelectorAll('[data-corrupt]').forEach((btn) => {
        btn.addEventListener('click', () => {
          if (this.replayState.active) return;
          const res = this.engine.simulateCorruption(btn.dataset.corrupt);
          this._showToast(res.message, false);
          this.render();
        });
      });

      const restoreBtn = document.getElementById('btnRestoreHealthy');
      if (restoreBtn) {
        restoreBtn.addEventListener('click', () => {
          const res = this.engine.restoreFromCorruption();
          this._showToast(res.message, true);
          this.render();
        });
      }
    } else if (this.activeInspectorTab === 'log') {
      const entries = eng.logger.filter(this.logFilter).slice().reverse();
      this.el.inspectorBody.innerHTML = `
        <div class="toolbar-row">
          <div class="btn-row">
            ${['ALL', 'SUCCESS', 'FAILED', 'VISIT_PAGE', 'BACK', 'FORWARD', 'SWITCH_TAB']
              .map((f) => `<button class="btn ${this.logFilter === f ? 'primary' : ''}" data-filter="${f}">${f}</button>`)
              .join('')}
          </div>
          <button class="btn" id="btnExportLog">Export JSON</button>
        </div>
        <div class="log-list">
          ${entries
            .map(
              (e) => `
            <div class="log-row ${e.success ? 'ok' : 'fail'}">
              <span class="log-num">#${e.actionNumber}</span>
              <span class="log-type">${this._esc(e.actionType)}</span>
              <span class="log-msg">${this._esc(e.message)}</span>
              <span class="log-tab">${this._esc(e.tabId || '-')}</span>
              <span class="log-status">${e.success ? 'OK' : 'REJECTED'}</span>
            </div>`
            )
            .join('')}
        </div>`;

      this.el.inspectorBody.querySelectorAll('[data-filter]').forEach((b) => {
        b.addEventListener('click', () => {
          this.logFilter = b.dataset.filter;
          this.render();
        });
      });

      const exportBtn = document.getElementById('btnExportLog');
      if (exportBtn) {
        exportBtn.addEventListener('click', () => {
          const blob = new Blob([eng.logger.exportJSON()], { type: 'application/json' });
          const a = document.createElement('a');
          a.href = URL.createObjectURL(blob);
          a.download = 'navengine-action-log.json';
          a.click();
        });
      }
    } else if (this.activeInspectorTab === 'tests') {
      const res = this.lastTestResults;
      const passedCount = res ? res.filter((r) => r.passed).length : 0;
      this.el.inspectorBody.innerHTML = `
        <div class="toolbar-row">
          <strong>${res ? `${passedCount}/${res.length} Tests Passed` : '16 Isolated Automated Engine Tests'}</strong>
          <button class="btn primary" id="btnRunTests">Run All 16 Tests</button>
        </div>
        <div class="checks-list">
          ${
            !res
              ? '<div class="empty-slot">Click "Run All 16 Tests" to verify every navigation, tab isolation, validation, and recovery invariant.</div>'
              : res
                  .map(
                    (r) => `
                <div class="check-row ${r.passed ? 'pass' : 'fail'}">
                  <span class="check-pill">${r.passed ? 'PASS' : 'FAIL'}</span>
                  <div>
                    <strong>${this._esc(r.id)}: ${this._esc(r.name)}</strong>
                    <div class="muted">${r.passed ? `Verified in ${r.durationMs}ms` : this._esc(r.error)}</div>
                  </div>
                </div>`
                  )
                  .join('')
          }
        </div>`;

      document.getElementById('btnRunTests').addEventListener('click', () => {
        this.lastTestResults = this.testRunner.runAll();
        const ok = this.lastTestResults.every((r) => r.passed);
        this._showToast(`Automated Suite: ${this.lastTestResults.filter((r) => r.passed).length}/${this.lastTestResults.length} passed.`, ok);
        this.render();
      });
    }
  }
}

import { NEW_TAB_URL } from './Tab.js';
import { ReplayController } from './ReplayController.js';
import { TestRunner } from './TestRunner.js';

const SITE_PROFILES = {
  'google.com': {
    color: '#4285f4',
    letter: 'G',
    title: 'Google Search',
    subtitle: 'Simulated Search Engine · Click any result to push a new page onto the Back Stack',
    links: [
      { label: 'Wikipedia: Stack (Abstract Data Type)', url: 'wikipedia.org/wiki/Stack' },
      { label: 'YouTube: Browser History DSA Explained', url: 'youtube.com/watch?v=lifo-stacks' },
      { label: 'GitHub: NavEngine Repository', url: 'github.com/Divyansh-GuptaTECH/nav-engine' }
    ]
  },
  'youtube.com': {
    color: '#ef4444',
    letter: '▶',
    title: 'YouTube',
    subtitle: 'Simulated Video Feed · Watch how navigating deeper grows your Back Stack',
    links: [
      { label: 'Up Next: Data Structures in 10 Minutes', url: 'youtube.com/watch?v=dsa-10min' },
      { label: 'Up Next: Building Chrome Extensions MV3', url: 'youtube.com/watch?v=chrome-mv3' },
      { label: 'Open Docs on GitHub', url: 'github.com/chrome-extensions' }
    ]
  },
  'wikipedia.org': {
    color: '#475569',
    letter: 'W',
    title: 'Wikipedia — The Free Encyclopedia',
    subtitle: 'Simulated Article View · Try going Back and clicking a different wiki link to test Forward Stack wipe',
    links: [
      { label: 'LIFO (Computing)', url: 'wikipedia.org/wiki/LIFO' },
      { label: 'Web Browser Engine', url: 'wikipedia.org/wiki/Browser_engine' },
      { label: 'Invariant (Computer Science)', url: 'wikipedia.org/wiki/Invariant' }
    ]
  },
  'amazon.in': {
    color: '#f59e0b',
    letter: 'a',
    title: 'Amazon India',
    subtitle: 'Simulated Storefront · Browse categories to test fresh navigation & forward invalidation',
    links: [
      { label: 'Mechanical Keyboards', url: 'amazon.in/mechanical-keyboards' },
      { label: 'MacBook Air Accessories', url: 'amazon.in/macbook-accessories' },
      { label: 'Shopping Cart', url: 'amazon.in/cart' }
    ]
  },
  'github.com': {
    color: '#1e293b',
    letter: 'GH',
    title: 'GitHub',
    subtitle: 'Simulated Code Host · Inspect repositories and pull requests',
    links: [
      { label: 'Divyansh-GuptaTECH / nav-engine', url: 'github.com/Divyansh-GuptaTECH/nav-engine' },
      { label: 'Issues & Invariant Checks', url: 'github.com/Divyansh-GuptaTECH/nav-engine/issues' },
      { label: 'Practice on LeetCode', url: 'leetcode.com/problems/design-browser-history' }
    ]
  },
  'leetcode.com': {
    color: '#eab308',
    letter: 'LC',
    title: 'LeetCode — #1472 Design Browser History',
    subtitle: 'Simulated Coding Judge · Classic Two-Stack (Back + Forward) O(1) Navigation Problem',
    links: [
      { label: 'Submissions', url: 'leetcode.com/submissions' },
      { label: 'Editorial: Two-Stack Approach', url: 'leetcode.com/editorial/two-stacks' },
      { label: 'Back to Google', url: 'google.com' }
    ]
  }
};

function getDomainColor(url) {
  if (!url || url === NEW_TAB_URL) return '#94a3b8';
  const base = url.split('/')[0].toLowerCase().replace(/^www\./, '');
  if (SITE_PROFILES[base]) return SITE_PROFILES[base].color;
  const palette = ['#2563eb', '#7c3aed', '#0891b2', '#059669', '#ea580c', '#db2777'];
  let hash = 0;
  for (let i = 0; i < base.length; i++) hash = base.charCodeAt(i) + ((hash << 5) - hash);
  return palette[Math.abs(hash) % palette.length];
}

/**
 * UIController — Connects DOM events to BrowserEngine and renders the polished desktop UI.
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
    this._initTheme();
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
      reopenLabel: document.getElementById('reopenLabel'),
      btnBack: document.getElementById('btnBack'),
      btnForward: document.getElementById('btnForward'),
      urlForm: document.getElementById('urlForm'),
      urlInput: document.getElementById('urlInput'),
      quickChips: document.getElementById('quickChips'),
      pageView: document.getElementById('pageView'),
      statusBanner: document.getElementById('statusBanner'),
      validationBadge: document.getElementById('validationBadge'),
      validationBadgeText: document.getElementById('validationBadgeText'),
      inspectorTabs: document.querySelectorAll('.inspector-tab'),
      inspectorBody: document.getElementById('inspectorBody'),
      badgeStacks: document.getElementById('badgeStacks'),
      badgeVal: document.getElementById('badgeVal'),
      badgeLog: document.getElementById('badgeLog'),
      badgeTests: document.getElementById('badgeTests'),
      btnDemo: document.getElementById('btnDemo'),
      btnReplay: document.getElementById('btnReplay'),
      btnSessionMenu: document.getElementById('btnSessionMenu'),
      sessionMenu: document.getElementById('sessionMenu'),
      btnThemeToggle: document.getElementById('btnThemeToggle'),
      themeIconSun: document.getElementById('themeIconSun'),
      themeIconMoon: document.getElementById('themeIconMoon'),
      btnQuit: document.getElementById('btnQuit'),
      btnCrash: document.getElementById('btnCrash'),
      btnClearHistory: document.getElementById('btnClearHistory'),
      btnReset: document.getElementById('btnReset'),
      btnInspectJson: document.getElementById('btnInspectJson'),
      replayBar: document.getElementById('replayBar'),
      replaySlider: document.getElementById('replaySlider'),
      replayLabel: document.getElementById('replayLabel'),
      replaySpeed: document.getElementById('replaySpeed'),
      btnReplayPlay: document.getElementById('btnReplayPlay'),
      btnReplayStepBack: document.getElementById('btnReplayStepBack'),
      btnReplayStepFwd: document.getElementById('btnReplayStepFwd'),
      btnReplayExit: document.getElementById('btnReplayExit'),
      closedScreen: document.getElementById('closedScreen'),
      closedScreenTitle: document.getElementById('closedScreenTitle'),
      closedScreenMsg: document.getElementById('closedScreenMsg'),
      closedScreenIcon: document.getElementById('closedScreenIcon'),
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

  _initTheme() {
    let saved = 'light';
    try {
      saved = localStorage.getItem('navengine_theme') || 'light';
    } catch {
      saved = 'light';
    }
    this._applyTheme(saved);
  }

  _applyTheme(theme) {
    const mode = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', mode);
    this.el.themeIconSun.classList.toggle('hidden', mode === 'dark');
    this.el.themeIconMoon.classList.toggle('hidden', mode === 'light');
    try {
      localStorage.setItem('navengine_theme', mode);
    } catch {
      // Ignore storage error
    }
  }

  _closeDropdown() {
    this.el.sessionMenu.classList.add('hidden');
    this.el.btnSessionMenu.setAttribute('aria-expanded', 'false');
  }

  _bindEvents() {
    // Theme toggle
    this.el.btnThemeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme');
      this._applyTheme(current === 'dark' ? 'light' : 'dark');
    });

    // Session dropdown toggle
    this.el.btnSessionMenu.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = !this.el.sessionMenu.classList.contains('hidden');
      this.el.sessionMenu.classList.toggle('hidden', isOpen);
      this.el.btnSessionMenu.setAttribute('aria-expanded', String(!isOpen));
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#sessionDropdown')) {
        this._closeDropdown();
      }
    });

    // Clicking top validation badge jumps straight to Validation tab
    this.el.validationBadge.addEventListener('click', () => {
      this.activeInspectorTab = 'validation';
      this.render();
    });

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

    // Delegate clicks on simulated links inside viewport
    this.el.pageView.addEventListener('click', (e) => {
      const linkBtn = e.target.closest('[data-sim-visit]');
      if (!linkBtn || this.replayState.active) return;
      const res = this.engine.visit(linkBtn.dataset.simVisit);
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
      if (this.replayState.active) this.replay.exit();
      else this.replay.start(this.engine.logger.getAll());
    });

    this.el.btnReplayPlay.addEventListener('click', () => {
      if (this.replayState.isPlaying) this.replay.pause();
      else this.replay.play();
    });
    this.el.btnReplayStepBack.addEventListener('click', () => this.replay.stepTo(this.replay.currentStep - 1));
    this.el.btnReplayStepFwd.addEventListener('click', () => this.replay.stepTo(this.replay.currentStep + 1));
    this.el.replaySlider.addEventListener('input', (e) => this.replay.stepTo(Number(e.target.value)));
    this.el.replaySpeed.addEventListener('change', (e) => this.replay.setSpeed(Number(e.target.value)));
    this.el.btnReplayExit.addEventListener('click', () => this.replay.exit());

    this.el.btnQuit.addEventListener('click', () => {
      this._closeDropdown();
      this._triggerClose('QUIT');
    });
    this.el.btnCrash.addEventListener('click', () => {
      this._closeDropdown();
      this._triggerClose('CRASHED');
    });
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
      this._closeDropdown();
      if (this.replayState.active) return;
      const res = this.engine.clearActiveTabHistory();
      this._showToast(res.message, res.success);
      this.render();
    });

    this.el.btnReset.addEventListener('click', () => {
      this._closeDropdown();
      if (confirm('Reset browser? This clears all open tabs, stacks, and action logs.')) {
        this._stopDemo();
        if (this.replayState.active) this.replay.exit();
        this.engine.resetBrowser();
        this._showToast('Browser reset cleanly.', true);
        this.render();
      }
    });

    this.el.btnInspectJson.addEventListener('click', () => {
      this._closeDropdown();
      this.el.jsonOutput.textContent = JSON.stringify(this._activeEngine().getFullStateSnapshot(), null, 2);
      this.el.jsonModal.classList.remove('hidden');
    });
    this.el.btnCloseJson.addEventListener('click', () => this.el.jsonModal.classList.add('hidden'));
    this.el.jsonModal.addEventListener('click', (e) => {
      if (e.target === this.el.jsonModal) this.el.jsonModal.classList.add('hidden');
    });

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
      this.el.replayLabel.textContent = `Step ${state.currentStep}/${state.totalSteps} · ${evDesc}`;
    }
    this.render();
  }

  _triggerClose(mode) {
    this._stopDemo();
    if (this.replayState.active) this.replay.exit();
    this.engine.quitSession(mode);
    const isCrash = mode === 'CRASHED';
    this.el.closedScreenIcon.textContent = isCrash ? '⚡' : '⏻';
    this.el.closedScreenTitle.textContent = isCrash ? 'Unexpected Crash Simulated' : 'Browser Closed Cleanly';
    this.el.closedScreenMsg.textContent = isCrash
      ? 'Your open tabs and exact Back/Forward LIFO stacks were snapshotted in localStorage. Relaunch to test Selective Crash Recovery.'
      : 'Your session snapshot was saved. Relaunch to cherry-pick which tabs to restore.';
    this.el.closedScreen.classList.remove('hidden');
  }

  _openRecoveryModal(snapshot) {
    const modeLabel = snapshot.sessionStatus === 'CRASHED' ? 'Unexpected Crash Detected' : 'Previous Session Saved';
    this.el.recoverySubtitle.textContent = `${modeLabel} · ${new Date(snapshot.savedAt).toLocaleTimeString()} · Select tabs to restore with exact stacks:`;
    this.el.recoveryList.innerHTML = snapshot.tabs
      .map(
        (t) => `
        <label class="recovery-item">
          <input type="checkbox" value="${this._esc(t.id)}" checked />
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
      () => this.engine.visit('amazon.in'),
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
      }, (i + 1) * 580);
      this.demoTimers.push(id);
    });
  }

  _showToast(msg, ok = true) {
    this.el.statusBanner.textContent = msg;
    this.el.statusBanner.className = `status-pill ${ok ? 'ok' : 'warn'}`;
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  _renderViewport(eng, activeTab) {
    if (!activeTab) {
      return `
        <div class="sim-error-card">
          <h2>Dangling Active Tab Detected</h2>
          <p><code>activeTabId</code> is pointing to <strong>${this._esc(eng.activeTabId)}</strong>, which does not exist. Open the Consistency Validator tab to inspect and restore.</p>
        </div>`;
    }

    if (activeTab.currentPage === NEW_TAB_URL) {
      const shortcuts = [
        { label: 'Google', url: 'google.com', color: '#4285f4', icon: 'G' },
        { label: 'YouTube', url: 'youtube.com', color: '#ef4444', icon: '▶' },
        { label: 'Wikipedia', url: 'wikipedia.org', color: '#475569', icon: 'W' },
        { label: 'Amazon', url: 'amazon.in', color: '#f59e0b', icon: 'a' },
        { label: 'GitHub', url: 'github.com', color: '#1e293b', icon: 'GH' },
        { label: 'LeetCode', url: 'leetcode.com', color: '#eab308', icon: 'LC' }
      ];
      return `
        <div class="vp-topbar">
          <span class="vp-badge">Simulated Viewport · ${this._esc(activeTab.id)}</span>
          <span class="vp-badge">about:newtab</span>
        </div>
        <div class="newtab-hero">
          <h2>Start Navigating</h2>
          <p>Click any site below or enter a URL in the address bar to watch LIFO stacks update in real time.</p>
          <div class="shortcut-grid">
            ${shortcuts
              .map(
                (s) => `
              <button class="shortcut-tile" data-sim-visit="${s.url}">
                <div class="shortcut-avatar" style="background:${s.color}">${s.icon}</div>
                <span>${s.label}</span>
              </button>`
              )
              .join('')}
          </div>
          <div class="newtab-stats">
            <span>Open Tabs: <strong>${eng.tabs.size}</strong></span>
            <span>Logged Actions: <strong>${eng.logger.getAll().length}</strong></span>
            <span>Invariants: <strong>${eng.lastValidation ? `${eng.lastValidation.passed}/${eng.lastValidation.total}` : '12/12'}</strong></span>
          </div>
        </div>`;
    }

    const baseDomain = activeTab.currentPage.split('/')[0].toLowerCase().replace(/^www\./, '');
    const profile = SITE_PROFILES[baseDomain] || {
      color: getDomainColor(activeTab.currentPage),
      letter: (baseDomain[0] || 'P').toUpperCase(),
      title: activeTab.currentPage,
      subtitle: 'Simulated Page · Click a link below to navigate deeper and observe LIFO stack operations',
      links: [
        { label: `${baseDomain}/docs`, url: `${baseDomain}/docs` },
        { label: `${baseDomain}/about`, url: `${baseDomain}/about` },
        { label: 'Visit google.com', url: 'google.com' }
      ]
    };

    const backTop = activeTab.backStack.peek();
    const fwdTop = activeTab.forwardStack.peek();

    return `
      <div class="vp-topbar">
        <span class="vp-badge">Simulated Viewport · ${this._esc(activeTab.id)}</span>
        <div class="vp-trail">
          ${backTop ? `<span>${this._esc(backTop)}</span><span>→</span>` : ''}
          <span class="trail-current">${this._esc(activeTab.currentPage)}</span>
          ${fwdTop ? `<span>→</span><span>${this._esc(fwdTop)}</span>` : ''}
        </div>
      </div>
      <div class="sim-site-card">
        <div class="sim-site-head">
          <div class="sim-site-identity">
            <div class="sim-site-icon" style="background:${profile.color}">${this._esc(profile.letter)}</div>
            <div>
              <h2>${this._esc(profile.title)}</h2>
              <p>${this._esc(profile.subtitle)}</p>
            </div>
          </div>
          <div class="sim-kpis">
            <span class="kpi-chip">Back: <strong>${activeTab.backStack.size()}</strong></span>
            <span class="kpi-chip">Forward: <strong>${activeTab.forwardStack.size()}</strong></span>
          </div>
        </div>
        <div class="sim-links-row">
          <span class="muted" style="font-size:12px;font-weight:600;">Simulated Links:</span>
          ${profile.links
            .map(
              (l) => `<button class="sim-link-btn" data-sim-visit="${this._esc(l.url)}">${this._esc(l.label)} ↗</button>`
            )
            .join('')}
        </div>
      </div>`;
  }

  render() {
    const eng = this._activeEngine();
    const activeTab = eng.getActiveTab();

    // 1. Tab strip
    this.el.tabStrip.innerHTML = '';
    for (const tab of eng.tabs.values()) {
      const chip = document.createElement('div');
      chip.className = `tab-chip ${tab.id === eng.activeTabId ? 'active' : ''}`;
      chip.setAttribute('role', 'tab');
      chip.setAttribute('aria-selected', String(tab.id === eng.activeTabId));
      const dotColor = getDomainColor(tab.currentPage);
      chip.innerHTML = `
        <span class="tab-fav" style="background:${dotColor}"></span>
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
    const closedCount = eng.closedTabsStack.size();
    this.el.reopenLabel.textContent = `Reopen (${closedCount})`;
    this.el.btnReopenTab.classList.toggle('has-items', closedCount > 0);

    // 3. Validation badge & DevTools count pills
    const v = eng.lastValidation;
    if (v) {
      const isPass = v.status === 'PASS';
      this.el.validationBadge.className = `val-pill ${isPass ? 'pass' : 'fail'}`;
      this.el.validationBadgeText.textContent = `${v.status} · ${v.passed}/${v.total}`;
      this.el.badgeVal.textContent = `${v.passed}/${v.total}`;
      this.el.badgeVal.className = `tab-count ${isPass ? 'pass' : 'fail'}`;
    }

    const totalStackDepth = activeTab ? activeTab.backStack.size() + activeTab.forwardStack.size() : 0;
    this.el.badgeStacks.textContent = String(totalStackDepth);
    this.el.badgeLog.textContent = String(eng.logger.getAll().length);
    if (this.lastTestResults) {
      const p = this.lastTestResults.filter((r) => r.passed).length;
      this.el.badgeTests.textContent = `${p}/${this.lastTestResults.length}`;
      this.el.badgeTests.className = `tab-count ${p === this.lastTestResults.length ? 'pass' : 'fail'}`;
    }

    // 4. Viewport
    this.el.pageView.innerHTML = this._renderViewport(eng, activeTab);

    // 5. DevTools Inspector
    this.el.inspectorTabs.forEach((b) => b.classList.toggle('active', b.dataset.tab === this.activeInspectorTab));
    this._renderInspector(eng, activeTab);
  }

  _renderInspector(eng, activeTab) {
    if (this.activeInspectorTab === 'stacks') {
      const backItems = activeTab ? activeTab.backStack.toArray().reverse() : [];
      const fwdItems = activeTab ? activeTab.forwardStack.toArray().reverse() : [];
      const closedItems = eng.closedTabsStack.toArray().reverse();

      const renderPlates = (items, emptyText) =>
        items.length === 0
          ? `<div class="empty-slot">${emptyText}</div>`
          : items
              .map(
                (item, idx) => `
              <div class="stack-plate ${idx === 0 ? 'top' : ''}">
                <span>${this._esc(item)}</span>
                ${idx === 0 ? '<span class="top-badge">TOP</span>' : ''}
              </div>`
              )
              .join('');

      this.el.inspectorBody.innerHTML = `
        <div class="stacks-layout">
          <div class="stack-card">
            <div class="stack-card-head">
              <h4>Back Stack (LIFO)</h4>
              <span class="stack-size-pill">${backItems.length}</span>
            </div>
            ${renderPlates(backItems, 'Back stack is empty')}
          </div>

          <div class="stack-arrow" aria-hidden="true">⇄</div>

          <div class="stack-card current-card">
            <div class="stack-card-head" style="justify-content:center;gap:8px;">
              <h4>Active Page (${this._esc(activeTab ? activeTab.id : 'NONE')})</h4>
            </div>
            <div class="current-plate">${this._esc(activeTab ? activeTab.currentPage : 'NONE')}</div>
          </div>

          <div class="stack-arrow" aria-hidden="true">⇄</div>

          <div class="stack-card">
            <div class="stack-card-head">
              <h4>Forward Stack (LIFO)</h4>
              <span class="stack-size-pill">${fwdItems.length}</span>
            </div>
            ${renderPlates(fwdItems, 'Forward stack is empty')}
          </div>
        </div>

        <div class="closed-tray">
          <div class="closed-tray-items">
            <strong style="font-size:12.5px;">Closed Tabs LIFO Stack (${closedItems.length}):</strong>
            ${
              closedItems.length === 0
                ? '<span class="muted">No closed tabs yet — close any tab to push it here.</span>'
                : closedItems
                    .map((t) => `<span class="closed-chip">${this._esc(t.id)} · ${this._esc(t.getDisplayTitle())}</span>`)
                    .join('')
            }
          </div>
          ${closedItems.length > 0 ? '<button class="btn btn-xs btn-soft" id="btnTrayReopen">↺ Pop &amp; Reopen Top</button>' : ''}
        </div>`;

      const trayBtn = document.getElementById('btnTrayReopen');
      if (trayBtn) {
        trayBtn.addEventListener('click', () => {
          if (this.replayState.active) return;
          const res = this.engine.reopenClosedTab();
          this._showToast(res.message, res.success);
          this.render();
        });
      }
    } else if (this.activeInspectorTab === 'validation') {
      const v = eng.lastValidation;
      this.el.inspectorBody.innerHTML = `
        <div class="toolbar-row">
          <span class="muted">Prove validation inspects real live state — inject a structural bug:</span>
          <div class="btn-row">
            <button class="btn btn-xs btn-danger-soft" data-corrupt="dangling_tab">Dangling Active Tab</button>
            <button class="btn btn-xs btn-danger-soft" data-corrupt="shared_stack">Shared Stack Ref</button>
            <button class="btn btn-xs btn-danger-soft" data-corrupt="null_entry">Null Stack Entry</button>
            ${eng.isCorrupted ? '<button class="btn btn-xs btn-primary" id="btnRestoreHealthy">Restore Healthy State</button>' : ''}
          </div>
        </div>
        <div class="checks-grid">
          ${v.checks
            .map(
              (c) => `
            <div class="check-card ${c.passed ? 'pass' : 'fail'}">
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
              .map(
                (f) =>
                  `<button class="btn btn-xs ${this.logFilter === f ? 'btn-primary' : 'btn-outline'}" data-filter="${f}">${f}</button>`
              )
              .join('')}
          </div>
          <button class="btn btn-xs btn-outline" id="btnExportLog">Export JSON</button>
        </div>
        <div class="log-list">
          ${entries
            .map(
              (e) => `
            <div class="log-row ${e.success ? 'ok' : 'fail'}">
              <span class="log-num">#${e.actionNumber}</span>
              <span class="log-type">${this._esc(e.actionType)}</span>
              <span>${this._esc(e.message)}</span>
              <span class="log-tab">${this._esc(e.tabId || '—')}</span>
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
      const pct = res ? Math.round((passedCount / res.length) * 100) : 0;
      this.el.inspectorBody.innerHTML = `
        <div class="toolbar-row">
          <strong>${res ? `${passedCount} / ${res.length} Automated Tests Passed (${pct}%)` : '16 Isolated Engine Unit & Integration Tests'}</strong>
          <button class="btn btn-xs btn-primary" id="btnRunTests">Run All 16 Tests</button>
        </div>
        ${res ? `<div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>` : ''}
        <div class="checks-grid">
          ${
            !res
              ? '<div class="empty-slot" style="grid-column:1/-1;">Click "Run All 16 Tests" to execute isolated engine assertions without affecting your active tabs.</div>'
              : res
                  .map(
                    (r) => `
                <div class="check-card ${r.passed ? 'pass' : 'fail'}">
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
        this._showToast(
          `Automated Suite: ${this.lastTestResults.filter((r) => r.passed).length}/${this.lastTestResults.length} passed.`,
          ok
        );
        this.render();
      });
    } else if (this.activeInspectorTab === 'guide') {
      this.el.inspectorBody.innerHTML = `
        <div class="guide-grid">
          <div class="guide-card">
            <h4>1. Visit Page — O(1)</h4>
            <p>Push the current page onto the Back Stack, set the new URL as current, and wipe the entire Forward Stack.</p>
            <code>backStack.push(current)<br/>current = newUrl<br/>forwardStack.clear()</code>
          </div>
          <div class="guide-card">
            <h4>2. Back &amp; Forward — O(1)</h4>
            <p>Back pushes current to Forward and pops from Back. Forward does the exact mirror operation using LIFO order.</p>
            <code>forwardStack.push(current)<br/>current = backStack.pop()</code>
          </div>
          <div class="guide-card">
            <h4>3. Tab Isolation &amp; Reopen</h4>
            <p>Each Tab object owns two private PageStack instances. Closing a tab pushes the entire Tab onto closedTabsStack.</p>
            <code>closedTabsStack.push(tab)<br/>reopen(): closedTabsStack.pop()</code>
          </div>
        </div>`;
    }
  }
}

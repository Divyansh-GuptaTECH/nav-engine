import { BrowserEngine } from '../js/BrowserEngine.js';

/**
 * Mirrors real Google Chrome tabs & URL changes into the exact same BrowserEngine class.
 * Note: Chrome blocks extensions from reading pre-existing history prior to activation,
 * so stacks track all navigation from the moment the Side Panel opens.
 */
const engine = new BrowserEngine({ persist: false });
const chromeToEngineTab = new Map(); // chromeTabId -> engineTabId

const elBadge = document.getElementById('extValBadge');
const elCurrent = document.getElementById('extCurrent');
const elBack = document.getElementById('extBackStack');
const elFwd = document.getElementById('extForwardStack');
const elLog = document.getElementById('extLog');

function renderPanel() {
  const tab = engine.getActiveTab();
  const v = engine.lastValidation;
  elBadge.textContent = v ? `${v.status} (${v.passed}/${v.total})` : 'PASS';
  elBadge.className = `badge ${v && v.status === 'PASS' ? 'pass' : 'fail'}`;

  elCurrent.textContent = tab ? `${tab.id} → ${tab.currentPage}` : 'None';

  const renderStack = (arr) =>
    arr.length === 0
      ? '<div class="muted" style="margin-top:6px;">Empty</div>'
      : arr.slice().reverse().map((u) => `<div class="item">${u}</div>`).join('');

  elBack.innerHTML = tab ? renderStack(tab.backStack.toArray()) : '';
  elFwd.innerHTML = tab ? renderStack(tab.forwardStack.toArray()) : '';

  const logs = engine.logger.getAll().slice(-6).reverse();
  elLog.innerHTML = logs
    .map((l) => `<div class="item">#${l.actionNumber} ${l.actionType} — ${l.message}</div>`)
    .join('');
}

async function syncInitialChromeTabs() {
  const tabs = await chrome.tabs.query({ currentWindow: true });
  let first = true;
  for (const ct of tabs) {
    let engId;
    if (first) {
      engId = engine.activeTabId;
      first = false;
    } else {
      engine.openTab();
      engId = engine.activeTabId;
    }
    chromeToEngineTab.set(ct.id, engId);
    if (ct.url) {
      engine.switchTab(engId);
      engine.visit(ct.url);
    }
  }
  const active = tabs.find((t) => t.active);
  if (active && chromeToEngineTab.has(active.id)) {
    engine.switchTab(chromeToEngineTab.get(active.id));
  }
  renderPanel();
}

// Listen to live Chrome events
chrome.tabs.onCreated.addListener((ct) => {
  engine.openTab();
  chromeToEngineTab.set(ct.id, engine.activeTabId);
  renderPanel();
});

chrome.tabs.onActivated.addListener(({ tabId }) => {
  const engId = chromeToEngineTab.get(tabId);
  if (engId) {
    engine.switchTab(engId);
    renderPanel();
  }
});

chrome.tabs.onUpdated.addListener((tabId, changeInfo) => {
  if (!changeInfo.url) return;
  const engId = chromeToEngineTab.get(tabId);
  if (!engId) return;
  const prevActive = engine.activeTabId;
  engine.switchTab(engId);
  const tab = engine.getActiveTab();
  const normalized = engine.normalizeUrl(changeInfo.url);

  // Detect if Chrome navigated back/forward or visited a fresh page
  if (tab && tab.backStack.peek() === normalized) {
    engine.back();
  } else if (tab && tab.forwardStack.peek() === normalized) {
    engine.forward();
  } else if (tab && tab.currentPage !== normalized) {
    engine.visit(changeInfo.url);
  }

  if (prevActive !== engId && engine.tabs.has(prevActive)) {
    engine.switchTab(prevActive);
  }
  renderPanel();
});

chrome.tabs.onRemoved.addListener((tabId) => {
  const engId = chromeToEngineTab.get(tabId);
  if (engId) {
    engine.closeTab(engId);
    chromeToEngineTab.delete(tabId);
    renderPanel();
  }
});

// Control real Chrome tabs directly from Side Panel
document.getElementById('extBack').addEventListener('click', async () => {
  const [ct] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (ct) chrome.tabs.goBack(ct.id).catch(() => {});
});
document.getElementById('extForward').addEventListener('click', async () => {
  const [ct] = await chrome.tabs.query({ active: true, currentWindow: true });
  if (ct) chrome.tabs.goForward(ct.id).catch(() => {});
});
document.getElementById('extNewTab').addEventListener('click', () => {
  chrome.tabs.create({});
});

syncInitialChromeTabs();

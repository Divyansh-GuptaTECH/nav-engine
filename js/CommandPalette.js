// Command palette (Ctrl/Cmd + K). Drives the existing UI by clicking its buttons,
// so it never touches engine internals.
const $ = (id) => document.getElementById(id);
const press = (id) => () => $(id)?.click();
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
const MOD = isMac ? '⌘' : 'Ctrl';

export function initCommandPalette() {
  const actions = [
    { g: 'Tabs', t: 'New tab', s: 'Open a blank tab', run: press('btnNewTab') },
    { g: 'Tabs', t: 'Next tab', k: 'Alt ]', run: press('btnNextTab') },
    { g: 'Tabs', t: 'Previous tab', k: 'Alt [', run: press('btnPrevTab') },
    { g: 'Tabs', t: 'Reopen closed tab', k: 'Alt Shift T', run: press('btnReopenTab') },
    { g: 'Navigate', t: 'Go back', s: 'Pop from the Back stack', run: press('btnBack') },
    { g: 'Navigate', t: 'Go forward', s: 'Pop from the Forward stack', run: press('btnForward') },
    { g: 'Engine', t: 'Run demo', s: 'Play the automated walkthrough', run: press('btnDemo') },
    { g: 'Engine', t: 'Open time-travel replay', s: 'Step through every logged action', run: press('btnReplay') },
    { g: 'Engine', t: 'Inspect state JSON', run: press('btnInspectJson') },
    { g: 'Engine', t: 'Clear active tab history', s: 'Wipes Back and Forward stacks only', run: press('btnClearHistory') },
    { g: 'Session', t: 'Quit browser', s: 'Save a snapshot and test recovery', run: press('btnQuit') },
    { g: 'Session', t: 'Simulate crash', s: 'Trigger crash recovery', run: press('btnCrash') },
    { g: 'Session', t: 'Reset browser', s: 'Erase all tabs, stacks and logs', run: press('btnReset'), danger: true },
    { g: 'Appearance', t: 'Toggle light / dark theme', run: press('btnThemeToggle') },
    ...[...document.querySelectorAll('.bm-chip')].map((c) => ({
      g: 'Bookmarks', t: `Open ${c.dataset.url}`, run: () => c.click(),
    })),
  ];

  const overlay = document.createElement('div');
  overlay.className = 'cmdk-overlay hidden';
  overlay.innerHTML = `
    <div class="cmdk" role="dialog" aria-label="Command palette">
      <input type="text" placeholder="Search actions, or type a URL to open it…" autocomplete="off" aria-label="Search commands" />
      <div class="cmdk-list" role="listbox"></div>
      <div class="cmdk-foot"><span><span class="kbd">↑</span> <span class="kbd">↓</span> move</span><span><span class="kbd">Enter</span> run</span><span><span class="kbd">Esc</span> close</span></div>
    </div>`;
  document.body.appendChild(overlay);
  const input = overlay.querySelector('input');
  const list = overlay.querySelector('.cmdk-list');

  const trigger = document.createElement('button');
  trigger.className = 'cmdk-trigger';
  trigger.type = 'button';
  trigger.innerHTML = `<span class="lbl">Search actions</span><span class="kbd">${MOD} K</span>`;
  document.querySelector('.header-controls')?.prepend(trigger);

  let shown = [];
  let sel = 0;

  function render() {
    const q = input.value.trim().toLowerCase();
    shown = actions.filter((a) => !q || `${a.t} ${a.g} ${a.s || ''}`.toLowerCase().includes(q));
    if (q && /\S+\.\S+/.test(q)) {
      shown.unshift({ g: 'Navigate', t: `Go to ${input.value.trim()}`, s: 'Open in the active tab', run: () => {
        $('urlInput').value = input.value.trim();
        $('urlForm').requestSubmit();
      } });
    }
    sel = Math.min(sel, Math.max(shown.length - 1, 0));
    list.textContent = '';
    if (!shown.length) {
      const empty = document.createElement('div');
      empty.className = 'cmdk-group';
      empty.textContent = 'No matching actions. Try “tab”, “replay” or a URL like github.com.';
      list.appendChild(empty);
      return;
    }
    let last = '';
    shown.forEach((a, i) => {
      if (a.g !== last) {
        const h = document.createElement('div');
        h.className = 'cmdk-group';
        h.textContent = a.g;
        list.appendChild(h);
        last = a.g;
      }
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `cmdk-item${i === sel ? ' sel' : ''}${a.danger ? ' danger' : ''}`;
      const left = document.createElement('span');
      left.textContent = a.t;
      if (a.s) {
        const sm = document.createElement('small');
        sm.textContent = a.s;
        left.appendChild(sm);
      }
      b.appendChild(left);
      if (a.k) {
        const k = document.createElement('span');
        k.className = 'kbd';
        k.textContent = a.k;
        b.appendChild(k);
      }
      b.addEventListener('mousemove', () => { if (sel !== i) { sel = i; render(); } });
      b.addEventListener('click', () => run(i));
      list.appendChild(b);
    });
    list.querySelector('.sel')?.scrollIntoView({ block: 'nearest' });
  }

  function open() { overlay.classList.remove('hidden'); input.value = ''; sel = 0; render(); input.focus(); }
  function close() { overlay.classList.add('hidden'); }
  function run(i) { const a = shown[i]; close(); a?.run(); }

  trigger.addEventListener('click', open);
  overlay.addEventListener('mousedown', (e) => { if (e.target === overlay) close(); });
  input.addEventListener('input', () => { sel = 0; render(); });
  input.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); sel = (sel + 1) % Math.max(shown.length, 1); render(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = (sel - 1 + shown.length) % Math.max(shown.length, 1); render(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  });
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
      e.preventDefault();
      overlay.classList.contains('hidden') ? open() : close();
    } else if (e.key === 'Escape' && !overlay.classList.contains('hidden')) close();
  });
}

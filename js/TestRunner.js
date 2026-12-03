import { BrowserEngine } from './BrowserEngine.js';

function assert(condition, message) {
  if (!condition) {
    throw new Error(message || 'Assertion failed');
  }
}

/**
 * TestRunner — Runs 16 real, isolated automated tests with assertions.
 * Never mutates the live user session (uses persist: false or a dedicated test storage key).
 */
export class TestRunner {
  runAll() {
    const suite = [
      {
        id: 'T1',
        name: 'Normal Navigation (A → B → C → Back → Forward)',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          eng.visit('B');
          eng.visit('C');
          eng.back();
          assert(eng.getActiveTab().currentPage === 'B', 'Expected current page B after Back');
          eng.forward();
          assert(eng.getActiveTab().currentPage === 'C', 'Expected current page C after Forward');
          assert(eng.lastValidation.status === 'PASS', 'Validation must pass');
        }
      },
      {
        id: 'T2',
        name: 'Multiple Back Operations (LIFO Forward Order)',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          eng.visit('B');
          eng.visit('C');
          eng.back();
          eng.back();
          const tab = eng.getActiveTab();
          assert(tab.currentPage === 'A', 'Expected current page A');
          assert(tab.backStack.isEmpty(), 'Expected Back Stack empty');
          assert(JSON.stringify(tab.forwardStack.toArray()) === JSON.stringify(['C', 'B']), 'Expected Forward LIFO [C, B]');
          assert(tab.forwardStack.peek() === 'B', 'Top of Forward Stack must be B');
        }
      },
      {
        id: 'T3',
        name: 'Forward History Invalidation on Fresh Visit',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          eng.visit('B');
          eng.visit('C');
          eng.back();
          eng.back();
          eng.visit('D');
          const tab = eng.getActiveTab();
          assert(tab.currentPage === 'D', 'Expected current page D');
          assert(tab.forwardStack.isEmpty(), 'Forward stack must be empty');
          const fwdRes = eng.forward();
          assert(!fwdRes.success && tab.currentPage === 'D', 'Forward must not recover B or C');
        }
      },
      {
        id: 'T4',
        name: 'Empty Back Stack Safe Rejection',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          const res = eng.back();
          assert(!res.success, 'Back on empty stack must fail safely');
          assert(res.validation.status === 'PASS', 'State must remain valid');
        }
      },
      {
        id: 'T5',
        name: 'Empty Forward Stack Safe Rejection',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          const res = eng.forward();
          assert(!res.success, 'Forward on empty stack must fail safely');
          assert(res.validation.status === 'PASS', 'State must remain valid');
        }
      },
      {
        id: 'T6',
        name: 'Independent Tabs Isolation',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          eng.visit('B');
          eng.visit('C');
          eng.openTab();
          eng.visit('X');
          eng.visit('Y');
          eng.switchTab('tab_1');
          assert(eng.getActiveTab().currentPage === 'C', 'Tab 1 must stay on C');
          eng.switchTab('tab_2');
          assert(eng.getActiveTab().currentPage === 'Y', 'Tab 2 must stay on Y');
        }
      },
      {
        id: 'T7',
        name: 'Multi-Tab Switching Across 3 Tabs',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('google.com');
          eng.openTab();
          eng.visit('youtube.com');
          eng.visit('github.com');
          eng.back();
          eng.openTab();
          eng.visit('amazon.in');
          eng.switchTab('tab_1');
          assert(eng.getActiveTab().currentPage === 'google.com', 'Tab 1 mismatch');
          eng.switchTab('tab_2');
          assert(eng.getActiveTab().currentPage === 'youtube.com', 'Tab 2 mismatch');
          assert(eng.getActiveTab().forwardStack.peek() === 'github.com', 'Tab 2 forward lost');
          eng.switchTab('tab_3');
          assert(eng.getActiveTab().currentPage === 'amazon.in', 'Tab 3 mismatch');
        }
      },
      {
        id: 'T8',
        name: 'Invalid Tab Switching Rejected Safely',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          const res = eng.switchTab('tab_999');
          assert(!res.success, 'Switching to nonexistent tab must be rejected');
          assert(eng.activeTabId === 'tab_1', 'Active tab must remain tab_1');
          assert(res.validation.status === 'PASS', 'Validation must remain PASS');
        }
      },
      {
        id: 'T9',
        name: 'Duplicate Page Visits Preserved (A → B → A)',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('A');
          eng.visit('B');
          eng.visit('A');
          const tab = eng.getActiveTab();
          assert(tab.currentPage === 'A', 'Current page must be A');
          assert(JSON.stringify(tab.backStack.toArray()) === JSON.stringify(['A', 'B']), 'Duplicates must be kept');
        }
      },
      {
        id: 'T10',
        name: 'LocalStorage Refresh Persistence',
        fn: () => {
          const testKey = 'navengine_test_persist_key';
          const eng1 = new BrowserEngine({ persist: true, storageKey: testKey });
          eng1.visit('google.com');
          eng1.visit('youtube.com');
          eng1.openTab();
          eng1.visit('wikipedia.org');

          const eng2 = new BrowserEngine({ persist: true, storageKey: testKey });
          assert(eng2.tabs.size === 2, 'Expected 2 restored tabs');
          assert(eng2.activeTabId === 'tab_2', 'Expected tab_2 active');
          assert(eng2.tabs.get('tab_1').backStack.peek() === 'google.com', 'Tab 1 back stack lost');
          assert(eng2.logger.getAll().length === eng1.logger.getAll().length, 'Action log not persisted');
          eng2.storage.clear();
        }
      },
      {
        id: 'T11',
        name: 'Automatic Validation Runs After Every Action',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          const results = [eng.visit('A'), eng.visit('B'), eng.back(), eng.forward(), eng.forward()];
          for (const r of results) {
            assert(r.validation && r.validation.total === 12, 'All 12 invariants must run on every action');
            assert(r.validation.status === 'PASS', 'Expected PASS');
          }
        }
      },
      {
        id: 'T12',
        name: 'Wrap-Around Modulo Tab Cycling (Next & Prev)',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.openTab();
          eng.openTab();
          assert(eng.activeTabId === 'tab_3', 'Starts on tab_3');
          eng.nextTab();
          assert(eng.activeTabId === 'tab_1', 'nextTab must wrap from tab_3 -> tab_1');
          eng.prevTab();
          assert(eng.activeTabId === 'tab_3', 'prevTab must wrap from tab_1 -> tab_3');
        }
      },
      {
        id: 'T13',
        name: 'Close Tab & LIFO Reopen Tab Preserves Stacks',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.visit('google.com');
          eng.openTab();
          eng.visit('github.com');
          eng.visit('stackoverflow.com');
          eng.back();
          eng.closeTab('tab_2');
          assert(!eng.tabs.has('tab_2'), 'tab_2 should be closed');
          assert(eng.closedTabsStack.size() === 1, 'Closed tab must sit on closedTabsStack');
          eng.reopenClosedTab();
          assert(eng.activeTabId === 'tab_2', 'Reopened tab must become active');
          assert(eng.getActiveTab().forwardStack.peek() === 'stackoverflow.com', 'Forward stack must survive reopen');
        }
      },
      {
        id: 'T14',
        name: 'Negative Validation Test (Detects Real Corruption)',
        fn: () => {
          const eng = new BrowserEngine({ persist: false });
          eng.openTab();
          const res = eng.simulateCorruption('shared_stack');
          assert(res.validation.status === 'FAIL', 'Validator MUST fail when stacks are shared');
          const failedNames = res.validation.checks.filter((c) => !c.passed).map((c) => c.name);
          assert(failedNames.includes('ISOLATED_STACK_REFERENCES'), 'Must pinpoint ISOLATED_STACK_REFERENCES');
          eng.restoreFromCorruption();
          assert(eng.lastValidation.status === 'PASS', 'Restore must return to PASS');
        }
      },
      {
        id: 'T15',
        name: 'Corrupted localStorage Recovery',
        fn: () => {
          const testKey = 'navengine_test_corrupt_key';
          if (typeof globalThis.localStorage !== 'undefined') {
            globalThis.localStorage.setItem(testKey, '{broken-json!!!');
          }
          const eng = new BrowserEngine({ persist: true, storageKey: testKey });
          assert(eng.tabs.size === 1 && eng.activeTabId === 'tab_1', 'Must boot cleanly to Tab 1');
          assert(eng.lastValidation.status === 'PASS', 'Validation must pass after recovery');
          eng.storage.clear();
        }
      },
      {
        id: 'T16',
        name: 'Quit/Crash Snapshot & Selective Tab Recovery',
        fn: () => {
          const testKey = 'navengine_test_recovery_key';
          const eng1 = new BrowserEngine({ persist: true, storageKey: testKey });
          eng1.visit('google.com');
          eng1.visit('youtube.com');
          eng1.openTab();
          eng1.visit('amazon.in');
          eng1.visit('flipkart.com');
          eng1.quitSession('CRASHED');

          const eng2 = new BrowserEngine({ persist: true, storageKey: testKey, deferRecovery: true });
          assert(eng2.pendingRecoverySnapshot !== null, 'Must detect crashed session snapshot');
          const rec = eng2.recoverSession(['tab_2']);
          assert(rec.success && eng2.tabs.size === 1, 'Selective recovery must restore only tab_2');
          assert(eng2.getActiveTab().currentPage === 'flipkart.com', 'Restored current page mismatch');
          assert(eng2.getActiveTab().backStack.peek() === 'amazon.in', 'Restored back stack mismatch');
          assert(rec.validation.status === 'PASS', 'Recovered session must pass all 12 checks');
          eng2.storage.clear();
        }
      }
    ];

    return suite.map((t) => {
      const start = Date.now();
      try {
        t.fn();
        return { id: t.id, name: t.name, passed: true, durationMs: Date.now() - start, error: null };
      } catch (err) {
        return { id: t.id, name: t.name, passed: false, durationMs: Date.now() - start, error: err.message };
      }
    });
  }
}

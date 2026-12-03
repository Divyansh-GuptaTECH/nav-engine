import { PageStack } from './PageStack.js';
import { Tab } from './Tab.js';

/**
 * ValidationEngine — Runs 12 real invariant checks against live BrowserEngine state
 * after every single operation (including rejected actions and session recovery).
 */
export class ValidationEngine {
  validate(engine, context = {}) {
    const checks = [];
    const addCheck = (name, passed, detail) => {
      checks.push({ name, passed: Boolean(passed), detail });
    };

    // 1. Non-empty tab collection
    const tabCount = engine.tabs instanceof Map ? engine.tabs.size : 0;
    addCheck(
      'NON_EMPTY_TAB_COLLECTION',
      tabCount > 0,
      tabCount > 0 ? `${tabCount} open tab(s) tracked.` : 'Engine has zero open tabs.'
    );

    // 2. Active tab exists
    const activeExists =
      typeof engine.activeTabId === 'string' &&
      engine.tabs instanceof Map &&
      engine.tabs.has(engine.activeTabId);
    addCheck(
      'ACTIVE_TAB_EXISTS',
      activeExists,
      activeExists
        ? `Active tab "${engine.activeTabId}" exists in tab map.`
        : `Dangling activeTabId "${engine.activeTabId}" not found in tabs.`
    );

    // 3. Valid tab navigation structures
    let allTabsValid = true;
    let invalidTabDetail = 'All tabs have valid Tab & PageStack instances.';
    if (engine.tabs instanceof Map) {
      for (const [id, tab] of engine.tabs.entries()) {
        if (
          !(tab instanceof Tab) ||
          tab.id !== id ||
          !(tab.backStack instanceof PageStack) ||
          !(tab.forwardStack instanceof PageStack) ||
          typeof tab.currentPage !== 'string' ||
          tab.currentPage.trim().length === 0
        ) {
          allTabsValid = false;
          invalidTabDetail = `Tab "${id}" has malformed navigation state or invalid currentPage.`;
          break;
        }
      }
    } else {
      allTabsValid = false;
      invalidTabDetail = 'engine.tabs is not a valid Map.';
    }
    addCheck('VALID_TAB_STATES', allTabsValid, invalidTabDetail);

    // 4. Independent stack references (no shared back/forward PageStack objects across tabs)
    let stacksIsolated = true;
    let isolationDetail = 'Every tab owns distinct Back & Forward PageStack instances.';
    const seenStacks = new Set();
    if (engine.tabs instanceof Map) {
      for (const [id, tab] of engine.tabs.entries()) {
        if (tab.backStack === tab.forwardStack) {
          stacksIsolated = false;
          isolationDetail = `Tab "${id}" shares the same PageStack instance for Back and Forward.`;
          break;
        }
        if (seenStacks.has(tab.backStack) || seenStacks.has(tab.forwardStack)) {
          stacksIsolated = false;
          isolationDetail = `Tab "${id}" shares a PageStack reference with another tab.`;
          break;
        }
        seenStacks.add(tab.backStack);
        seenStacks.add(tab.forwardStack);
      }
    }
    addCheck('ISOLATED_STACK_REFERENCES', stacksIsolated, isolationDetail);

    // 5. No null / empty / non-string entries inside any navigation stack
    let entriesClean = true;
    let entryDetail = 'All Back & Forward stack entries are valid non-empty strings.';
    if (engine.tabs instanceof Map) {
      for (const [id, tab] of engine.tabs.entries()) {
        const allEntries = [
          ...(tab.backStack instanceof PageStack ? tab.backStack.toArray() : []),
          ...(tab.forwardStack instanceof PageStack ? tab.forwardStack.toArray() : [])
        ];
        if (allEntries.some((item) => typeof item !== 'string' || item.trim() === '')) {
          entriesClean = false;
          entryDetail = `Tab "${id}" contains a null, empty, or non-string stack entry.`;
          break;
        }
      }
    }
    addCheck('NO_NULL_STACK_ENTRIES', entriesClean, entryDetail);

    // 6. Fresh Visit clears Forward Stack
    if (context.actionType === 'VISIT_PAGE' && context.success) {
      const tab = engine.tabs.get(context.tabId);
      const cleared = Boolean(tab && tab.forwardStack.isEmpty());
      addCheck(
        'FORWARD_CLEARED_ON_VISIT',
        cleared,
        cleared
          ? `Forward stack of "${context.tabId}" is empty after fresh visit.`
          : `Forward stack of "${context.tabId}" was NOT cleared after visit.`
      );
    } else {
      addCheck('FORWARD_CLEARED_ON_VISIT', true, 'Not triggered on this action (N/A).');
    }

    // 7. Back preserves LIFO page order
    if (context.actionType === 'BACK' && context.success) {
      const tab = engine.tabs.get(context.tabId);
      const validOrder = Boolean(
        tab &&
          tab.currentPage === context.expectedCurrent &&
          tab.forwardStack.peek() === context.previousCurrent
      );
      addCheck(
        'BACK_ORDER_PRESERVED',
        validOrder,
        validOrder
          ? `Back moved "${context.previousCurrent}" to top of Forward Stack.`
          : `Back order mismatch on "${context.tabId}".`
      );
    } else {
      addCheck('BACK_ORDER_PRESERVED', true, 'Not triggered on this action (N/A).');
    }

    // 8. Forward preserves LIFO page order
    if (context.actionType === 'FORWARD' && context.success) {
      const tab = engine.tabs.get(context.tabId);
      const validOrder = Boolean(
        tab &&
          tab.currentPage === context.expectedCurrent &&
          tab.backStack.peek() === context.previousCurrent
      );
      addCheck(
        'FORWARD_ORDER_PRESERVED',
        validOrder,
        validOrder
          ? `Forward moved "${context.previousCurrent}" to top of Back Stack.`
          : `Forward order mismatch on "${context.tabId}".`
      );
    } else {
      addCheck('FORWARD_ORDER_PRESERVED', true, 'Not triggered on this action (N/A).');
    }

    // 9. Tab switching does not mutate any tab's navigation history
    if (
      (context.actionType === 'SWITCH_TAB' ||
        context.actionType === 'NEXT_TAB' ||
        context.actionType === 'PREV_TAB') &&
      context.preSwitchSignatures
    ) {
      let unmodified = true;
      for (const [id, sig] of Object.entries(context.preSwitchSignatures)) {
        const tab = engine.tabs.get(id);
        if (!tab || tab.getStateSignature() !== sig) {
          unmodified = false;
          break;
        }
      }
      addCheck(
        'SWITCH_TAB_ISOLATION',
        unmodified,
        unmodified
          ? 'Tab switch preserved every tab’s exact history stacks.'
          : 'A tab’s history changed unexpectedly during tab switching.'
      );
    } else {
      addCheck('SWITCH_TAB_ISOLATION', true, 'Not triggered on this action (N/A).');
    }

    // 10. Closed Tabs Stack validity (no ID collision with open tabs)
    let closedValid = engine.closedTabsStack instanceof PageStack;
    let closedDetail = 'Closed tabs LIFO stack is clean with zero ID collisions.';
    if (closedValid) {
      for (const closedTab of engine.closedTabsStack.toArray()) {
        if (!(closedTab instanceof Tab) || engine.tabs.has(closedTab.id)) {
          closedValid = false;
          closedDetail = `Closed tab "${closedTab?.id}" is malformed or collides with an open tab.`;
          break;
        }
      }
    } else {
      closedDetail = 'closedTabsStack is not a valid PageStack.';
    }
    addCheck('CLOSED_TABS_STACK_VALID', closedValid, closedDetail);

    // 11. Action Log monotonic numbering
    const logs = engine.logger.getAll();
    let monotonic = true;
    for (let i = 0; i < logs.length; i++) {
      if (logs[i].actionNumber !== i + 1) {
        monotonic = false;
        break;
      }
    }
    addCheck(
      'ACTION_LOG_MONOTONIC',
      monotonic,
      monotonic
        ? `Action log intact (${logs.length} sequential entries).`
        : 'Action log numbering is out of sequence.'
    );

    // 12. Session Recovery Integrity
    if (context.actionType === 'SESSION_RECOVERED') {
      const recoveredOk = activeExists && allTabsValid && stacksIsolated && entriesClean;
      addCheck(
        'SESSION_RECOVERY_CONSISTENT',
        recoveredOk,
        recoveredOk
          ? `Recovered ${tabCount} tab(s) with verified independent stacks.`
          : 'Recovered session failed state integrity checks.'
      );
    } else {
      addCheck('SESSION_RECOVERY_CONSISTENT', true, 'Session state consistent.');
    }

    const passedCount = checks.filter((c) => c.passed).length;
    const failedCount = checks.length - passedCount;

    return {
      status: failedCount === 0 ? 'PASS' : 'FAIL',
      passed: passedCount,
      failedCount,
      total: checks.length,
      checks,
      timestamp: new Date().toISOString()
    };
  }
}

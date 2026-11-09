import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { transformWithOxc } from '../node_modules/vite/dist/node/index.js';
import {
  getGreeting,
  getTimeOfDayGreeting,
  getMsUntilNextGreeting,
  getGreetingDisplayName,
  isToday,
  isUpcoming,
} from '../src/utils/taskHelpers.js';

function makeLocalDate(hour, minute = 0, second = 0, ms = 0, day = 10, month = 10, year = 2026) {
  return new Date(year, month, day, hour, minute, second, ms);
}

describe('Dynamic time-based greeting logic (taskHelpers)', () => {
  it('returns correct greeting across all 4 periods and prompt examples', () => {
    const cases = [
      { time: makeLocalDate(7, 0), expected: 'Good morning' },
      { time: makeLocalDate(10, 30), expected: 'Good morning' },
      { time: makeLocalDate(12, 0), expected: 'Good afternoon' },
      { time: makeLocalDate(14, 30), expected: 'Good afternoon' },
      { time: makeLocalDate(17, 0), expected: 'Good evening' },
      { time: makeLocalDate(19, 30), expected: 'Good evening' },
      { time: makeLocalDate(21, 0), expected: 'Good night' },
      { time: makeLocalDate(2, 0), expected: 'Good night' },
    ];

    for (const { time, expected } of cases) {
      assert.equal(getGreeting(time), expected);
      assert.equal(getTimeOfDayGreeting(time), expected);
    }
  });

  it('handles every exact boundary time accurately', () => {
    const boundaries = [
      { label: '4:59 AM', time: makeLocalDate(4, 59, 59, 999), expected: 'Good night' },
      { label: '5:00 AM', time: makeLocalDate(5, 0, 0, 0), expected: 'Good morning' },
      { label: '11:59 AM', time: makeLocalDate(11, 59, 59, 999), expected: 'Good morning' },
      { label: '12:00 PM', time: makeLocalDate(12, 0, 0, 0), expected: 'Good afternoon' },
      { label: '4:59 PM', time: makeLocalDate(16, 59, 59, 999), expected: 'Good afternoon' },
      { label: '5:00 PM', time: makeLocalDate(17, 0, 0, 0), expected: 'Good evening' },
      { label: '8:59 PM', time: makeLocalDate(20, 59, 59, 999), expected: 'Good evening' },
      { label: '9:00 PM', time: makeLocalDate(21, 0, 0, 0), expected: 'Good night' },
      { label: '11:59 PM', time: makeLocalDate(23, 59, 59, 999), expected: 'Good night' },
      { label: '12:00 AM', time: makeLocalDate(0, 0, 0, 0), expected: 'Good night' },
    ];

    for (const { label, time, expected } of boundaries) {
      assert.equal(getGreeting(time), expected, `Failed boundary ${label}`);
    }
  });

  it('covers all 24 local hours without gaps or overlap', () => {
    for (let hour = 0; hour < 24; hour += 1) {
      const greeting = getGreeting(makeLocalDate(hour, 15));
      if (hour >= 5 && hour < 12) {
        assert.equal(greeting, 'Good morning', `hour ${hour}`);
      } else if (hour >= 12 && hour < 17) {
        assert.equal(greeting, 'Good afternoon', `hour ${hour}`);
      } else if (hour >= 17 && hour < 21) {
        assert.equal(greeting, 'Good evening', `hour ${hour}`);
      } else {
        assert.equal(greeting, 'Good night', `hour ${hour}`);
      }
    }
  });

  it('falls back safely to current local time when given null or invalid date', () => {
    const validGreetings = new Set(['Good morning', 'Good afternoon', 'Good evening', 'Good night']);
    assert.ok(validGreetings.has(getGreeting()));
    assert.ok(validGreetings.has(getGreeting(null)));
    assert.ok(validGreetings.has(getGreeting('not-a-date')));
  });

  it('computes exact milliseconds until the next greeting boundary', () => {
    const MIN = 60 * 1000;
    const HOUR = 60 * MIN;

    assert.equal(getMsUntilNextGreeting(makeLocalDate(4, 59, 0, 0)), 1 * MIN);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(5, 0, 0, 0)), 7 * HOUR);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(11, 55, 0, 0)), 5 * MIN);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(11, 59, 59, 500)), 500);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(12, 0, 0, 0)), 5 * HOUR);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(16, 59, 30, 0)), 30 * 1000);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(17, 0, 0, 0)), 4 * HOUR);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(20, 59, 0, 0)), 1 * MIN);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(21, 0, 0, 0)), 8 * HOUR);
    assert.equal(getMsUntilNextGreeting(makeLocalDate(0, 0, 0, 0)), 5 * HOUR);
    // Cross-year night boundary: Dec 31 23:30 -> Jan 1 05:00 (5.5 hours)
    assert.equal(
      getMsUntilNextGreeting(new Date(2026, 11, 31, 23, 30, 0, 0)),
      5.5 * HOUR
    );
  });

  it('resolves dynamic user first name with clean fallback', () => {
    assert.equal(getGreetingDisplayName('PRANSHU'), 'PRANSHU');
    assert.equal(getGreetingDisplayName('PRANSHU SHARMA'), 'PRANSHU');
    assert.equal(getGreetingDisplayName('  Pranshu   Sharma  '), 'Pranshu');
    assert.equal(getGreetingDisplayName(''), 'there');
    assert.equal(getGreetingDisplayName('   '), 'there');
    assert.equal(getGreetingDisplayName(null), 'there');
    assert.equal(getGreetingDisplayName(undefined), 'there');
  });
});

function extractText(vnode) {
  if (vnode == null || typeof vnode === 'boolean') return '';
  if (typeof vnode === 'string' || typeof vnode === 'number') return String(vnode);
  if (Array.isArray(vnode)) return vnode.map(extractText).join('');
  if (vnode.children) return vnode.children.map(extractText).join('');
  return '';
}

function findElement(vnode, predicate) {
  if (!vnode || typeof vnode !== 'object') return null;
  if (Array.isArray(vnode)) {
    for (const child of vnode) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
    return null;
  }
  if (predicate(vnode)) return vnode;
  if (vnode.children) {
    for (const child of vnode.children) {
      const found = findElement(child, predicate);
      if (found) return found;
    }
  }
  return null;
}

async function createDashboardHarness(initialUser) {
  const dashboardUrl = new URL('../src/pages/Dashboard.jsx', import.meta.url);
  const source = fs.readFileSync(dashboardUrl, 'utf8');
  const transformed = await transformWithOxc(source, 'Dashboard.jsx', {
    jsx: { runtime: 'classic', pragma: 'React.createElement' },
  });

  const compiledBody = transformed.code
    .replace(/^import[\s\S]*?;\s*/gm, '')
    .replace('export default function Dashboard()', 'function Dashboard()');

  const states = [];
  const effects = [];
  let hookCursor = 0;
  let currentUser = initialUser;
  let renderedTree = null;

  const docListeners = new Map();
  const winListeners = new Map();
  let visibilityState = 'visible';

  const mockDocument = {
    get visibilityState() {
      return visibilityState;
    },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, new Set());
      docListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      docListeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of [...(docListeners.get(type) || [])]) fn();
    },
  };

  const mockWindow = {
    addEventListener(type, fn) {
      if (!winListeners.has(type)) winListeners.set(type, new Set());
      winListeners.get(type).add(fn);
    },
    removeEventListener(type, fn) {
      winListeners.get(type)?.delete(fn);
    },
    dispatch(type) {
      for (const fn of [...(winListeners.get(type) || [])]) fn();
    },
  };

  const prevDocument = globalThis.document;
  const prevWindow = globalThis.window;
  globalThis.document = mockDocument;
  globalThis.window = mockWindow;

  const stubComponent = () => null;
  const fakeReact = {
    createElement(type, props, ...children) {
      return { type, props: props || {}, children };
    },
  };

  const useState = (initialValue) => {
    const index = hookCursor++;
    if (!(index in states)) {
      states[index] = typeof initialValue === 'function' ? initialValue() : initialValue;
    }
    const setState = (next) => {
      const resolved = typeof next === 'function' ? next(states[index]) : next;
      if (!Object.is(states[index], resolved)) {
        states[index] = resolved;
        render();
      }
    };
    return [states[index], setState];
  };

  const useEffect = (fn, deps) => {
    const index = hookCursor++;
    const prev = effects[index];
    const changed =
      !prev ||
      deps === undefined ||
      deps.length !== prev.deps.length ||
      deps.some((d, i) => !Object.is(d, prev.deps[i]));
    if (changed) {
      effects[index] = { fn, deps: deps || [], cleanup: prev?.cleanup, pending: true };
    }
  };

  const useMemo = (fn) => fn();

  const factory = new Function(
    'React',
    'useState',
    'useEffect',
    'useMemo',
    'SummaryCards',
    'WhatsNext',
    'TaskForm',
    'TaskFilters',
    'TaskList',
    'useTasks',
    'useAuth',
    'getGreeting',
    'getGreetingDisplayName',
    'getMsUntilNextGreeting',
    'isToday',
    'isUpcoming',
    `${compiledBody}\nreturn Dashboard;`
  );

  const Dashboard = factory(
    fakeReact,
    useState,
    useEffect,
    useMemo,
    stubComponent,
    stubComponent,
    stubComponent,
    stubComponent,
    stubComponent,
    () => ({
      tasks: [],
      isLoading: false,
      isRetrying: false,
      error: null,
      loadTasks: () => {},
      createTask: () => {},
      toggleComplete: () => {},
      deleteTask: () => {},
      openEditModal: () => {},
    }),
    () => ({ user: currentUser }),
    getGreeting,
    getGreetingDisplayName,
    getMsUntilNextGreeting,
    isToday,
    isUpcoming
  );

  function render() {
    hookCursor = 0;
    renderedTree = Dashboard();
    for (const effect of effects) {
      if (effect && effect.pending) {
        effect.pending = false;
        if (typeof effect.cleanup === 'function') effect.cleanup();
        effect.cleanup = effect.fn();
      }
    }
  }

  render();

  return {
    getWelcomeHeading() {
      const h1 = findElement(
        renderedTree,
        (node) => node.type === 'h1' && node.props?.className === 'welcome-title'
      );
      return extractText(h1);
    },
    getEyebrowText() {
      const span = findElement(
        renderedTree,
        (node) => node.type === 'span' && node.props?.className === 'welcome-eyebrow'
      );
      return extractText(span);
    },
    setVisibility(nextState) {
      visibilityState = nextState;
      mockDocument.dispatch('visibilitychange');
    },
    triggerFocus() {
      mockWindow.dispatch('focus');
    },
    getListenerCounts() {
      return {
        visibility: docListeners.get('visibilitychange')?.size || 0,
        focus: winListeners.get('focus')?.size || 0,
      };
    },
    unmount() {
      for (const effect of effects) {
        if (typeof effect?.cleanup === 'function') effect.cleanup();
      }
      globalThis.document = prevDocument;
      globalThis.window = prevWindow;
    },
  };
}

describe('Dashboard component greeting lifecycle and automatic updates', () => {
  it('renders greeting with dynamic username and automatically transitions across all periods', async (t) => {
    const start = makeLocalDate(11, 55, 0, 0).getTime();
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: start });

    const harness = await createDashboardHarness({ name: 'PRANSHU' });
    try {
      assert.equal(harness.getEyebrowText(), 'Your Mindful Workspace');
      assert.equal(harness.getWelcomeHeading(), 'Good morning, PRANSHU.');

      // 11:55 AM + 5 minutes + 50ms -> 12:00:00.050 PM
      t.mock.timers.tick(5 * 60 * 1000 + 50);
      assert.equal(harness.getWelcomeHeading(), 'Good afternoon, PRANSHU.');

      // 12:00:00.050 PM + 5 hours -> 5:00:00.050 PM
      t.mock.timers.tick(5 * 60 * 60 * 1000);
      assert.equal(harness.getWelcomeHeading(), 'Good evening, PRANSHU.');

      // 5:00:00.050 PM + 4 hours -> 9:00:00.050 PM
      t.mock.timers.tick(4 * 60 * 60 * 1000);
      assert.equal(harness.getWelcomeHeading(), 'Good night, PRANSHU.');

      // 9:00:00.050 PM + 8 hours -> 5:00:00.050 AM next morning
      t.mock.timers.tick(8 * 60 * 60 * 1000);
      assert.equal(harness.getWelcomeHeading(), 'Good morning, PRANSHU.');
    } finally {
      harness.unmount();
    }
  });

  it('syncs greeting on tab visibilitychange and window focus after time jump, and cleans up on unmount', async (t) => {
    const morning = makeLocalDate(10, 0, 0, 0).getTime();
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: morning });

    const harness = await createDashboardHarness({ name: 'PRANSHU' });
    try {
      assert.equal(harness.getWelcomeHeading(), 'Good morning, PRANSHU.');
      assert.deepEqual(harness.getListenerCounts(), { visibility: 1, focus: 1 });

      // Simulate system time jumping forward to 2:30 PM while tab returns to visibility
      t.mock.timers.setTime(makeLocalDate(14, 30, 0, 0).getTime());
      harness.setVisibility('visible');
      assert.equal(harness.getWelcomeHeading(), 'Good afternoon, PRANSHU.');

      // Simulate focus event after system clock shifts to 9:15 PM
      t.mock.timers.setTime(makeLocalDate(21, 15, 0, 0).getTime());
      harness.triggerFocus();
      assert.equal(harness.getWelcomeHeading(), 'Good night, PRANSHU.');
    } finally {
      harness.unmount();
    }

    assert.deepEqual(harness.getListenerCounts(), { visibility: 0, focus: 0 });
  });

  it('falls back cleanly to "there" when user name is unavailable', async (t) => {
    t.mock.timers.enable({ apis: ['Date', 'setTimeout'], now: makeLocalDate(10, 30).getTime() });

    const harnessNoUser = await createDashboardHarness(null);
    try {
      assert.equal(harnessNoUser.getWelcomeHeading(), 'Good morning, there.');
    } finally {
      harnessNoUser.unmount();
    }

    const harnessBlankName = await createDashboardHarness({ name: '   ' });
    try {
      assert.equal(harnessBlankName.getWelcomeHeading(), 'Good morning, there.');
    } finally {
      harnessBlankName.unmount();
    }
  });
});


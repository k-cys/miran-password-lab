// Minimal test harness (no dependencies). Works in the browser (tests/test.html) and in Node
// (tests/run-node.mjs) for the tests that do not need a DOM or Web Workers.

const tests = [];

export function test(name, fn, { browserOnly = false } = {}) {
  tests.push({ name, fn, browserOnly });
}

export function assert(condition, message = 'assertion failed') {
  if (!condition) throw new Error(message);
}

export function equal(actual, expected, message = '') {
  if (actual !== expected) {
    throw new Error(`${message} expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`.trim());
  }
}

export async function run({ isBrowser = true, onResult = () => {} } = {}) {
  const results = [];
  for (const t of tests) {
    if (t.browserOnly && !isBrowser) {
      results.push({ name: t.name, status: 'skip' });
      onResult(results[results.length - 1]);
      continue;
    }
    const start = Date.now();
    try {
      await t.fn();
      results.push({ name: t.name, status: 'pass', ms: Date.now() - start });
    } catch (e) {
      results.push({ name: t.name, status: 'fail', error: e && e.message ? e.message : String(e) });
    }
    onResult(results[results.length - 1]);
  }
  return results;
}

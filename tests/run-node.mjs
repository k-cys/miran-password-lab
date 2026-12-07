// Optional: run the engine unit tests in Node.js 18+ (no install needed):
//   node tests/run-node.mjs
// Worker, privacy-in-browser and UI tests run in tests/test.html.

import { run } from './harness.js';
import './core.test.js';

const results = await run({
  isBrowser: false,
  onResult: (r) => console.log(`${r.status.toUpperCase().padEnd(5)} ${r.name}${r.error ? `\n      ${r.error}` : ''}`),
});
const failed = results.filter((r) => r.status === 'fail').length;
const passed = results.filter((r) => r.status === 'pass').length;
console.log(`\n${passed} passed, ${failed} failed, ${results.length - passed - failed} skipped`);
process.exit(failed ? 1 : 0);

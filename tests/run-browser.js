// Runs every test file in the browser and shows the results.
import { run } from './harness.js';
import './core.test.js';
import './workers.test.js';
import './privacy.test.js';

const list = document.getElementById('results');
const summary = document.getElementById('summary');

const results = await run({
  isBrowser: true,
  onResult(r) {
    const li = document.createElement('li');
    li.className = `res res-${r.status}`;
    li.textContent = `${r.status.toUpperCase()} · ${r.name}${r.ms !== undefined ? ` (${r.ms} ms)` : ''}`;
    if (r.error) {
      const err = document.createElement('pre');
      err.textContent = r.error;
      li.append(err);
    }
    list.append(li);
  },
});

const failed = results.filter((r) => r.status === 'fail').length;
const passed = results.filter((r) => r.status === 'pass').length;
summary.textContent = `${passed} passed, ${failed} failed`;
summary.className = `summary ${failed ? 'is-fail' : 'is-pass'}`;
document.body.dataset.done = 'true';
document.body.dataset.failed = String(failed);

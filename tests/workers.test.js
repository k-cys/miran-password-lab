// Browser-only tests for the attack workers: results, safety caps and cancellation.

import { test, assert, equal } from './harness.js';
import { sha256Hex } from '../js/core/hashing.js';

const DICT_URL = new URL('../js/workers/dictionaryAttack.worker.js', import.meta.url);
const BRUTE_URL = new URL('../js/workers/bruteForce.worker.js', import.meta.url);

function runWorker(url, message, { stopAfterMs = null, timeoutMs = 45000 } = {}) {
  return new Promise((resolve, reject) => {
    const w = new Worker(url, { type: 'module' });
    const timer = setTimeout(() => { w.terminate(); reject(new Error('worker timed out')); }, timeoutMs);
    if (stopAfterMs !== null) setTimeout(() => w.postMessage({ type: 'stop' }), stopAfterMs);
    w.onmessage = (e) => {
      if (e.data.type === 'done') { clearTimeout(timer); w.terminate(); resolve(e.data); }
    };
    w.onerror = (e) => { clearTimeout(timer); w.terminate(); reject(new Error(e.message || 'worker error')); };
    w.postMessage(message);
  });
}

const browserOnly = { browserOnly: true };

test('dictionary worker cracks a top-list password in round 1', async () => {
  const r = await runWorker(DICT_URL, { type: 'start', targetHash: await sha256Hex('qwerty123') });
  assert(r.found, 'not found');
  equal(r.round, 1);
}, browserOnly);

test('dictionary worker cracks "Riyadh2024!" with a mangling rule', async () => {
  const r = await runWorker(DICT_URL, { type: 'start', targetHash: await sha256Hex('Riyadh2024!') });
  assert(r.found, 'not found');
  equal(r.round, 3);
  equal(r.rule.base, 'riyadh');
  equal(r.rule.caseRule, 'capitalize');
  equal(r.rule.suffix, '2024!');
}, browserOnly);

test('dictionary worker respects the candidate cap', async () => {
  const r = await runWorker(DICT_URL, { type: 'start', targetHash: await sha256Hex('lamp-orbit-cedar-velvet-river'), maxCandidates: 20000 });
  equal(r.found, false);
  assert(r.tried <= 20000, `tried ${r.tried}`);
  equal(r.stoppedBy, 'cap_candidates');
}, browserOnly);

test('dictionary worker cannot be asked for more than 250,000 candidates', async () => {
  const r = await runWorker(DICT_URL, { type: 'start', targetHash: await sha256Hex('lamp-orbit-cedar-velvet-river'), maxCandidates: 10000000 });
  assert(r.tried <= 250000, `tried ${r.tried}`);
}, browserOnly);

test('dictionary worker stops on request', async () => {
  const r = await runWorker(DICT_URL, { type: 'start', targetHash: await sha256Hex('lamp-orbit-cedar-velvet-river') }, { stopAfterMs: 5 });
  equal(r.stoppedBy, 'stopped');
}, browserOnly);

test('dictionary worker ignores anything that is not a SHA-256 hex hash', async () => {
  const w = new Worker(DICT_URL, { type: 'module' });
  let got = false;
  w.onmessage = () => { got = true; };
  w.postMessage({ type: 'start', targetHash: 'https://example.com/hashes.txt' });
  await new Promise((r) => setTimeout(r, 400));
  w.terminate();
  equal(got, false);
}, browserOnly);

test('brute-force worker finds a 3-character demo password', async () => {
  const r = await runWorker(BRUTE_URL, { type: 'start', targetHash: await sha256Hex('k7z'), charsetId: 'lower_digits', maxLength: 3 });
  assert(r.found, 'not found');
  equal(r.candidate, 'k7z');
  assert(r.rate > 0, 'rate');
}, browserOnly);

test('brute-force worker never searches beyond 4 characters', async () => {
  // Target is 5 characters: it must stop as "exhausted" after all lengths 1..4.
  const r = await runWorker(BRUTE_URL, { type: 'start', targetHash: await sha256Hex('99999'), charsetId: 'digits', maxLength: 9 });
  equal(r.found, false);
  equal(r.stoppedBy, 'exhausted');
  equal(r.tried, 10 + 100 + 1000 + 10000);
}, browserOnly);

test('brute-force worker rejects unknown character sets', async () => {
  const w = new Worker(BRUTE_URL, { type: 'module' });
  let got = false;
  w.onmessage = () => { got = true; };
  w.postMessage({ type: 'start', targetHash: await sha256Hex('a'), charsetId: 'everything' });
  await new Promise((r) => setTimeout(r, 400));
  w.terminate();
  equal(got, false);
}, browserOnly);

test('brute-force worker stops on request', async () => {
  const r = await runWorker(BRUTE_URL, { type: 'start', targetHash: await sha256Hex('ZZZZ'), charsetId: 'alnum', maxLength: 4 }, { stopAfterMs: 200 });
  equal(r.stoppedBy, 'stopped');
}, browserOnly);

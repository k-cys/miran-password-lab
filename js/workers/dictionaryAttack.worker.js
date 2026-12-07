// Dictionary attack simulation (module Web Worker).
//
// EDUCATIONAL ONLY. The worker receives nothing but the SHA-256 hash of the lab's fictional
// account password. It cannot read files, take URLs, or attack anything else, and it stops at
// hard limits (candidate count and time). It hashes each candidate and compares, exactly as a
// real offline attack on a leaked, badly stored (unsalted SHA-256) database would.

import { COMMON_PASSWORDS } from '../../data/common-passwords.js';
import { ENGLISH_WORDS } from '../../data/english-words.js';
import { NAMES_LATIN, PLACES, TEAMS, PHRASES } from '../../data/local-words.js';

const encoder = new TextEncoder();
const HARD_MAX_CANDIDATES = 250000;
const HARD_MAX_SECONDS = 30;
const BATCH = 512;

let stopRequested = false;

const unique = (list) => [...new Set(list.map((w) => String(w).toLowerCase()))];
// Priority bases: local names, places, teams, phrases and common English words.
const PRIORITY_BASES = unique([...PLACES, ...TEAMS, ...PHRASES, ...NAMES_LATIN, ...ENGLISH_WORDS]);
// All bases: the priority list plus alphabetic entries from the top of the common-password list.
const ALL_BASES = unique([
  ...PRIORITY_BASES,
  ...COMMON_PASSWORDS.slice(0, 1500).filter((w) => /^[a-z]{3,}$/i.test(w)),
]);

const SHORT_SUFFIXES = ['', '1', '12', '123', '1234', '12345', '!', '@', '.', '1!', '123!', '#', '01', '007'];
const YEARS = Array.from({ length: 51 }, (_, i) => String(1980 + i));
const HIJRI_YEARS = Array.from({ length: 51 }, (_, i) => String(1400 + i));
const LEET = { a: '@', o: '0', e: '3', i: '1', s: '$' };
const LEET_LIGHT = { a: '@', o: '0', e: '3', i: '1' };

const capitalize = (w) => w.charAt(0).toUpperCase() + w.slice(1);
const leet = (w) => w.replace(/[aoeis]/g, (c) => LEET[c]);
const leetLight = (w) => w.replace(/[aoei]/g, (c) => LEET_LIGHT[c]);
const CASES = [['none', (w) => w], ['capitalize', capitalize], ['uppercase', (w) => w.toUpperCase()]];

// Candidates in the order a real attacker would try them: cheapest and most likely first.
function* candidates() {
  // Round 1: the common-password list as-is.
  for (const w of COMMON_PASSWORDS) yield { value: w, round: 1, base: w, caseRule: 'none', leet: false, suffix: '' };
  // Round 2: words, names, places, teams and phrases as-is.
  for (const w of ALL_BASES) yield { value: w, round: 2, base: w, caseRule: 'none', leet: false, suffix: '' };
  // Round 3: mangling rules, most common first.
  const r3 = (value, base, caseRule, isLeet, suffix) => ({ value, round: 3, base, caseRule, leet: isLeet, suffix });
  for (const [caseRule, fn] of CASES) {
    for (const suffix of SHORT_SUFFIXES) {
      if (!suffix && caseRule === 'none') continue;
      for (const w of ALL_BASES) yield r3(fn(w) + suffix, w, caseRule, false, suffix);
    }
  }
  for (const [caseRule, fn] of CASES.slice(0, 2)) {
    for (const year of YEARS) {
      for (const w of PRIORITY_BASES) yield r3(fn(w) + year, w, caseRule, false, year);
    }
  }
  for (const symbol of ['!', '@']) {
    for (const year of YEARS) {
      for (const w of PRIORITY_BASES) yield r3(capitalize(w) + year + symbol, w, 'capitalize', false, year + symbol);
    }
  }
  for (const year of YEARS) {
    for (const w of PRIORITY_BASES) yield r3(`${capitalize(w)}@${year}`, w, 'capitalize', false, `@${year}`);
  }
  for (const [caseRule, fn] of CASES.slice(0, 2)) {
    for (const suffix of SHORT_SUFFIXES) {
      for (const w of PRIORITY_BASES) {
        const plain = fn(w);
        const light = leetLight(plain);
        const full = leet(plain);
        if (light !== plain) yield r3(light + suffix, w, caseRule, true, suffix);
        if (full !== light) yield r3(full + suffix, w, caseRule, true, suffix);
      }
    }
  }
  for (const year of HIJRI_YEARS) {
    for (const w of PRIORITY_BASES) yield r3(capitalize(w) + year, w, 'capitalize', false, year);
  }
  for (const symbol of ['#', '.']) {
    for (const year of YEARS) {
      for (const w of PRIORITY_BASES) yield r3(capitalize(w) + year + symbol, w, 'capitalize', false, year + symbol);
    }
  }
}

function hexToBytes(hex) {
  const out = new Uint8Array(32);
  for (let i = 0; i < 32; i += 1) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function equal(buffer, target) {
  const view = new Uint8Array(buffer);
  for (let i = 0; i < 32; i += 1) if (view[i] !== target[i]) return false;
  return true;
}

async function run({ targetHash, maxCandidates, maxSeconds }) {
  const target = hexToBytes(targetHash);
  const capCandidates = Math.min(maxCandidates || HARD_MAX_CANDIDATES, HARD_MAX_CANDIDATES);
  const capMs = Math.min(maxSeconds || HARD_MAX_SECONDS, HARD_MAX_SECONDS) * 1000;
  const start = performance.now();
  let lastProgress = 0;
  let tried = 0;
  const gen = candidates();
  let exhausted = false;

  while (!stopRequested) {
    const batch = [];
    while (batch.length < BATCH && tried + batch.length < capCandidates) {
      const next = gen.next();
      if (next.done) { exhausted = true; break; }
      batch.push(next.value);
    }
    if (!batch.length) break;
    const digests = await Promise.all(batch.map((c) => crypto.subtle.digest('SHA-256', encoder.encode(c.value))));
    for (let k = 0; k < batch.length; k += 1) {
      tried += 1;
      if (equal(digests[k], target)) {
        const c = batch[k];
        postMessage({
          type: 'done', found: true, tried, elapsedMs: performance.now() - start, round: c.round,
          candidate: c.value, rule: { base: c.base, caseRule: c.caseRule, leet: c.leet, suffix: c.suffix },
          stoppedBy: 'found',
        });
        return;
      }
    }
    const now = performance.now();
    if (now - lastProgress > 120) {
      lastProgress = now;
      const elapsed = now - start;
      postMessage({
        type: 'progress', tried, elapsedMs: elapsed, rate: tried / (elapsed / 1000),
        round: batch[batch.length - 1].round, samples: batch.slice(-6).map((c) => c.value),
      });
      // Yield to the event loop so a "stop" message can be received.
      await new Promise((resolve) => { setTimeout(resolve, 0); });
    }
    if (exhausted) break;
    if (tried >= capCandidates) {
      postMessage({ type: 'done', found: false, tried, elapsedMs: performance.now() - start, stoppedBy: 'cap_candidates' });
      return;
    }
    if (performance.now() - start >= capMs) {
      postMessage({ type: 'done', found: false, tried, elapsedMs: performance.now() - start, stoppedBy: 'cap_time' });
      return;
    }
  }
  postMessage({
    type: 'done', found: false, tried, elapsedMs: performance.now() - start,
    stoppedBy: stopRequested ? 'stopped' : 'exhausted',
  });
}

self.onmessage = (event) => {
  const msg = event.data || {};
  if (msg.type === 'start' && typeof msg.targetHash === 'string' && /^[0-9a-f]{64}$/.test(msg.targetHash)) {
    stopRequested = false;
    run(msg);
  } else if (msg.type === 'stop') {
    stopRequested = true;
  }
};

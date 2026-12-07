// Brute-force demonstration (module Web Worker).
//
// EDUCATIONAL ONLY and deliberately limited: it only accepts the hash of the short demo
// password on the lab's fictional account, never more than 4 characters from a fixed
// character set, and it stops after 30 seconds. It also measures how many guesses per second
// this device manages, which the lab uses to extrapolate to longer passwords.

import { sha256ShortSync, hexToWords } from '../core/hashing.js';

const HARD_MAX_LENGTH = 4;
const HARD_MAX_SECONDS = 30;
const CHUNK = 100000;
const ALLOWED_CHARSETS = {
  digits: '0123456789',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  lower_digits: 'abcdefghijklmnopqrstuvwxyz0123456789',
  alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
};

let stopRequested = false;

function run({ targetHash, charsetId, maxLength, maxSeconds }) {
  const charset = ALLOWED_CHARSETS[charsetId];
  if (!charset) return;
  const codes = Uint8Array.from(charset, (c) => c.charCodeAt(0));
  const target = hexToWords(targetHash);
  const lengthCap = Math.min(maxLength || HARD_MAX_LENGTH, HARD_MAX_LENGTH);
  const capMs = Math.min(maxSeconds || HARD_MAX_SECONDS, HARD_MAX_SECONDS) * 1000;
  const base = codes.length;
  const bytes = new Uint8Array(lengthCap);
  const idx = new Uint8Array(lengthCap);
  const start = performance.now();
  let tried = 0;
  let length = 1;
  let lastProgress = 0;

  const finish = (extra) => postMessage({
    type: 'done', tried, elapsedMs: performance.now() - start,
    rate: tried / Math.max((performance.now() - start) / 1000, 0.001), ...extra,
  });

  const step = () => {
    if (stopRequested) { finish({ found: false, stoppedBy: 'stopped' }); return; }
    let budget = CHUNK;
    while (budget > 0) {
      // Build the current guess from the odometer.
      for (let p = 0; p < length; p += 1) bytes[p] = codes[idx[p]];
      const h = sha256ShortSync(bytes, length);
      tried += 1;
      budget -= 1;
      if (h[0] === target[0] && h[1] === target[1] && h[2] === target[2] && h[3] === target[3]
        && h[4] === target[4] && h[5] === target[5] && h[6] === target[6] && h[7] === target[7]) {
        finish({ found: true, candidate: String.fromCharCode(...bytes.slice(0, length)), length, stoppedBy: 'found' });
        return;
      }
      // Advance the odometer.
      let pos = length - 1;
      while (pos >= 0) {
        idx[pos] += 1;
        if (idx[pos] < base) break;
        idx[pos] = 0;
        pos -= 1;
      }
      if (pos < 0) {
        length += 1;
        idx.fill(0);
        if (length > lengthCap) { finish({ found: false, stoppedBy: 'exhausted' }); return; }
      }
    }
    const now = performance.now();
    if (now - start >= capMs) { finish({ found: false, stoppedBy: 'cap_time' }); return; }
    if (now - lastProgress > 100) {
      lastProgress = now;
      postMessage({
        type: 'progress', tried, length, elapsedMs: now - start,
        rate: tried / ((now - start) / 1000),
        sample: String.fromCharCode(...bytes.slice(0, length)),
      });
    }
    setTimeout(step, 0); // yield so a "stop" message can arrive
  };
  step();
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

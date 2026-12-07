// Crack-time maths. Pure functions, no DOM.
//
// guesses   = how many guesses an attacker needs (from the strength engine, or the actual
//             number of guesses the dictionary simulation used, whichever is smaller)
// average   = guesses / 2 / rate   (on average the right guess comes halfway)
// worst     = guesses / rate

import { SCENARIOS } from './assumptions.js';

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86400;
const MONTH = DAY * 30.44;
const YEAR = DAY * 365.25;
const CENTURY = YEAR * 100;
export const NEVER_SECONDS = YEAR * 1e8; // shown as "effectively never (over 100 million years)"

/** Crack-time estimate for every scenario. */
export function crackTimes(guesses) {
  return SCENARIOS.map((s) => {
    if (s.kind === 'lockout') {
      return { id: s.id, kind: s.kind, cracked: guesses <= s.attemptLimit, attemptLimit: s.attemptLimit };
    }
    return {
      id: s.id,
      kind: s.kind,
      rate: s.guessesPerSecond,
      averageSeconds: guesses / 2 / s.guessesPerSecond,
      worstSeconds: guesses / s.guessesPerSecond,
    };
  });
}

/**
 * Break seconds into a display unit. The UI turns { unit, value } into words.
 * unit: instant | second | minute | hour | day | month | year | century | never
 */
export function durationParts(seconds) {
  if (!Number.isFinite(seconds) || seconds >= NEVER_SECONDS) return { unit: 'never', value: null };
  if (seconds < 1) return { unit: 'instant', value: null };
  if (seconds < MINUTE) return { unit: 'second', value: Math.round(seconds) };
  if (seconds < HOUR) return { unit: 'minute', value: Math.round(seconds / MINUTE) };
  if (seconds < DAY) return { unit: 'hour', value: Math.round(seconds / HOUR) };
  if (seconds < MONTH) return { unit: 'day', value: Math.round(seconds / DAY) };
  if (seconds < YEAR) return { unit: 'month', value: Math.round(seconds / MONTH) };
  if (seconds < CENTURY) return { unit: 'year', value: Math.round(seconds / YEAR) };
  return { unit: 'century', value: Math.round(seconds / CENTURY) };
}

/** Size of the full search space for a given pool and length. */
export function keyspace(poolSize, length) {
  if (!poolSize || !length) return 0;
  const k = poolSize ** length;
  return Number.isFinite(k) ? k : Number.MAX_VALUE;
}

/** Brute-force time (average) for a pool, length and rate. */
export function bruteForceSeconds(poolSize, length, rate) {
  return keyspace(poolSize, length) / 2 / rate;
}

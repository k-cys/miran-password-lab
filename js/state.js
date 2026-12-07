// In-memory session state and the stage machine.
// Nothing here is ever written to storage or sent anywhere. wipe() clears passwords and hashes.

import { generatePersona } from './core/persona.js';
import { analyze } from './core/strength.js';
import { sha256Hex } from './core/hashing.js';
import { QUIZ } from './core/quiz.js';

export const TOTAL_STAGES = 7;

export function createState(lang) {
  return {
    lang,
    stage: 1,
    maxStage: 1,
    visited: new Set([1]),
    consent: false,
    persona: generatePersona(),
    password: '',
    attempts: [], // { password, analysis, hash, dictionary }
    demo: { charsetId: 'lower_digits', length: 4, password: null, hash: null, result: null, deviceRate: null },
    quizAnswers: QUIZ.map(() => null),
    quizSubmitted: false,
    completedNotified: false,
    startedAt: Date.now(),
  };
}

/** Go to a stage, remembering the furthest stage reached. */
export function setStage(state, stage) {
  state.stage = Math.min(Math.max(1, stage), TOTAL_STAGES);
  state.maxStage = Math.max(state.maxStage, state.stage);
  state.visited.add(state.stage);
}

export function currentAttempt(state) {
  return state.attempts[state.attempts.length - 1] || null;
}

/**
 * Record the current password as an attempt (if it changed since the last one),
 * hashing it for the attack simulations.
 */
export async function commitAttempt(state) {
  const last = currentAttempt(state);
  if (last && last.password === state.password) return last;
  const attempt = {
    password: state.password,
    analysis: analyze(state.password),
    hash: await sha256Hex(state.password),
    dictionary: null,
  };
  state.attempts.push(attempt);
  return attempt;
}

/** Guesses used for crack times: the smaller of the estimate and what the attack needed. */
export function effectiveGuesses(attempt) {
  if (!attempt) return 0;
  const estimate = attempt.analysis.guesses;
  if (attempt.dictionary && attempt.dictionary.found) {
    return { guesses: Math.min(estimate, attempt.dictionary.tried), source: 'dictionary' };
  }
  return { guesses: estimate, source: 'engine' };
}

/** Remove every password, hash and result from memory. */
export function wipe(state) {
  for (const a of state.attempts) {
    a.password = '';
    a.hash = '';
  }
  state.attempts.length = 0;
  state.password = '';
  state.demo.password = null;
  state.demo.hash = null;
  state.demo.result = null;
}

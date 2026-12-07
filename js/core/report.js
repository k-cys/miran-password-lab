// Report model, scoring and the privacy-safe completion summary.
// The summary is the ONLY data the lab ever hands to a host application, and it is built
// from an allow-list: no password, no part of a password, no hash.

import { gradeQuiz } from './quiz.js';

export const LAB_ID = 'miran-password-security';
export const LAB_VERSION = '1.0.0';
export const BADGE_THRESHOLD = 70;

/** Mask a password for display in the report: first and last character only. */
export function maskPassword(password) {
  const arr = Array.from(password || '');
  if (arr.length === 0) return '';
  if (arr.length <= 4) return '•'.repeat(arr.length);
  return `${arr[0]}${'•'.repeat(arr.length - 2)}${arr[arr.length - 1]}`;
}

export function lengthBand(length) {
  if (length < 8) return 'under_8';
  if (length < 12) return '8_11';
  if (length < 15) return '12_14';
  return '15_plus';
}

/**
 * Score out of 100.
 * 40 final strength + 20 improvement + 30 quiz + 10 completing every stage.
 */
export function computeScore({ firstScore, finalScore, attempts, quizAnswers, completedAllStages }) {
  const strength = Math.round((finalScore / 4) * 40);
  let improvement = 0;
  if (finalScore === 4) improvement = 20;
  else if (attempts > 1) improvement = Math.max(0, Math.min(20, (finalScore - firstScore) * 7));
  const quiz = gradeQuiz(quizAnswers);
  const completion = completedAllStages ? 10 : 0;
  const total = strength + improvement + quiz.points + completion;
  return {
    total, strength, improvement, quiz: quiz.points, quizCorrect: quiz.correct,
    quizTotal: quiz.total, completion, badgeEarned: total >= BADGE_THRESHOLD,
  };
}

function attemptSummary(attempt) {
  if (!attempt) return null;
  return {
    strengthScore: attempt.analysis.score,
    lengthBand: lengthBand(attempt.analysis.length),
    findingTypes: [...new Set(attempt.analysis.findings.map((f) => f.type))],
    crackedByDictionary: Boolean(attempt.dictionary && attempt.dictionary.found),
  };
}

const ALLOWED_KEYS = [
  'labId', 'version', 'lang', 'completedAt', 'durationSeconds', 'attempts', 'score', 'before', 'after',
];

/**
 * Build the completion summary passed to onComplete(). Contains scores and categories only.
 */
export function buildSummary(state, score) {
  const first = state.attempts[0];
  const last = state.attempts[state.attempts.length - 1];
  const summary = {
    labId: LAB_ID,
    version: LAB_VERSION,
    lang: state.lang,
    completedAt: new Date().toISOString(),
    durationSeconds: Math.round((Date.now() - state.startedAt) / 1000),
    attempts: state.attempts.length,
    score: {
      total: score.total,
      strength: score.strength,
      improvement: score.improvement,
      quiz: score.quiz,
      completion: score.completion,
      quizCorrect: score.quizCorrect,
      quizTotal: score.quizTotal,
      badgeEarned: score.badgeEarned,
    },
    before: attemptSummary(first),
    after: attemptSummary(last),
  };
  // Defensive: keep allowed keys only.
  return Object.fromEntries(Object.entries(summary).filter(([k]) => ALLOWED_KEYS.includes(k)));
}

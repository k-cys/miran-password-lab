// Password strength engine.
// Finds the cheapest way to build the password from known patterns plus brute-forced
// leftovers (the method used by Dropbox's zxcvbn), then turns that into a guess count,
// a 0-4 score and a list of findings for the learner. Pure functions, no DOM.

import {
  omnimatch, DICTIONARIES, REFERENCE_YEAR, REFERENCE_HIJRI_YEAR,
} from './matchers.js';
import { QWERTY_STARTING_POSITIONS, QWERTY_AVERAGE_DEGREE } from './keyboards.js';

// zxcvbn uses 10,000 here. MIRAN uses 1,000 so that common "word + year + symbol" passwords,
// which rule-based attacks crack quickly, are not rated "strong".
const MIN_GUESSES_BEFORE_GROWING_SEQUENCE = 1000;
const MIN_SUBMATCH_GUESSES_SINGLE_CHAR = 10;
const MIN_SUBMATCH_GUESSES_MULTI_CHAR = 50;
const MIN_YEAR_SPACE = 20;

// Character pools used for brute-force segments and naive entropy.
export const POOLS = Object.freeze({
  lower: 26, upper: 26, digit: 10, symbol: 33, arabic: 36, other: 100,
});

const chars = (s) => Array.from(s);

export function classOf(c) {
  if (/[a-z]/.test(c)) return 'lower';
  if (/[A-Z]/.test(c)) return 'upper';
  if (/[0-9]/.test(c)) return 'digit';
  if (/[؀-ۿ]/.test(c)) return 'arabic';
  if (/[\x20-\x7E]/.test(c)) return 'symbol';
  return 'other';
}

/** Which character classes appear in a string, and the combined pool size. */
export function characterClasses(text) {
  const present = { lower: false, upper: false, digit: false, symbol: false, arabic: false, other: false };
  for (const c of chars(text)) present[classOf(c)] = true;
  const poolSize = Object.entries(present).reduce((sum, [k, v]) => sum + (v ? POOLS[k] : 0), 0);
  return { present, poolSize, count: Object.values(present).filter(Boolean).length };
}

function nCk(n, k) {
  if (k > n) return 0;
  if (k === 0) return 1;
  let r = 1;
  for (let d = 1; d <= k; d += 1) { r *= n; r /= d; n -= 1; }
  return r;
}

function factorial(n) {
  let f = 1;
  for (let i = 2; i <= n; i += 1) f *= i;
  return f;
}

// ---------------------------------------------------------------------------
// Guess estimates per pattern
// ---------------------------------------------------------------------------
function uppercaseVariations(token) {
  const word = chars(token);
  const upper = word.filter((c) => /[A-Z]/.test(c)).length;
  const lower = word.filter((c) => /[a-z]/.test(c)).length;
  if (upper === 0) return 1;
  const startUpper = /^[A-Z][^A-Z]+$/.test(token);
  const endUpper = /^[^A-Z]+[A-Z]$/.test(token);
  const allUpper = /^[^a-z]+$/.test(token);
  if (startUpper || endUpper || allUpper) return 2;
  let variations = 0;
  for (let i = 1; i <= Math.min(upper, lower); i += 1) variations += nCk(upper + lower, i);
  return variations;
}

function l33tVariations(match) {
  if (!match.l33t) return 1;
  let variations = 1;
  const tokenChars = chars(match.token.toLowerCase());
  for (const [subbed, unsubbed] of Object.entries(match.sub)) {
    const s = tokenChars.filter((c) => c === subbed).length;
    const u = tokenChars.filter((c) => c === unsubbed).length;
    if (s === 0 || u === 0) {
      variations *= 2;
    } else {
      let possibilities = 0;
      for (let i = 1; i <= Math.min(u, s); i += 1) possibilities += nCk(u + s, i);
      variations *= possibilities;
    }
  }
  return variations;
}

function spatialGuesses(match) {
  const s = QWERTY_STARTING_POSITIONS;
  const d = QWERTY_AVERAGE_DEGREE;
  const L = chars(match.token).length;
  const t = match.turns;
  let guesses = 0;
  for (let i = 2; i <= L; i += 1) {
    for (let j = 1; j <= Math.min(t, i - 1); j += 1) guesses += nCk(i - 1, j - 1) * s * d ** j;
  }
  if (match.shiftedCount) {
    const S = match.shiftedCount;
    const U = L - S;
    if (S === 0 || U === 0) {
      guesses *= 2;
    } else {
      let variations = 0;
      for (let i = 1; i <= Math.min(S, U); i += 1) variations += nCk(S + U, i);
      guesses *= variations;
    }
  }
  return guesses;
}

function sequenceGuesses(match) {
  const first = match.token[0];
  let base;
  if ('aAzZ019'.includes(first)) base = 4;
  else if (/\d/.test(first)) base = 10;
  else if (match.sequenceName === 'arabic') base = 28;
  else base = 26;
  if (!match.ascending) base *= 2;
  return base * chars(match.token).length;
}

function yearSpace(year, calendar) {
  const ref = calendar === 'hijri' ? REFERENCE_HIJRI_YEAR : REFERENCE_YEAR;
  return Math.max(Math.abs(year - ref), MIN_YEAR_SPACE);
}

function bruteforceGuesses(token) {
  const { poolSize } = characterClasses(token);
  const guesses = poolSize ** chars(token).length;
  return Number.isFinite(guesses) ? guesses : Number.MAX_VALUE;
}

export function estimateGuesses(match, password) {
  if (match.guesses) return match.guesses;
  const len = chars(match.token).length;
  let minGuesses = 1;
  if (len < chars(password).length) {
    minGuesses = len === 1 ? MIN_SUBMATCH_GUESSES_SINGLE_CHAR : MIN_SUBMATCH_GUESSES_MULTI_CHAR;
  }
  let guesses;
  switch (match.pattern) {
    case 'bruteforce': {
      guesses = bruteforceGuesses(match.token);
      const min = len === 1 ? MIN_SUBMATCH_GUESSES_SINGLE_CHAR + 1 : MIN_SUBMATCH_GUESSES_MULTI_CHAR + 1;
      guesses = Math.max(guesses, min);
      break;
    }
    case 'dictionary':
      guesses = match.rank * uppercaseVariations(match.token) * l33tVariations(match)
        * (match.reversed ? 2 : 1) * (match.layout ? 2 : 1);
      break;
    case 'spatial': guesses = spatialGuesses(match); break;
    case 'sequence': guesses = sequenceGuesses(match); break;
    case 'repeat': guesses = match.baseGuesses * match.repeatCount; break;
    case 'year': guesses = yearSpace(match.year, match.calendar); break;
    case 'date':
      guesses = yearSpace(match.year, match.calendar) * 365 * (match.separator ? 4 : 1);
      break;
    case 'phone': guesses = 1e8; break;
    default: guesses = bruteforceGuesses(match.token);
  }
  match.guesses = Math.max(guesses, minGuesses);
  match.guessesLog10 = Math.log10(match.guesses);
  return match.guesses;
}

// ---------------------------------------------------------------------------
// Most guessable match sequence (dynamic programming, after zxcvbn)
// ---------------------------------------------------------------------------
export function mostGuessableMatchSequence(password, matches, excludeAdditive = false) {
  const arr = chars(password);
  const n = arr.length;
  const byJ = Array.from({ length: n }, () => []);
  for (const m of matches) byJ[m.j].push(m);
  for (const list of byJ) list.sort((a, b) => a.i - b.i);

  const optimal = {
    m: Array.from({ length: n }, () => new Map()),
    pi: Array.from({ length: n }, () => new Map()),
    g: Array.from({ length: n }, () => new Map()),
  };

  const update = (m, l) => {
    const k = m.j;
    let pi = estimateGuesses(m, password);
    if (l > 1) pi *= optimal.pi[m.i - 1].get(l - 1);
    let g = factorial(l) * pi;
    if (!excludeAdditive) g += MIN_GUESSES_BEFORE_GROWING_SEQUENCE ** (l - 1);
    for (const [competingL, competingG] of optimal.g[k]) {
      if (competingL > l) continue;
      if (competingG <= g) return;
    }
    optimal.g[k].set(l, g);
    optimal.m[k].set(l, m);
    optimal.pi[k].set(l, pi);
  };

  const makeBruteforce = (i, j) => ({ pattern: 'bruteforce', i, j, token: arr.slice(i, j + 1).join('') });

  const bruteforceUpdate = (k) => {
    update(makeBruteforce(0, k), 1);
    for (let i = 1; i <= k; i += 1) {
      const m = makeBruteforce(i, k);
      for (const [l, last] of optimal.m[i - 1]) {
        if (last.pattern === 'bruteforce') continue;
        update(m, l + 1);
      }
    }
  };

  for (let k = 0; k < n; k += 1) {
    for (const m of byJ[k]) {
      if (m.i > 0) {
        for (const l of optimal.m[m.i - 1].keys()) update(m, l + 1);
      } else {
        update(m, 1);
      }
    }
    bruteforceUpdate(k);
  }

  const sequence = [];
  let guesses = 1;
  if (n > 0) {
    let k = n - 1;
    let bestL = null;
    let bestG = Infinity;
    for (const [l, g] of optimal.g[k]) {
      if (g < bestG) { bestG = g; bestL = l; }
    }
    guesses = bestG;
    let l = bestL;
    while (k >= 0) {
      const m = optimal.m[k].get(l);
      sequence.unshift(m);
      k = m.i - 1;
      l -= 1;
    }
  }
  return { guesses, guessesLog10: Math.log10(guesses), sequence };
}

// ---------------------------------------------------------------------------
// Score and findings
// ---------------------------------------------------------------------------
export function scoreFromGuesses(guesses) {
  const delta = 5;
  if (guesses < 1e3 + delta) return 0;
  if (guesses < 1e6 + delta) return 1;
  if (guesses < 1e8 + delta) return 2;
  if (guesses < 1e10 + delta) return 3;
  return 4;
}

const SEVERITY_ORDER = { critical: 0, warning: 1, info: 2 };

function findingFromMatch(m, password) {
  const base = { span: [m.i, m.j], token: m.token };
  const whole = m.i === 0 && m.j === chars(password).length - 1;
  switch (m.pattern) {
    case 'dictionary': {
      if (m.layout) return { ...base, type: 'wrong_layout', severity: 'warning', meta: { layout: m.layout, word: m.matchedWord } };
      let type;
      if (m.dictionary === 'passwords') type = whole ? 'common_password' : 'common_password_part';
      else if (m.dictionary === 'names') type = 'name';
      else if (m.dictionary === 'local') type = 'local_word';
      else if (m.dictionary === 'arabic') type = 'arabic_word';
      else type = 'dictionary_word';
      const severity = type === 'common_password' || (whole && m.rank <= 1000) ? 'critical' : 'warning';
      return {
        ...base, type, severity,
        meta: { word: m.matchedWord, rank: m.rank, reversed: m.reversed, l33t: m.l33t },
      };
    }
    case 'spatial': return { ...base, type: 'keyboard_walk', severity: 'warning', meta: { graph: m.graph } };
    case 'sequence': return { ...base, type: 'sequence', severity: 'warning', meta: {} };
    case 'repeat':
      if (Array.from(m.token).length < 3) return null;
      return { ...base, type: 'repeat', severity: 'warning', meta: { base: m.baseToken, count: m.repeatCount } };
    case 'year': return { ...base, type: 'year', severity: 'warning', meta: { year: m.year, calendar: m.calendar } };
    case 'date': return { ...base, type: 'date', severity: 'warning', meta: { calendar: m.calendar } };
    case 'phone': return { ...base, type: 'phone', severity: 'critical', meta: {} };
    default: return null;
  }
}

function globalFindings(password, classes, sequence) {
  const out = [];
  const len = chars(password).length;
  if (len < 8) out.push({ type: 'too_short', severity: 'critical', span: null, meta: { length: len } });
  else if (len < 12) out.push({ type: 'short', severity: 'warning', span: null, meta: { length: len } });
  else if (len < 15) out.push({ type: 'below_15', severity: 'info', span: null, meta: { length: len } });
  if (classes.count <= 1 && len > 0) out.push({ type: 'one_char_type', severity: 'warning', span: null, meta: {} });
  if (/^[A-Z][a-z]+/.test(password) && !/[A-Z]/.test(password.slice(1))) {
    out.push({ type: 'capital_start', severity: 'info', span: [0, 0], meta: {} });
  }
  const ending = /[a-zA-Z؀-ۿ]([0-9!@#$%^&*?.]{1,4})$/.exec(password);
  if (ending && sequence.some((m) => m.pattern === 'dictionary')) {
    const start = chars(password).length - chars(ending[1]).length;
    out.push({ type: 'predictable_ending', severity: 'info', span: [start, chars(password).length - 1], meta: {} });
  }
  return out;
}

/**
 * Analyse a password. Returns everything the UI and report need.
 * The returned object contains the password's patterns but the caller decides what to keep.
 */
export function analyze(password) {
  const pw = String(password || '');
  const length = chars(pw).length;
  const classes = characterClasses(pw);
  if (!length) {
    return {
      length: 0, guesses: 0, guessesLog10: 0, score: 0, sequence: [], findings: [],
      classes, naiveEntropyBits: 0, isCommonPassword: false,
    };
  }
  const matches = omnimatch(pw);
  // Repeat matches need their base token's own estimate.
  for (const m of matches) {
    if (m.pattern === 'repeat') {
      const base = mostGuessableMatchSequence(m.baseToken, omnimatch(m.baseToken));
      m.baseGuesses = base.guesses;
    }
  }
  const result = mostGuessableMatchSequence(pw, matches);
  const findings = [];
  for (const m of result.sequence) {
    const f = findingFromMatch(m, pw);
    if (f) findings.push(f);
  }
  // Report a whole-password blocklist hit even if the optimal sequence split it differently.
  const commonRank = DICTIONARIES.passwords.get(pw.toLowerCase());
  if (commonRank && !findings.some((f) => f.type === 'common_password')) {
    findings.unshift({
      type: 'common_password', severity: 'critical', span: [0, length - 1], token: pw,
      meta: { word: pw.toLowerCase(), rank: commonRank },
    });
  }
  // Personal data (phone numbers) is always reported, even when a cheaper explanation won.
  for (const m of matches) {
    if (m.pattern === 'phone' && !findings.some((f) => f.type === 'phone')) {
      findings.push(findingFromMatch(m, pw));
    }
  }
  findings.push(...globalFindings(pw, classes, result.sequence));
  let { guesses } = result;
  if (commonRank) guesses = Math.min(guesses, commonRank);
  const score = scoreFromGuesses(guesses);
  // For a very strong password, remaining patterns are notes, not warnings.
  if (score === 4) for (const f of findings) if (f.severity === 'warning') f.severity = 'info';
  findings.sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]);

  return {
    length,
    guesses,
    guessesLog10: Math.log10(Math.max(guesses, 1)),
    score,
    sequence: result.sequence,
    findings,
    classes,
    naiveEntropyBits: classes.poolSize ? length * Math.log2(classes.poolSize) : 0,
    isCommonPassword: Boolean(commonRank),
  };
}

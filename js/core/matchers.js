// Pattern matchers for the strength engine (zxcvbn-style, extended for Arabic contexts).
// Each matcher returns "match" objects: { pattern, i, j, token, ...meta }
// where i and j are inclusive character indices into the password.
// Pure functions, no DOM, no network.

import { COMMON_PASSWORDS } from '../../data/common-passwords.js';
import { ENGLISH_WORDS } from '../../data/english-words.js';
import { NAMES_LATIN, PLACES, TEAMS, PHRASES, ARABIC_WORDS } from '../../data/local-words.js';
import {
  QWERTY_GRAPH, toBaseKey, arabicToLatin, latinToArabic,
} from './keyboards.js';

// ---------------------------------------------------------------------------
// Ranked dictionaries: word -> rank (1 = most common)
// ---------------------------------------------------------------------------
function ranked(list) {
  const map = new Map();
  list.forEach((word) => {
    const w = String(word).toLowerCase();
    if (!map.has(w)) map.set(w, map.size + 1);
  });
  return map;
}

export const DICTIONARIES = {
  passwords: ranked(COMMON_PASSWORDS),
  english: ranked(ENGLISH_WORDS),
  names: ranked(NAMES_LATIN),
  local: ranked([...PLACES, ...TEAMS, ...PHRASES]),
  arabic: ranked(ARABIC_WORDS),
};

const LATIN_DICTS = ['passwords', 'english', 'names', 'local'];
const MAX_WORD_LENGTH = 24;

export const REFERENCE_YEAR = 2026;
export const REFERENCE_HIJRI_YEAR = 1448;

const chars = (s) => Array.from(s);
const sliceChars = (arr, i, j) => arr.slice(i, j + 1).join('');

// ---------------------------------------------------------------------------
// Dictionary matching (also used for reversed, l33t and keyboard-layout matching)
// ---------------------------------------------------------------------------
function dictionaryMatchOn(arr, dictNames, minLength = 3) {
  const matches = [];
  const n = arr.length;
  const lower = arr.map((c) => c.toLowerCase());
  for (let i = 0; i < n; i += 1) {
    for (let j = i; j < Math.min(n, i + MAX_WORD_LENGTH); j += 1) {
      const len = j - i + 1;
      const whole = i === 0 && j === n - 1;
      if (len < minLength && !whole) continue;
      const word = lower.slice(i, j + 1).join('');
      for (const dict of dictNames) {
        const rank = DICTIONARIES[dict].get(word);
        if (rank) {
          matches.push({
            pattern: 'dictionary', i, j, token: sliceChars(arr, i, j),
            matchedWord: word, rank, dictionary: dict,
            reversed: false, l33t: false, layout: null,
          });
        }
      }
    }
  }
  return matches;
}

export function dictionaryMatch(password) {
  const arr = chars(password);
  return [
    ...dictionaryMatchOn(arr, LATIN_DICTS),
    ...dictionaryMatchOn(arr, ['arabic'], 2),
  ];
}

export function reverseDictionaryMatch(password) {
  const arr = chars(password);
  const n = arr.length;
  const reversed = [...arr].reverse();
  return dictionaryMatchOn(reversed, LATIN_DICTS, 4)
    .filter((m) => m.matchedWord !== [...m.matchedWord].reverse().join('')) // skip palindromes
    .map((m) => ({
      ...m,
      i: n - 1 - m.j,
      j: n - 1 - m.i,
      token: sliceChars(arr, n - 1 - m.j, n - 1 - m.i),
      reversed: true,
    }));
}

// ---------------------------------------------------------------------------
// L33t (leetspeak) matching
// ---------------------------------------------------------------------------
export const L33T_TABLE = Object.freeze({
  a: ['4', '@'], b: ['8'], c: ['(', '{', '[', '<'], e: ['3'], g: ['6', '9'],
  i: ['1', '!', '|'], l: ['1', '|', '7'], o: ['0'], s: ['$', '5'], t: ['+', '7'],
  x: ['%'], z: ['2'],
});

function relevantL33tSubtable(password) {
  const present = new Set(chars(password));
  const sub = {};
  for (const [letter, subs] of Object.entries(L33T_TABLE)) {
    const found = subs.filter((s) => present.has(s));
    if (found.length) sub[letter] = found;
  }
  return sub;
}

// Enumerate possible substitution maps (symbol -> letter). Ambiguous symbols such as "1"
// (i or l) produce more than one map. Capped to keep the work small.
function enumerateL33tSubs(table) {
  let subs = [{}];
  for (const [letter, symbols] of Object.entries(table)) {
    for (const symbol of symbols) {
      const next = [];
      for (const sub of subs) {
        if (sub[symbol]) {
          next.push(sub);
          next.push({ ...sub, [symbol]: letter });
        } else {
          next.push({ ...sub, [symbol]: letter });
        }
      }
      subs = next.slice(0, 32);
    }
  }
  const seen = new Set();
  return subs.filter((s) => {
    const key = JSON.stringify(Object.entries(s).sort());
    if (seen.has(key) || !Object.keys(s).length) return false;
    seen.add(key);
    return true;
  });
}

export function l33tMatch(password) {
  const arr = chars(password);
  const out = [];
  for (const sub of enumerateL33tSubs(relevantL33tSubtable(password))) {
    const translated = arr.map((c) => sub[c] || c);
    for (const m of dictionaryMatchOn(translated, LATIN_DICTS, 3)) {
      const token = sliceChars(arr, m.i, m.j);
      if (token.toLowerCase() === m.matchedWord) continue; // no substitution actually used
      const used = {};
      for (const c of chars(token)) if (sub[c]) used[c] = sub[c];
      if (!Object.keys(used).length) continue;
      out.push({ ...m, token, l33t: true, sub: used });
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Wrong keyboard layout: English words typed with the keyboard set to Arabic, and
// Arabic words typed with the keyboard set to English.
// ---------------------------------------------------------------------------
const ARABIC_LETTER = /[ء-ي]/;

export function layoutMatch(password) {
  const arr = chars(password);
  const n = arr.length;
  const out = [];
  // Arabic runs read as Latin keys.
  let i = 0;
  while (i < n) {
    if (!ARABIC_LETTER.test(arr[i])) { i += 1; continue; }
    let j = i;
    while (j + 1 < n && ARABIC_LETTER.test(arr[j + 1])) j += 1;
    const run = arr.slice(i, j + 1);
    const latin = arabicToLatin(run.join(''));
    if (latin) {
      for (const m of dictionaryMatchOn(chars(latin), LATIN_DICTS, 3)) {
        out.push({
          ...m, i: i + m.i, j: i + m.j, token: sliceChars(arr, i + m.i, i + m.j),
          layout: 'arabic-typed-english',
        });
      }
    }
    i = j + 1;
  }
  // Latin substrings read as Arabic letters.
  for (let a = 0; a < n; a += 1) {
    for (let b = a + 1; b < Math.min(n, a + 14); b += 1) {
      const token = sliceChars(arr, a, b);
      const arabic = latinToArabic(token);
      if (!arabic) break;
      const rank = DICTIONARIES.arabic.get(arabic);
      if (rank && arabic.length >= 2) {
        out.push({
          pattern: 'dictionary', i: a, j: b, token, matchedWord: arabic, rank,
          dictionary: 'arabic', reversed: false, l33t: false, layout: 'english-typed-arabic',
        });
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Keyboard walks (spatial), QWERTY with Arabic letters mapped onto the same keys
// ---------------------------------------------------------------------------
export function spatialMatch(password) {
  const arr = chars(password);
  const n = arr.length;
  const out = [];
  let i = 0;
  while (i < n - 1) {
    let j = i + 1;
    let lastDirection = null;
    let turns = 0;
    const first = toBaseKey(arr[i]);
    if (!first) { i += 1; continue; }
    let shiftedCount = first.shifted ? 1 : 0;
    let arabic = first.arabic;
    for (;;) {
      const prev = j - 1 < n ? toBaseKey(arr[j - 1]) : null;
      const cur = j < n ? toBaseKey(arr[j]) : null;
      let found = false;
      if (prev && cur) {
        const adjacents = QWERTY_GRAPH[prev.key] || [];
        const direction = adjacents.indexOf(cur.key);
        if (direction !== -1) {
          found = true;
          if (direction !== lastDirection) { turns += 1; lastDirection = direction; }
          if (cur.shifted) shiftedCount += 1;
          if (cur.arabic) arabic = true;
        }
      }
      if (found) {
        j += 1;
      } else {
        if (j - i > 2) {
          out.push({
            pattern: 'spatial', i, j: j - 1, token: sliceChars(arr, i, j - 1),
            graph: arabic ? 'arabic' : 'qwerty', turns, shiftedCount,
          });
        }
        i = j;
        break;
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Sequences: abcd, 1357, 9876, أبتث
// ---------------------------------------------------------------------------
function charClass(c) {
  if (/[a-z]/.test(c)) return 'lower';
  if (/[A-Z]/.test(c)) return 'upper';
  if (/[0-9]/.test(c)) return 'digit';
  if (ARABIC_LETTER.test(c)) return 'arabic';
  return null;
}

export function sequenceMatch(password) {
  const arr = chars(password);
  const n = arr.length;
  if (n < 3) return [];
  const out = [];
  const push = (i, j, delta) => {
    const len = j - i + 1;
    if (len < 3 || Math.abs(delta) > 5 || delta === 0) return;
    const token = sliceChars(arr, i, j);
    const cls = charClass(arr[i]);
    if (!cls || arr.slice(i, j + 1).some((c) => charClass(c) !== cls)) return;
    out.push({ pattern: 'sequence', i, j, token, sequenceName: cls, ascending: delta > 0, delta });
  };
  let i = 0;
  let lastDelta = null;
  for (let k = 1; k < n; k += 1) {
    const delta = arr[k].codePointAt(0) - arr[k - 1].codePointAt(0);
    if (lastDelta === null) lastDelta = delta;
    if (delta === lastDelta) continue;
    push(i, k - 1, lastDelta);
    i = k - 1;
    lastDelta = delta;
  }
  push(i, n - 1, lastDelta);
  return out;
}

// ---------------------------------------------------------------------------
// Repeats: aaaa, abcabc. Base guesses are filled in later by the strength engine.
// ---------------------------------------------------------------------------
export function repeatMatch(password) {
  const out = [];
  const greedy = /(.+)\1+/gu;
  const lazy = /(.+?)\1+/gu;
  const lazyAnchored = /^(.+?)\1+$/u;
  let lastIndex = 0;
  const arr = chars(password);
  while (lastIndex < password.length) {
    greedy.lastIndex = lastIndex;
    lazy.lastIndex = lastIndex;
    const g = greedy.exec(password);
    const l = lazy.exec(password);
    if (!g) break;
    let match;
    let base;
    if (g[0].length > l[0].length) {
      match = g;
      base = lazyAnchored.exec(g[0])[1];
    } else {
      match = l;
      base = l[1];
    }
    const iUnits = match.index;
    const i = chars(password.slice(0, iUnits)).length;
    const len = chars(match[0]).length;
    const j = i + len - 1;
    out.push({
      pattern: 'repeat', i, j, token: sliceChars(arr, i, j), baseToken: base,
      repeatCount: len / chars(base).length,
    });
    lastIndex = match.index + match[0].length;
  }
  return out;
}

// ---------------------------------------------------------------------------
// Years and dates (Gregorian and Hijri)
// ---------------------------------------------------------------------------
const GREGORIAN = { min: 1900, max: 2050, ref: REFERENCE_YEAR };
const HIJRI = { min: 1350, max: 1460, ref: REFERENCE_HIJRI_YEAR };

function yearKind(year) {
  if (year >= GREGORIAN.min && year <= GREGORIAN.max) return 'gregorian';
  if (year >= HIJRI.min && year <= HIJRI.max) return 'hijri';
  return null;
}

export function yearMatch(password) {
  const out = [];
  const arr = chars(password);
  for (let start = 0; start <= arr.length - 4; start += 1) {
    const token = sliceChars(arr, start, start + 3);
    if (!/^\d{4}$/.test(token)) continue;
    const year = Number(token);
    const kind = yearKind(year);
    if (kind) out.push({ pattern: 'year', i: start, j: start + 3, token, year, calendar: kind });
  }
  return out;
}

function twoToFourDigitYear(y) {
  if (y > 99) return y;
  return y > 50 ? 1900 + y : 2000 + y;
}

function validDate(d, m, y) {
  const kind = yearKind(y);
  if (!kind) return null;
  if (m < 1 || m > 12 || d < 1) return null;
  if (d > (kind === 'hijri' ? 30 : 31)) return null;
  return kind;
}

// Splits of a 4 to 8 digit string into day, month and year (zxcvbn-style).
const DATE_SPLITS = {
  4: [[1, 2], [2, 3]],
  5: [[1, 3], [2, 3]],
  6: [[1, 2], [2, 4], [4, 5]],
  7: [[1, 3], [2, 3], [4, 5], [4, 6]],
  8: [[2, 4], [4, 6]],
};

function bestDmy(digits) {
  const candidates = [];
  for (const [k, l] of DATE_SPLITS[digits.length] || []) {
    const parts = [digits.slice(0, k), digits.slice(k, l), digits.slice(l)].map(Number);
    // Try year at the end or at the start, with day/month in either order.
    const orders = [
      [parts[0], parts[1], parts[2]], [parts[1], parts[0], parts[2]],
      [parts[1], parts[2], parts[0]], [parts[2], parts[1], parts[0]],
    ];
    for (const [d, m, yRaw] of orders) {
      const y = twoToFourDigitYear(yRaw);
      const kind = validDate(d, m, y);
      if (kind) candidates.push({ day: d, month: m, year: y, calendar: kind });
    }
  }
  if (!candidates.length) return null;
  const distance = (c) => Math.abs(c.year - (c.calendar === 'hijri' ? HIJRI.ref : GREGORIAN.ref));
  return candidates.sort((a, b) => distance(a) - distance(b))[0];
}

export function dateMatch(password) {
  const arr = chars(password);
  const n = arr.length;
  const out = [];
  // Without separators: 4 to 8 digits.
  for (let i = 0; i <= n - 4; i += 1) {
    for (let j = i + 3; j <= Math.min(n - 1, i + 7); j += 1) {
      const token = sliceChars(arr, i, j);
      if (!/^\d+$/.test(token)) break;
      const dmy = bestDmy(token);
      if (dmy) out.push({ pattern: 'date', i, j, token, separator: '', ...dmy });
    }
  }
  // With separators: 1-2 digits, sep, 1-2 digits, same sep, 2 or 4 digits (or year first).
  const sepRe = /^(\d{1,4})([\s/\\_.-])(\d{1,2})\2(\d{1,4})$/;
  for (let i = 0; i <= n - 6; i += 1) {
    for (let j = i + 5; j <= Math.min(n - 1, i + 9); j += 1) {
      const token = sliceChars(arr, i, j);
      const m = sepRe.exec(token);
      if (!m) continue;
      const a = Number(m[1]);
      const b = Number(m[3]);
      const c = Number(m[4]);
      const options = m[1].length === 4
        ? [[c, b, a]]
        : [[a, b, twoToFourDigitYear(c)], [b, a, twoToFourDigitYear(c)]];
      for (const [d, mo, y] of options) {
        const kind = validDate(d, mo, y);
        if (kind) {
          out.push({ pattern: 'date', i, j, token, separator: m[2], day: d, month: mo, year: y, calendar: kind });
          break;
        }
      }
    }
  }
  return out;
}

// ---------------------------------------------------------------------------
// Saudi mobile numbers: 05XXXXXXXX, 9665XXXXXXXX, +9665XXXXXXXX, 009665XXXXXXXX
// ---------------------------------------------------------------------------
export function phoneMatch(password) {
  const out = [];
  const re = /(?:\+?966|00966|0)5\d{8}/g;
  let m;
  while ((m = re.exec(password)) !== null) {
    const i = chars(password.slice(0, m.index)).length;
    out.push({ pattern: 'phone', i, j: i + m[0].length - 1, token: m[0] });
  }
  return out;
}

/** Run every matcher. */
export function omnimatch(password) {
  if (!password) return [];
  return [
    ...dictionaryMatch(password),
    ...reverseDictionaryMatch(password),
    ...l33tMatch(password),
    ...layoutMatch(password),
    ...spatialMatch(password),
    ...sequenceMatch(password),
    ...repeatMatch(password),
    ...yearMatch(password),
    ...dateMatch(password),
    ...phoneMatch(password),
  ].sort((a, b) => (a.i - b.i) || (a.j - b.j));
}

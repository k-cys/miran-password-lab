// Keyboard layouts used to detect keyboard walks and "wrong layout" typing.
// Pure data and helpers, no DOM.

// US QWERTY rows: base characters and their shifted characters.
const QWERTY_ROWS = [
  ['`1234567890-=', '~!@#$%^&*()_+'],
  ['qwertyuiop[]\\', 'QWERTYUIOP{}|'],
  ["asdfghjkl;'", 'ASDFGHJKL:"'],
  ['zxcvbnm,./', 'ZXCVBNM<>?'],
];

// Arabic (101) layout: the Arabic character produced by each QWERTY key.
// "b" produces the two-character ligature "لا".
export const LATIN_TO_ARABIC = Object.freeze({
  '`': 'ذ', q: 'ض', w: 'ص', e: 'ث', r: 'ق', t: 'ف', y: 'غ', u: 'ع', i: 'ه', o: 'خ', p: 'ح',
  '[': 'ج', ']': 'د', a: 'ش', s: 'س', d: 'ي', f: 'ب', g: 'ل', h: 'ا', j: 'ت', k: 'ن', l: 'م',
  ';': 'ك', "'": 'ط', z: 'ئ', x: 'ء', c: 'ؤ', v: 'ر', b: 'لا', n: 'ى', m: 'ة', ',': 'و',
  '.': 'ز', '/': 'ظ',
});

// Reverse map, Arabic character -> QWERTY key. Common alternative letters typed on the
// same keys (for example أ/إ/آ share keys with shift) are folded to their base key.
export const ARABIC_TO_LATIN = (() => {
  const map = {};
  for (const [latin, arabic] of Object.entries(LATIN_TO_ARABIC)) {
    if (arabic.length === 1) map[arabic] = latin;
  }
  Object.assign(map, { 'أ': 'h', 'إ': 'h', 'آ': 'h', 'ؤ': 'c', 'ئ': 'z' });
  return Object.freeze(map);
})();

// Build the "slanted" adjacency graph used by zxcvbn-style spatial matching.
// Each key has up to six neighbours, in a fixed direction order so we can count turns.
function buildGraph(rows) {
  const pos = {};
  rows.forEach(([base], r) => {
    [...base].forEach((ch, c) => { pos[ch] = [r, c]; });
  });
  const at = {};
  for (const [ch, [r, c]] of Object.entries(pos)) at[`${r},${c}`] = ch;
  const dirs = [[0, -1], [-1, 0], [-1, 1], [0, 1], [1, 0], [1, -1]];
  const graph = {};
  for (const [ch, [r, c]] of Object.entries(pos)) {
    graph[ch] = dirs.map(([dr, dc]) => at[`${r + dr},${c + dc}`] || null);
  }
  return graph;
}

export const QWERTY_GRAPH = Object.freeze(buildGraph(QWERTY_ROWS));

// Shifted character -> base key (for example "!" -> "1", "Q" -> "q").
export const SHIFT_TO_BASE = (() => {
  const map = {};
  for (const [base, shifted] of QWERTY_ROWS) {
    [...shifted].forEach((ch, i) => { map[ch] = base[i]; });
  }
  return Object.freeze(map);
})();

// zxcvbn constants for a QWERTY keyboard.
export const QWERTY_STARTING_POSITIONS = Object.keys(QWERTY_GRAPH).length;
export const QWERTY_AVERAGE_DEGREE = (() => {
  const keys = Object.keys(QWERTY_GRAPH);
  const total = keys.reduce((sum, k) => sum + QWERTY_GRAPH[k].filter(Boolean).length, 0);
  return total / keys.length;
})();

/** Convert a character to its base QWERTY key. Returns null if it is not on the keyboard. */
export function toBaseKey(ch) {
  if (QWERTY_GRAPH[ch]) return { key: ch, shifted: false, arabic: false };
  if (SHIFT_TO_BASE[ch]) return { key: SHIFT_TO_BASE[ch], shifted: true, arabic: false };
  if (ARABIC_TO_LATIN[ch]) return { key: ARABIC_TO_LATIN[ch], shifted: false, arabic: true };
  return null;
}

/** Text typed in Arabic script, read as if the keyboard had been set to English. */
export function arabicToLatin(text) {
  let out = '';
  for (const ch of text) {
    const latin = ARABIC_TO_LATIN[ch];
    if (!latin) return null;
    out += latin;
  }
  return out;
}

/** Text typed in Latin letters, read as if the keyboard had been set to Arabic. */
export function latinToArabic(text) {
  let out = '';
  for (const ch of text.toLowerCase()) {
    const arabic = LATIN_TO_ARABIC[ch];
    if (!arabic) return null;
    out += arabic;
  }
  return out;
}

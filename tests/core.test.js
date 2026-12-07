// Unit tests for the pure engine (strength, crack time, recommendations, report, hashing, i18n data).

import { test, assert, equal } from './harness.js';
import { analyze, scoreFromGuesses } from '../js/core/strength.js';
import { crackTimes, durationParts, keyspace, bruteForceSeconds } from '../js/core/crackTime.js';
import { SCENARIOS } from '../js/core/assumptions.js';
import { recommendationsFor } from '../js/core/recommendations.js';
import { maskPassword, computeScore, buildSummary, lengthBand } from '../js/core/report.js';
import { gradeQuiz, QUIZ } from '../js/core/quiz.js';
import { sha256Hex, sha256ShortHex } from '../js/core/hashing.js';
import { arabicToLatin, latinToArabic } from '../js/core/keyboards.js';
import { generatePersona } from '../js/core/persona.js';
import ar from '../i18n/ar.js';
import en from '../i18n/en.js';

const types = (pw) => analyze(pw).findings.map((f) => f.type);

// ---- Strength engine --------------------------------------------------------
test('123456 is a common password, score 0', () => {
  const a = analyze('123456');
  equal(a.score, 0);
  assert(a.isCommonPassword, 'should be flagged as common');
  assert(types('123456').includes('common_password'));
});

test('P@ssw0rd is recognised despite look-alike swaps', () => {
  const a = analyze('P@ssw0rd');
  equal(a.score, 0);
  assert(types('P@ssw0rd').includes('common_password'));
});

test('Riyadh2024! flags a local word and a year, and is not rated strong', () => {
  const a = analyze('Riyadh2024!');
  const t = types('Riyadh2024!');
  assert(t.includes('local_word'), 'local_word missing');
  assert(t.includes('year'), 'year missing');
  assert(a.score <= 2, `score should be at most 2, got ${a.score}`);
});

test('Mohammed1990 flags a name and a year', () => {
  const t = types('Mohammed1990');
  assert(t.includes('name') && t.includes('year'), t.join(','));
});

test('Arabic keyboard walk ضصثقفغ is detected (layout trick for "qwerty")', () => {
  const t = types('ضصثقفغ');
  assert(t.includes('wrong_layout') || t.includes('keyboard_walk'), t.join(','));
  equal(analyze('ضصثقفغ').score, 0);
});

test('"password" typed on the Arabic layout is detected', () => {
  equal(arabicToLatin('حشسسصخقي'), 'password');
  assert(types('حشسسصخقي').includes('wrong_layout'));
});

test('"محمد" typed on the English layout (lpl]) is detected', () => {
  equal(latinToArabic('lpl]'), 'محمد');
  assert(types('lpl]2020').includes('wrong_layout'));
});

test('keyboard walk qwertyuiop is detected', () => {
  assert(types('zxcvbnm,./').includes('keyboard_walk') || types('zxcvbnm,./').includes('common_password'));
});

test('sequences, repeats, dates and phone numbers are detected', () => {
  assert(types('Xq!abcdefg').includes('sequence'), 'sequence');
  assert(types('Kz!aaaaaaa').includes('repeat'), 'repeat');
  assert(types('15/03/1995').includes('date'), 'date');
  assert(types('0551234567').includes('phone'), 'phone');
});

test('Hijri years are recognised', () => {
  const f = analyze('Nora1445x').findings.find((x) => x.type === 'year');
  assert(f && f.meta.calendar === 'hijri', 'hijri year');
});

test('a 5-word random passphrase scores 4', () => {
  equal(analyze('lamp-orbit-cedar-velvet-river').score, 4);
});

test('8 random characters from all 94 symbols give about 6 x 10^15 guesses', () => {
  const a = analyze('k9$Tq2!z');
  assert(a.guesses > 1e15 && a.guesses < 1e16, String(a.guesses));
});

test('length findings follow NIST thresholds', () => {
  assert(types('Ab1!').includes('too_short'));
  assert(types('Xq7#mK2$pL').includes('short'));
  assert(types('Xq7#mK2$pLz9&w').includes('below_15'));
  assert(!types('Xq7#mK2$pLz9&wR').includes('below_15'));
});

test('score thresholds', () => {
  equal(scoreFromGuesses(500), 0);
  equal(scoreFromGuesses(5e5), 1);
  equal(scoreFromGuesses(5e7), 2);
  equal(scoreFromGuesses(5e9), 3);
  equal(scoreFromGuesses(5e10), 4);
});

test('empty password', () => {
  const a = analyze('');
  equal(a.length, 0);
  equal(a.findings.length, 0);
});

// ---- Crack time -------------------------------------------------------------
test('crack times: average is half of worst case, lockout row', () => {
  const times = crackTimes(1e6);
  equal(times.length, SCENARIOS.length);
  const sha = times.find((x) => x.id === 'sha256');
  assert(Math.abs(sha.worstSeconds - 2 * sha.averageSeconds) < 1e-12);
  equal(times.find((x) => x.id === 'online_lockout').cracked, false);
  equal(crackTimes(50).find((x) => x.id === 'online_lockout').cracked, true);
});

test('worked examples from the plan', () => {
  // 8 random of 94 against SHA-256 rig: about 4 hours on average.
  const hours = bruteForceSeconds(94, 8, 2.2e11) / 3600;
  assert(hours > 3 && hours < 5, `hours ${hours}`);
  // Same against Argon2id at 500/s: about 200,000 years.
  const years = bruteForceSeconds(94, 8, 500) / (365.25 * 86400);
  assert(years > 150000 && years < 250000, `years ${years}`);
  // 5 words from 7,776: about 2.8 x 10^19.
  const k = keyspace(7776, 5);
  assert(k > 2.8e19 && k < 2.9e19, String(k));
});

test('duration units', () => {
  equal(durationParts(0.2).unit, 'instant');
  equal(durationParts(30).unit, 'second');
  equal(durationParts(7200).unit, 'hour');
  equal(durationParts(86400 * 3).unit, 'day');
  equal(durationParts(365.25 * 86400 * 5).unit, 'year');
  equal(durationParts(365.25 * 86400 * 500).unit, 'century');
  equal(durationParts(365.25 * 86400 * 2e8).unit, 'never');
});

// ---- Recommendations --------------------------------------------------------
test('each finding produces a tip, without duplicates, ordered by priority', () => {
  const recs = recommendationsFor(analyze('Riyadh2024!').findings);
  const ids = recs.map((r) => r.id);
  equal(new Set(ids).size, ids.length, 'duplicates');
  assert(ids.includes('no_dates') && ids.includes('avoid_local_words'), ids.join(','));
  for (let i = 1; i < recs.length; i += 1) assert(recs[i - 1].priority <= recs[i].priority, 'order');
  equal(recommendationsFor(analyze('123456').findings)[0].id, 'avoid_common');
});

test('every tip and finding has text in both languages', () => {
  const tipIds = ['avoid_common', 'no_personal_info', 'length_15', 'avoid_common_parts', 'no_dates', 'avoid_local_words',
    'layout_trick', 'no_keyboard_walks', 'no_sequences', 'no_repeats', 'passphrase', 'mix_or_lengthen',
    'unpredictable_additions', 'leet_not_enough', 'keep_it_up'];
  for (const lang of [ar, en]) {
    for (const id of tipIds) assert(lang.tips[id] && lang.tips[id].title, `${lang.meta.name} tip ${id}`);
  }
});

// ---- Report and privacy-safe summary ----------------------------------------
test('maskPassword shows only first and last character', () => {
  equal(maskPassword('Riyadh2024!'), 'R•••••••••!');
  equal(maskPassword('abc'), '•••');
  equal(maskPassword(''), '');
});

test('score calculation', () => {
  const s = computeScore({ firstScore: 0, finalScore: 4, attempts: 2, quizAnswers: QUIZ.map((q) => q.correct), completedAllStages: true });
  equal(s.total, 100);
  assert(s.badgeEarned);
  const s2 = computeScore({ firstScore: 1, finalScore: 1, attempts: 1, quizAnswers: QUIZ.map(() => null), completedAllStages: false });
  equal(s2.total, 10);
  assert(!s2.badgeEarned);
});

test('quiz grading', () => {
  equal(gradeQuiz(QUIZ.map((q) => q.correct)).correct, QUIZ.length);
  equal(gradeQuiz(QUIZ.map(() => null)).points, 0);
});

test('completion summary never contains the password or its hash', async () => {
  const password = 'Secret-Riyadh2024!';
  const hash = await sha256Hex(password);
  const state = {
    lang: 'ar', startedAt: Date.now() - 60000,
    attempts: [{ password, hash, analysis: analyze(password), dictionary: { found: true, tried: 10, candidate: password } }],
  };
  const score = computeScore({ firstScore: 1, finalScore: 1, attempts: 1, quizAnswers: [0, 0, 0, 0, 0], completedAllStages: true });
  const json = JSON.stringify(buildSummary(state, score));
  assert(!json.includes('Secret'), 'password leaked');
  assert(!json.includes('Riyadh'), 'password fragment leaked');
  assert(!json.includes(hash), 'hash leaked');
  assert(!json.includes(hash.slice(0, 16)), 'partial hash leaked');
  assert(!/"(password|hash|candidate|token)"/i.test(json), 'forbidden key present');
  equal(lengthBand(password.length), '15_plus');
});

// ---- Hashing -----------------------------------------------------------------
test('SHA-256 known answers (Web Crypto and fast sync version agree)', async () => {
  equal(await sha256Hex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  equal(sha256ShortHex('abc'), 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad');
  equal(sha256ShortHex(''), 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855');
  for (const s of ['a', 'Zz9!', 'x'.repeat(55)]) equal(sha256ShortHex(s), await sha256Hex(s), s);
});

// ---- Persona -----------------------------------------------------------------
test('persona email always uses the reserved .test domain', () => {
  for (let i = 0; i < 20; i += 1) assert(generatePersona().email.endsWith('@miran-lab.test'));
});

// ---- i18n completeness ---------------------------------------------------------
function keysOf(obj, prefix = '') {
  return Object.entries(obj).flatMap(([k, v]) => (
    v && typeof v === 'object' && !Array.isArray(v) ? keysOf(v, `${prefix}${k}.`) : [`${prefix}${k}`]
  ));
}

test('Arabic and English have the same text keys (excluding plural forms)', () => {
  const strip = (keys) => keys.filter((k) => !/^units\.(second|minute|hour|day|month|year|century)\./.test(k));
  const a = new Set(strip(keysOf(ar)));
  const e = new Set(strip(keysOf(en)));
  const missingInEn = [...a].filter((k) => !e.has(k));
  const missingInAr = [...e].filter((k) => !a.has(k));
  equal(missingInEn.length + missingInAr.length, 0, `missing en: ${missingInEn.join(', ')} | missing ar: ${missingInAr.join(', ')}`);
});

test('array texts have the same length in both languages', () => {
  for (const key of ['stage1.learn', 'stage1.rules', 'stage4.how', 'stage7.storage']) {
    const get = (d) => key.split('.').reduce((o, p) => o[p], d);
    equal(get(ar).length, get(en).length, key);
  }
  for (const q of QUIZ) equal(ar.quiz[q.id].options.length, en.quiz[q.id].options.length, q.id);
});

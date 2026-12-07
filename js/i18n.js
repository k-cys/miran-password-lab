// Language support: text lookup, direction, number and duration formatting.
// Arabic is the default. The only value the lab ever stores is the language choice.

import ar from '../i18n/ar.js';
import en from '../i18n/en.js';
import { durationParts } from './core/crackTime.js';

export const LANGS = { ar, en };
const STORAGE_KEY = 'miran-pwlab-lang';
const SUPERSCRIPT = { '-': '⁻', 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹' };

export function savedLang() {
  try {
    const v = window.localStorage.getItem(STORAGE_KEY);
    return LANGS[v] ? v : null;
  } catch (e) {
    return null;
  }
}

export function saveLang(lang) {
  try { window.localStorage.setItem(STORAGE_KEY, lang); } catch (e) { /* storage may be disabled */ }
}

export function createI18n(initial = 'ar') {
  let lang = LANGS[initial] ? initial : 'ar';
  let dict = LANGS[lang];
  let numberFmt = new Intl.NumberFormat(dict.meta.locale, { maximumFractionDigits: 0 });
  let decimalFmt = new Intl.NumberFormat(dict.meta.locale, { maximumFractionDigits: 1 });
  let plural = new Intl.PluralRules(dict.meta.locale);

  const lookup = (key) => key.split('.').reduce((obj, part) => (obj == null ? undefined : obj[part]), dict);

  const fill = (text, vars) => String(text).replace(/\{(\w+)\}/g, (m, name) => (
    vars && vars[name] !== undefined ? String(vars[name]) : m
  ));

  const api = {
    get lang() { return lang; },
    get dir() { return dict.meta.dir; },
    setLang(next) {
      if (!LANGS[next]) return;
      lang = next;
      dict = LANGS[next];
      numberFmt = new Intl.NumberFormat(dict.meta.locale, { maximumFractionDigits: 0 });
      decimalFmt = new Intl.NumberFormat(dict.meta.locale, { maximumFractionDigits: 1 });
      plural = new Intl.PluralRules(dict.meta.locale);
    },
    /** Raw value (string, array or object). */
    raw(key) {
      const v = lookup(key);
      return v === undefined ? key : v;
    },
    /** Text with {placeholders} filled. */
    t(key, vars) {
      const v = lookup(key);
      if (v === undefined) return key;
      return typeof v === 'string' ? fill(v, vars) : v;
    },
    /** Whole number with grouping, Western digits. */
    num(n) { return numberFmt.format(Math.round(n)); },
    dec(n) { return decimalFmt.format(n); },
    /** Large numbers: grouped below ten million, otherwise "6.1 × 10¹⁵". */
    big(n) {
      if (!Number.isFinite(n)) return '∞';
      if (n < 1e7) return numberFmt.format(Math.round(n));
      const exp = Math.floor(Math.log10(n));
      const mantissa = n / 10 ** exp;
      const sup = String(exp).split('').map((c) => SUPERSCRIPT[c]).join('');
      return `${decimalFmt.format(mantissa)} × 10${sup}`;
    },
    /** Seconds as words, for example "3 hours" or "فورًا". */
    duration(seconds) {
      const { unit, value } = durationParts(seconds);
      if (unit === 'instant' || unit === 'never') return dict.units[unit];
      const forms = dict.units[unit];
      const category = plural.select(value);
      const form = forms[category] || forms.other;
      return fill(form, { n: numberFmt.format(value) });
    },
  };
  return api;
}

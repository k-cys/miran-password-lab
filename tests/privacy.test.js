// Privacy tests (browser): static scan of the source for network and storage APIs,
// the Content Security Policy in index.html, and mount/destroy behaviour.

import { test, assert, equal } from './harness.js';
import { mount } from '../js/lab.js';

const SOURCE_FILES = [
  'js/main.js', 'js/lab.js', 'js/state.js', 'js/i18n.js',
  'js/core/strength.js', 'js/core/matchers.js', 'js/core/keyboards.js', 'js/core/crackTime.js',
  'js/core/assumptions.js', 'js/core/recommendations.js', 'js/core/persona.js', 'js/core/hashing.js',
  'js/core/report.js', 'js/core/quiz.js',
  'js/workers/dictionaryAttack.worker.js', 'js/workers/bruteForce.worker.js',
  'js/ui/dom.js', 'js/ui/shell.js', 'js/ui/components.js', 'js/ui/passwordField.js', 'js/ui/charts.js',
  'js/ui/stage1-briefing.js', 'js/ui/stage2-account.js', 'js/ui/stage3-strength.js', 'js/ui/stage4-dictionary.js',
  'js/ui/stage5-bruteforce.js', 'js/ui/stage6-results.js', 'js/ui/stage7-report.js',
];

const base = new URL('../', import.meta.url);
const readSource = async (path) => (await fetch(new URL(path, base))).text();
const stripComments = (code) => code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');

const browserOnly = { browserOnly: true };

test('source code uses no network APIs', async () => {
  const forbidden = [/\bfetch\s*\(/, /XMLHttpRequest/, /sendBeacon/, /WebSocket/, /EventSource/, /\bimportScripts\s*\(/, /navigator\.connection/];
  for (const file of SOURCE_FILES) {
    const code = stripComments(await readSource(file));
    for (const re of forbidden) assert(!re.test(code), `${file} uses ${re}`);
  }
}, browserOnly);

test('source code uses no persistent storage except the language key', async () => {
  const forbidden = [/sessionStorage/, /indexedDB/, /document\.cookie/, /caches\./, /serviceWorker/];
  for (const file of SOURCE_FILES) {
    const code = stripComments(await readSource(file));
    for (const re of forbidden) assert(!re.test(code), `${file} uses ${re}`);
    if (file !== 'js/i18n.js') assert(!/localStorage/.test(code), `${file} uses localStorage`);
  }
}, browserOnly);

test('source code never uses innerHTML, outerHTML, insertAdjacentHTML or eval', async () => {
  for (const file of SOURCE_FILES) {
    const code = stripComments(await readSource(file));
    for (const re of [/innerHTML/, /outerHTML/, /insertAdjacentHTML/, /\beval\s*\(/, /new Function\s*\(/]) {
      assert(!re.test(code), `${file} uses ${re}`);
    }
  }
}, browserOnly);

test('index.html blocks all network connections with its Content Security Policy', async () => {
  const html = await readSource('index.html');
  const m = /http-equiv="Content-Security-Policy" content="([^"]+)"/.exec(html);
  assert(m, 'CSP meta tag missing');
  const csp = m[1];
  assert(/connect-src 'none'/.test(csp), 'connect-src must be none');
  assert(/default-src 'self'/.test(csp), 'default-src self');
  assert(!/unsafe-inline|unsafe-eval|https?:/.test(csp), 'no unsafe or remote sources');
}, browserOnly);

test('mount renders the lab, setLang switches direction, destroy removes it', async () => {
  const host = document.createElement('div');
  host.hidden = true;
  document.body.append(host);
  const lab = mount(host, { lang: 'ar' });
  const root = host.querySelector('.miran-pwlab');
  assert(root, 'not mounted');
  equal(root.getAttribute('dir'), 'rtl');
  lab.setLang('en');
  equal(host.querySelector('.miran-pwlab').getAttribute('dir'), 'ltr');
  equal(lab.stage, 1);
  lab.destroy();
  equal(host.querySelector('.miran-pwlab'), null);
  host.remove();
  lab.setLang('ar'); // must be a harmless no-op after destroy
}, browserOnly);

test('only the language preference is ever stored', async () => {
  const keys = Object.keys(window.localStorage).filter((k) => k.startsWith('miran'));
  assert(keys.every((k) => k === 'miran-pwlab-lang'), keys.join(','));
}, browserOnly);

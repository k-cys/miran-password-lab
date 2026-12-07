// MIRAN Password Security Lab: public API.
//
//   import { mount } from './js/lab.js';
//   const lab = mount(document.getElementById('lab-root'), {
//     lang: 'ar',                 // 'ar' (default) or 'en'
//     showHeader: true,           // false when embedded in a page that has its own header
//     logoUrl: undefined,         // optional: official MIRAN logo
//     onStageChange(stage) {},    // 1..7
//     onComplete(summary) {},     // scores and categories only, never passwords or hashes
//   });
//   lab.setLang('en');
//   lab.destroy();                // stops workers and wipes everything from memory
//
// The lab also dispatches a "miran:pwlab-complete" CustomEvent on the target element.

import { createI18n, savedLang, saveLang, LANGS } from './i18n.js';
import { createState, setStage, wipe, TOTAL_STAGES } from './state.js';
import { buildShell } from './ui/shell.js';
import { h, clear } from './ui/dom.js';
import { buildSummary, LAB_VERSION } from './core/report.js';
import * as stage1 from './ui/stage1-briefing.js';
import * as stage2 from './ui/stage2-account.js';
import * as stage3 from './ui/stage3-strength.js';
import * as stage4 from './ui/stage4-dictionary.js';
import * as stage5 from './ui/stage5-bruteforce.js';
import * as stage6 from './ui/stage6-results.js';
import * as stage7 from './ui/stage7-report.js';

const STAGES = { 1: stage1, 2: stage2, 3: stage3, 4: stage4, 5: stage5, 6: stage6, 7: stage7 };

export const VERSION = LAB_VERSION;

export function mount(target, options = {}) {
  if (!target) throw new Error('MiranPasswordLab.mount: a target element is required');
  const requested = options.lang || savedLang() || 'ar';
  const i18n = createI18n(LANGS[requested] ? requested : 'ar');
  const state = createState(i18n.lang);
  const root = h('div', { class: 'miran-pwlab' });
  let shell = null;
  let current = null;
  let destroyed = false;

  clear(target);
  target.append(root);

  const ctx = {
    state,
    i18n,
    t: (k, v) => i18n.t(k, v),
    options,
    go(stage) {
      setStage(state, stage);
      renderStage(true);
    },
    setNav: (cfg) => shell.setNav(cfg),
    announce: (msg) => shell.announce(msg),
    complete(score) {
      const summary = buildSummary(state, score);
      if (typeof options.onComplete === 'function') {
        try { options.onComplete(summary); } catch (e) { /* host errors must not break the lab */ }
      }
      target.dispatchEvent(new CustomEvent('miran:pwlab-complete', { detail: summary, bubbles: true }));
      return summary;
    },
    restart() {
      if (current && current.destroy) current.destroy();
      current = null;
      wipe(state);
      Object.assign(state, createState(i18n.lang));
      renderAll();
    },
  };

  function renderStage(focus) {
    if (current && current.destroy) current.destroy();
    clear(shell.main);
    shell.updateStepper();
    const view = STAGES[state.stage].render(ctx);
    current = view;
    shell.main.append(view.el);
    if (focus) {
      shell.main.focus({ preventScroll: true });
      root.scrollIntoView({ block: 'start', behavior: 'smooth' });
    }
    if (typeof options.onStageChange === 'function') {
      try { options.onStageChange(state.stage); } catch (e) { /* ignore host errors */ }
    }
  }

  function renderAll() {
    root.setAttribute('dir', i18n.dir);
    root.setAttribute('lang', i18n.lang);
    shell = buildShell({
      i18n,
      state,
      options,
      onLang: () => api.setLang(i18n.lang === 'ar' ? 'en' : 'ar'),
      onStep: (n) => { if (state.visited.has(n)) ctx.go(n); },
    });
    clear(root);
    root.append(shell.root);
    renderStage(false);
  }

  const api = {
    version: VERSION,
    get stage() { return state.stage; },
    setLang(lang) {
      if (destroyed || !LANGS[lang]) return;
      i18n.setLang(lang);
      state.lang = lang;
      saveLang(lang);
      renderAll();
    },
    goTo(stage) {
      if (!destroyed && stage >= 1 && stage <= TOTAL_STAGES && state.visited.has(stage)) ctx.go(stage);
    },
    destroy() {
      if (destroyed) return;
      destroyed = true;
      if (current && current.destroy) current.destroy();
      wipe(state);
      root.remove();
    },
  };

  renderAll();
  window.addEventListener('pagehide', () => wipe(state), { once: true });
  return api;
}

if (typeof window !== 'undefined') {
  window.MiranPasswordLab = Object.freeze({ mount, version: VERSION });
}

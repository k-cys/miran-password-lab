// Lab shell: header, fictional-data ribbon, stepper, main area, bottom navigation,
// and a live region for screen-reader announcements.

import { h, icon, primaryButton, secondaryButton } from './dom.js';
import { TOTAL_STAGES } from '../state.js';

const DEFAULT_LOGO = new URL('../../assets/logo/miran-mark-tile.png', import.meta.url).href;

export function buildShell({ i18n, state, options, onLang, onStep }) {
  const { t } = i18n;

  const header = options.showHeader === false ? null : h('header', { class: 'pl-header' },
    h('div', { class: 'pl-brand' },
      h('img', { class: 'pl-logo', src: options.logoUrl || DEFAULT_LOGO, alt: '', width: 44, height: 50 }),
      h('div', { class: 'pl-brand-text' },
        h('span', { class: 'pl-brand-ar', lang: 'ar' }, 'مِران'),
        h('span', { class: 'pl-brand-en', lang: 'en' }, 'MIRAN'))),
    h('div', { class: 'pl-title' },
      h('h1', null, t('app.title')),
      h('p', { class: 'pl-tagline' }, t('app.tagline'))),
    h('button', {
      type: 'button', class: 'btn btn-ghost pl-lang', 'aria-label': t('app.switchLangLabel'),
      lang: i18n.lang === 'ar' ? 'en' : 'ar', onClick: onLang,
    }, icon('globe'), h('span', null, t('app.switchLang'))));

  // Language button when the header is hidden (embedded mode).
  const compactLang = options.showHeader === false ? h('button', {
    type: 'button', class: 'btn btn-ghost pl-lang pl-lang-compact', 'aria-label': t('app.switchLangLabel'),
    lang: i18n.lang === 'ar' ? 'en' : 'ar', onClick: onLang,
  }, icon('globe'), h('span', null, t('app.switchLang'))) : null;

  const ribbon = h('div', { class: 'pl-ribbon', role: 'note' }, icon('lock'), h('span', null, t('app.fictional')), compactLang);

  const steps = [];
  const list = h('ol', { class: 'pl-steps' });
  for (let n = 1; n <= TOTAL_STAGES; n += 1) {
    const btn = h('button', { type: 'button', class: 'pl-step-btn', onClick: () => onStep(n) },
      h('span', { class: 'pl-step-num' }, String(n)),
      h('span', { class: 'pl-step-label' }, t(`stages.${n}`)));
    const li = h('li', { class: 'pl-step' }, btn);
    steps.push({ li, btn });
    list.append(li);
  }
  const mobileLabel = h('span', { class: 'pl-progress-label' });
  const mobileName = h('span', { class: 'pl-progress-name' });
  const bar = h('span', { class: 'pl-progress-fill' });
  const stepper = h('nav', { class: 'pl-stepper', 'aria-label': t('app.title') },
    list,
    h('div', { class: 'pl-progress', 'aria-hidden': 'true' },
      h('div', { class: 'pl-progress-text' }, mobileLabel, mobileName),
      h('span', { class: 'pl-progress-track' }, bar)));

  const main = h('main', { class: 'pl-main', id: 'pwlab-main', tabindex: '-1' });
  const backBtn = secondaryButton(t('app.back'), {});
  const nextHolder = h('div', { class: 'pl-nav-next' });
  const nav = h('footer', { class: 'pl-nav' }, h('div', { class: 'pl-nav-back' }, backBtn), nextHolder);
  const live = h('div', { class: 'sr-only', 'aria-live': 'polite', role: 'status' });

  const root = h('div', { class: 'pl-shell' },
    h('a', { class: 'skip-link', href: '#pwlab-main' }, t('app.skipToContent')),
    header, ribbon, stepper, main, nav, live);

  let backHandler = null;
  backBtn.addEventListener('click', () => { if (backHandler) backHandler(); });

  return {
    root,
    main,
    updateStepper() {
      steps.forEach(({ li, btn }, idx) => {
        const n = idx + 1;
        li.classList.toggle('is-current', n === state.stage);
        li.classList.toggle('is-done', n < state.stage || (state.visited.has(n) && n !== state.stage));
        btn.disabled = !state.visited.has(n) || n === state.stage;
        if (n === state.stage) btn.setAttribute('aria-current', 'step');
        else btn.removeAttribute('aria-current');
      });
      mobileLabel.textContent = t('app.stageOf', { n: state.stage, total: TOTAL_STAGES });
      mobileName.textContent = t(`stages.${state.stage}`);
      bar.style.width = `${(state.stage / TOTAL_STAGES) * 100}%`;
    },
    setNav({ back = true, onBack = null, next = null }) {
      backBtn.hidden = !back;
      backHandler = onBack;
      nextHolder.replaceChildren();
      if (next) {
        const btn = primaryButton(next.label || t('app.next'), { disabled: next.enabled === false });
        btn.addEventListener('click', () => { if (!btn.disabled) next.onClick(); });
        nextHolder.append(btn);
        return btn;
      }
      return null;
    },
    announce(message) {
      live.textContent = '';
      window.setTimeout(() => { live.textContent = message; }, 30);
    },
  };
}

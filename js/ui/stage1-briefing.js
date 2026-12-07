// Stage 1: briefing and consent.

import { h, icon } from './dom.js';
import { stageHeader } from './components.js';

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const consent = h('input', { type: 'checkbox', id: 'pl-consent', checked: state.consent || undefined });

  const el = h('section', { class: 'stage stage-1' },
    stageHeader(t('stage1.heading'), t('stage1.lead'), 'shield'),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('h3', null, t('stage1.learnHeading')),
        h('ol', { class: 'steps-list' }, i18n.raw('stage1.learn').map((x) => h('li', null, x))),
        h('p', { class: 'muted duration' }, icon('info'), h('span', null, t('stage1.duration')))),
      h('div', { class: 'card card-light' },
        h('h3', null, t('stage1.rulesHeading')),
        h('ul', { class: 'rules-list' }, i18n.raw('stage1.rules').map((x) => h('li', null, icon('check'), h('span', null, x)))))),
    h('label', { class: 'consent', for: 'pl-consent' }, consent, h('span', null, t('stage1.consent'))));

  const nextBtn = ctx.setNav({
    back: false,
    next: {
      label: t('stage1.start'),
      enabled: state.consent,
      onClick: () => ctx.go(2),
    },
  });
  consent.addEventListener('change', () => {
    state.consent = consent.checked;
    if (nextBtn) nextBtn.disabled = !consent.checked;
  });
  return { el };
}

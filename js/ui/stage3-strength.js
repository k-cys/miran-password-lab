// Stage 3: password strength analysis (live).

import { h } from './dom.js';
import { stageHeader, strengthMeter, findingsList, stat } from './components.js';
import { passwordField } from './passwordField.js';
import { analyze } from '../core/strength.js';
import { commitAttempt } from '../state.js';

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const meter = strengthMeter(i18n);
  const stats = h('div', { class: 'stats' });
  const findingsBox = h('div', { class: 'findings-box' });
  let timer = null;
  let nextBtn = null;

  const draw = () => {
    const pw = state.password;
    const a = analyze(pw);
    if (!pw) meter.update(0, true); else meter.update(a.score);
    const classes = Object.entries(a.classes.present).filter(([, v]) => v).map(([k]) => t(`stage3.classes.${k}`));
    stats.replaceChildren(
      stat(t('stage3.guessesLabel'), pw ? i18n.big(a.guesses) : '–', 'stat-wide'),
      stat(t('stage3.lengthLabel'), i18n.num(a.length)),
      stat(t('stage3.charactersLabel'), classes.length ? classes.join('، ') : '–'),
      stat(t('stage3.entropyLabel'), t('stage3.entropyValue', { bits: i18n.num(a.naiveEntropyBits) })),
    );
    findingsBox.replaceChildren(pw ? findingsList(i18n, a.findings, pw) : h('p', { class: 'muted' }, t('stage2.empty')));
    if (nextBtn) nextBtn.disabled = !pw;
    return a;
  };

  const field = passwordField(i18n, {
    id: 'pl-pw-edit',
    label: t('stage3.editLabel'),
    value: state.password,
    onInput: (v) => {
      state.password = v;
      window.clearTimeout(timer);
      timer = window.setTimeout(draw, 120);
    },
  });

  const el = h('section', { class: 'stage stage-3' },
    stageHeader(t('stage3.heading'), t('stage3.lead'), 'eye'),
    h('div', { class: 'card' }, field.el, meter.el, stats,
      h('p', { class: 'note' }, t('stage3.entropyNote'))),
    h('div', { class: 'card' }, h('h3', null, t('stage3.findingsHeading')), findingsBox));

  nextBtn = ctx.setNav({
    back: true,
    onBack: () => ctx.go(2),
    next: {
      label: t('stage3.tryAttack'),
      enabled: Boolean(state.password),
      onClick: async () => {
        nextBtn.disabled = true;
        await commitAttempt(state);
        ctx.go(4);
      },
    },
  });
  const a = draw();
  if (state.password) ctx.announce(`${t('stage3.scoreLabel')}: ${t(`strength.${a.score}`)}`);
  return { el, destroy: () => window.clearTimeout(timer) };
}

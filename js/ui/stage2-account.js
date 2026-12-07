// Stage 2: create the fictional test account.

import { h } from './dom.js';
import { stageHeader, strengthMeter } from './components.js';
import { passwordField } from './passwordField.js';
import { generatePersona, exampleWeakPassword } from '../core/persona.js';
import { analyze } from '../core/strength.js';

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const lang = i18n.lang;

  const personaList = h('dl', { class: 'persona' });
  const drawPersona = () => {
    const p = state.persona;
    personaList.replaceChildren(
      h('dt', null, t('stage2.name')), h('dd', null, p.name[lang]),
      h('dt', null, t('stage2.username')), h('dd', { dir: 'ltr' }, p.username),
      h('dt', null, t('stage2.email')), h('dd', { dir: 'ltr' }, p.email),
      h('dt', null, t('stage2.department')), h('dd', null, p.department[lang]),
      h('dt', null, t('stage2.employeeId')), h('dd', { dir: 'ltr' }, p.employeeId),
    );
  };
  drawPersona();

  const meter = strengthMeter(i18n);
  let nextBtn = null;
  const update = (value) => {
    state.password = value;
    if (value) meter.update(analyze(value).score);
    else meter.update(0, true);
    if (nextBtn) nextBtn.disabled = !value;
  };

  const field = passwordField(i18n, {
    id: 'pl-pw-create',
    label: t('stage2.passwordLabel'),
    hint: t('stage2.passwordHint'),
    value: state.password,
    onInput: update,
  });

  const suggest = h('button', { type: 'button', class: 'btn btn-secondary' }, t('stage2.suggest'));
  suggest.addEventListener('click', () => {
    field.set(exampleWeakPassword(state.password));
    field.input.focus();
  });
  const regen = h('button', { type: 'button', class: 'btn btn-ghost' }, t('stage2.regenerate'));
  regen.addEventListener('click', () => { state.persona = generatePersona(); drawPersona(); });

  const el = h('section', { class: 'stage stage-2' },
    stageHeader(t('stage2.heading'), t('stage2.lead'), 'key'),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card account-card' },
        h('div', { class: 'card-head' },
          h('h3', null, t('stage2.accountHeading')),
          h('span', { class: 'chip chip-fictional' }, t('app.fictional'))),
        personaList,
        regen),
      h('div', { class: 'card' },
        field.el,
        meter.el,
        h('div', { class: 'row' }, suggest))));

  nextBtn = ctx.setNav({
    back: true,
    onBack: () => ctx.go(1),
    next: { label: t('stage2.create'), enabled: Boolean(state.password), onClick: () => ctx.go(3) },
  });
  update(state.password);
  return { el };
}

// Reusable UI pieces: strength meter, finding list, tip cards, stat tiles.

import { h, icon, highlighted } from './dom.js';

const LEVEL_CLASS = ['lvl-0', 'lvl-1', 'lvl-2', 'lvl-3', 'lvl-4'];

/** Five-segment strength meter with a text label (never colour alone). */
export function strengthMeter(i18n) {
  const segments = [0, 1, 2, 3, 4].map(() => h('span', { class: 'meter-seg' }));
  const label = h('span', { class: 'meter-label' });
  const el = h('div', { class: 'meter', role: 'meter', 'aria-valuemin': 0, 'aria-valuemax': 4 },
    h('div', { class: 'meter-bar' }, segments), label);
  return {
    el,
    update(score, empty = false) {
      el.className = `meter ${empty ? 'is-empty' : LEVEL_CLASS[score]}`;
      segments.forEach((seg, i) => seg.classList.toggle('on', !empty && i <= score));
      label.textContent = empty ? '' : i18n.t(`strength.${score}`);
      el.setAttribute('aria-valuenow', empty ? 0 : score);
      el.setAttribute('aria-valuetext', empty ? '' : i18n.t(`strength.${score}`));
    },
  };
}

/** Text for one finding. */
export function findingText(i18n, f) {
  const vars = { token: f.token, ...(f.meta || {}) };
  if (f.meta && f.meta.rank) vars.rank = i18n.num(f.meta.rank);
  let key = `findings.${f.type}`;
  if (f.type === 'wrong_layout') {
    key = f.meta.layout === 'arabic-typed-english' ? 'findings.wrong_layout_arabic' : 'findings.wrong_layout_english';
  }
  let text = i18n.t(key, vars);
  if (f.meta && f.meta.reversed) text += ` ${i18n.t('findings.reversed')}`;
  if (f.meta && f.meta.l33t) text += ` ${i18n.t('findings.l33t')}`;
  return text;
}

const SEVERITY_ICON = { critical: 'alert', warning: 'alert', info: 'info' };

/** List of findings with the matching part of the password highlighted. */
export function findingsList(i18n, findings, password, { showPassword = true } = {}) {
  if (!findings.length) {
    return h('p', { class: 'findings-empty' }, icon('check'), h('span', null, i18n.t('stage3.noFindings')));
  }
  return h('ul', { class: 'findings' }, findings.map((f) => h('li', { class: `finding sev-${f.severity}` },
    h('span', { class: 'finding-icon' }, icon(SEVERITY_ICON[f.severity])),
    h('div', { class: 'finding-body' },
      h('span', { class: 'finding-sev' }, i18n.t(`stage3.severity.${f.severity}`)),
      showPassword && f.span ? h('span', { class: 'finding-pw' }, highlighted(password, f.span)) : null,
      h('p', null, findingText(i18n, f))))));
}

/** A recommendation card. */
export function tipCard(i18n, tip, index) {
  const example = i18n.t(`tips.${tip.id}.example`);
  return h('li', { class: 'tip' },
    h('span', { class: 'tip-num' }, String(index + 1)),
    h('div', null,
      h('h4', null, i18n.t(`tips.${tip.id}.title`)),
      h('p', null, i18n.t(`tips.${tip.id}.body`)),
      example ? h('p', { class: 'tip-example' }, example) : null));
}

export function habitCard(i18n, id) {
  const icons = { password_manager: 'key', unique_per_site: 'shield', enable_mfa: 'lock' };
  return h('li', { class: 'habit' },
    h('span', { class: 'habit-icon' }, icon(icons[id])),
    h('div', null, h('h4', null, i18n.t(`habits.${id}.title`)), h('p', null, i18n.t(`habits.${id}.body`))));
}

/** Small labelled value tile. */
export function stat(label, value, extraClass = '') {
  return h('div', { class: `stat ${extraClass}`.trim() },
    h('span', { class: 'stat-label' }, label),
    h('span', { class: 'stat-value' }, value));
}

/** Section heading with the stage icon tile used in the MIRAN cards. */
export function stageHeader(title, lead, iconName) {
  return h('header', { class: 'stage-head' },
    h('span', { class: 'stage-icon' }, icon(iconName)),
    h('div', null, h('h2', { tabindex: '-1' }, title), lead ? h('p', { class: 'lead' }, lead) : null));
}

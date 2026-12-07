// Stage 6: crack-time estimates per attacker scenario, assumptions, and recommendations.

import { h, icon, secondaryButton } from './dom.js';
import { stageHeader, tipCard, habitCard } from './components.js';
import { currentAttempt, effectiveGuesses } from '../state.js';
import { crackTimes } from '../core/crackTime.js';
import { SCENARIOS, ASSUMPTIONS_AS_OF } from '../core/assumptions.js';
import { recommendationsFor, HABITS } from '../core/recommendations.js';

export function topTips(attempt, count = 3) {
  const leetUsed = attempt.analysis.sequence.some((m) => m.l33t);
  return recommendationsFor(attempt.analysis.findings, { leetUsed, score: attempt.analysis.score }).slice(0, count);
}

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const attempt = currentAttempt(state);
  if (!attempt) { ctx.go(3); return { el: h('div') }; }
  const { guesses, source } = effectiveGuesses(attempt);
  const times = crackTimes(guesses);

  const rows = times.map((r) => {
    const name = t(`stage6.scenarios.${r.id}.name`);
    const desc = t(`stage6.scenarios.${r.id}.desc`);
    if (r.kind === 'lockout') {
      return h('tr', { class: r.cracked ? 'row-bad' : 'row-good' },
        h('th', { scope: 'row' }, h('span', { class: 'sc-name' }, name), h('span', { class: 'sc-desc' }, desc)),
        h('td', null, t('stage6.rateLockout', { n: r.attemptLimit })),
        h('td', { colspan: 2 }, h('span', { class: `pill ${r.cracked ? 'pill-bad' : 'pill-good'}` },
          icon(r.cracked ? 'alert' : 'shield'), h('span', null, t(r.cracked ? 'stage6.lockoutCracked' : 'stage6.lockoutSafe')))));
    }
    const fast = r.averageSeconds < 86400;
    return h('tr', { class: fast ? 'row-bad' : 'row-good' },
      h('th', { scope: 'row' }, h('span', { class: 'sc-name' }, name), h('span', { class: 'sc-desc' }, desc)),
      h('td', null, t('stage6.rateValue', { n: i18n.big(r.rate) })),
      h('td', { class: 'time-cell' }, i18n.duration(r.averageSeconds)),
      h('td', { class: 'muted' }, i18n.duration(r.worstSeconds)));
  });

  const table = h('div', { class: 'table-wrap' }, h('table', { class: 'table table-times' },
    h('thead', null, h('tr', null,
      h('th', { scope: 'col' }, t('stage6.colScenario')),
      h('th', { scope: 'col' }, t('stage6.colRate')),
      h('th', { scope: 'col' }, t('stage6.colTime')),
      h('th', { scope: 'col' }, t('stage6.colWorst')))),
    h('tbody', null, rows)));

  const assumptions = h('details', { class: 'assumptions' },
    h('summary', null, icon('info'), h('span', null, t('stage6.assumptionsHeading'))),
    h('p', null, t('stage6.assumptionsLead', { date: ASSUMPTIONS_AS_OF })),
    h('p', null, t('stage6.avgNote')),
    h('ul', null, SCENARIOS.map((sc) => h('li', null,
      h('strong', null, t(`stage6.scenarios.${sc.id}.name`)), ': ',
      h('span', { dir: 'ltr' }, sc.source.label), ' ',
      h('span', { class: 'src', dir: 'ltr' }, `(${sc.source.url})`)))));

  const attemptsRow = state.attempts.length > 1 ? h('ol', { class: 'attempts' },
    state.attempts.map((a, i) => h('li', { class: `attempt lvl-${a.analysis.score}` },
      h('span', null, t('stage6.attemptLabel', { n: i + 1 })),
      h('strong', null, t(`strength.${a.analysis.score}`))))) : null;

  const tips = topTips(attempt);
  const improveBtn = secondaryButton(t('stage6.improve'), {}, 'refresh');
  improveBtn.addEventListener('click', () => ctx.go(3));

  const el = h('section', { class: 'stage stage-6' },
    stageHeader(t('stage6.heading'), t('stage6.lead'), 'lock'),
    attemptsRow,
    h('div', { class: 'card' },
      h('p', { class: 'basis' }, t('stage6.basis', {
        guesses: i18n.big(guesses),
        source: t(source === 'dictionary' ? 'stage6.basisDictionary' : 'stage6.basisEngine'),
      })),
      table,
      assumptions),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('h3', null, t('stage6.tipsHeading')),
        h('ol', { class: 'tips' }, tips.map((tip, i) => tipCard(i18n, tip, i))),
        h('div', { class: 'row' }, improveBtn)),
      h('div', { class: 'card card-light' },
        h('h3', null, t('stage6.habitsHeading')),
        h('ul', { class: 'habits' }, HABITS.map((id) => habitCard(i18n, id))))));

  ctx.setNav({
    back: true,
    onBack: () => ctx.go(5),
    next: { label: t('stage6.toReport'), onClick: () => ctx.go(7) },
  });
  return { el };
}

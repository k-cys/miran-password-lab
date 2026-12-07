// Stage 4: dictionary attack simulation against the fictional account's hash.

import { h, icon, primaryButton, secondaryButton } from './dom.js';
import { stageHeader, stat } from './components.js';
import { currentAttempt } from '../state.js';
import { LIMITS } from '../core/assumptions.js';

const WORKER_URL = new URL('../workers/dictionaryAttack.worker.js', import.meta.url);
const CONSOLE_LINES = 14;

export function ruleText(i18n, result) {
  if (!result || !result.rule) return '';
  const { rule } = result;
  if (result.round === 1 || (rule.caseRule === 'none' && !rule.leet && !rule.suffix)) {
    return `"${result.candidate}" (${i18n.t('stage4.ruleExact')})`;
  }
  const parts = [i18n.t('stage4.ruleBase', { base: rule.base })];
  if (rule.caseRule === 'capitalize') parts.push(i18n.t('stage4.ruleCapitalize'));
  if (rule.caseRule === 'uppercase') parts.push(i18n.t('stage4.ruleUppercase'));
  if (rule.leet) parts.push(i18n.t('stage4.ruleLeet'));
  if (rule.suffix) parts.push(i18n.t('stage4.ruleSuffix', { suffix: rule.suffix }));
  return parts.join(' + ');
}

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const attempt = currentAttempt(state);
  if (!attempt) { ctx.go(3); return { el: h('div') }; }

  let worker = null;
  const shortHash = `${attempt.hash.slice(0, 20)}…${attempt.hash.slice(-8)}`;
  const consoleBox = h('div', { class: 'console', 'aria-hidden': 'true' });
  const consoleLines = [];
  const pushLine = (text, cls = '') => {
    consoleLines.push(h('div', { class: `console-line ${cls}`.trim(), dir: 'ltr' }, text));
    while (consoleLines.length > CONSOLE_LINES) consoleLines.shift();
    consoleBox.replaceChildren(...consoleLines);
  };

  const roundStat = stat(t('stage4.round', { n: '–' }), '–');
  const triedStat = stat(t('stage4.tried'), '0');
  const speedStat = stat(t('stage4.speed'), '–');
  const timeStat = stat(t('stage4.elapsed'), '–');
  const stats = h('div', { class: 'stats stats-4' }, roundStat, triedStat, speedStat, timeStat);
  const setStat = (tile, label, value) => {
    if (label) tile.querySelector('.stat-label').textContent = label;
    tile.querySelector('.stat-value').textContent = value;
  };
  const resultBox = h('div', { class: 'result', role: 'status' });

  const startBtn = primaryButton(attempt.dictionary ? t('stage4.again') : t('stage4.start'));
  const stopBtn = secondaryButton(t('stage4.stop'), { disabled: true }, 'stop');
  let nextBtn = null;

  const showResult = (r) => {
    resultBox.className = `result ${r.found ? 'result-bad' : 'result-good'}`;
    const seconds = r.elapsedMs / 1000;
    if (r.stoppedBy === 'stopped') {
      resultBox.replaceChildren(h('p', null, t('stage4.stopped')));
      return;
    }
    resultBox.replaceChildren(r.found
      ? h('div', null,
        h('h3', null, icon('alert'), h('span', null, t('stage4.foundTitle', { guesses: i18n.num(r.tried) }))),
        h('p', null, t('stage4.foundText', { round: r.round, time: seconds < 1 ? i18n.t('units.underSecond') : i18n.duration(seconds), rule: ruleText(i18n, r) })))
      : h('div', null,
        h('h3', null, icon('shield'), h('span', null, t('stage4.notFoundTitle'))),
        h('p', null, t('stage4.notFoundText', { guesses: i18n.num(r.tried) }))));
  };

  const finish = (r) => {
    if (worker) { worker.terminate(); worker = null; }
    startBtn.disabled = false;
    stopBtn.disabled = true;
    startBtn.querySelector('span').textContent = t('stage4.again');
    if (r.stoppedBy !== 'stopped') {
      attempt.dictionary = {
        found: r.found, tried: r.tried, elapsedMs: r.elapsedMs, round: r.round || null,
        rule: r.rule || null, candidate: r.found ? r.candidate : null, stoppedBy: r.stoppedBy,
      };
    }
    setStat(triedStat, null, i18n.num(r.tried));
    setStat(timeStat, null, t('app.secondsShort', { n: i18n.dec(r.elapsedMs / 1000) }));
    pushLine(r.found ? `[+] MATCH  ${r.candidate}` : `[-] stopped: ${r.stoppedBy}`, r.found ? 'hit' : 'end');
    showResult(r);
    ctx.announce(resultBox.textContent);
    if (nextBtn) nextBtn.disabled = !attempt.dictionary;
  };

  const start = () => {
    if (worker) return;
    consoleLines.length = 0;
    pushLine(`$ attack --mode dictionary --target ${shortHash}`, 'cmd');
    resultBox.replaceChildren();
    resultBox.className = 'result';
    startBtn.disabled = true;
    stopBtn.disabled = false;
    worker = new Worker(WORKER_URL, { type: 'module' });
    let lastRound = 0;
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') {
        if (m.round !== lastRound) {
          lastRound = m.round;
          pushLine(`# round ${m.round}`, 'round');
        }
        m.samples.slice(-2).forEach((c) => pushLine(`try ${c}`));
        setStat(roundStat, t('stage4.round', { n: m.round }), t(`stage4.roundNames.${m.round}`));
        setStat(triedStat, null, i18n.num(m.tried));
        setStat(speedStat, null, t('stage4.speedValue', { n: i18n.num(m.rate) }));
        setStat(timeStat, null, t('app.secondsShort', { n: i18n.dec(m.elapsedMs / 1000) }));
      } else if (m.type === 'done') {
        finish(m);
      }
    };
    worker.onerror = () => finish({ found: false, tried: 0, elapsedMs: 0, stoppedBy: 'stopped' });
    worker.postMessage({
      type: 'start', targetHash: attempt.hash,
      maxCandidates: LIMITS.dictionaryMaxCandidates, maxSeconds: LIMITS.dictionaryMaxSeconds,
    });
  };

  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', () => { if (worker) worker.postMessage({ type: 'stop' }); });

  const el = h('section', { class: 'stage stage-4' },
    stageHeader(t('stage4.heading'), t('stage4.lead'), 'lock'),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('p', { class: 'field-label' }, t('stage4.hashLabel')),
        h('code', { class: 'hash', dir: 'ltr' }, shortHash),
        h('h3', null, t('stage4.howHeading')),
        h('ol', { class: 'steps-list' }, i18n.raw('stage4.how').map((x) => h('li', null, x))),
        h('p', { class: 'muted' }, t('stage4.limits', { max: i18n.num(LIMITS.dictionaryMaxCandidates), seconds: LIMITS.dictionaryMaxSeconds })),
        h('div', { class: 'row' }, startBtn, stopBtn)),
      h('div', { class: 'card card-console' },
        h('div', { class: 'console-head' }, h('span', { class: 'dots' }, h('i'), h('i'), h('i')), h('span', null, t('stage4.console'))),
        consoleBox, stats)),
    resultBox,
    h('p', { class: 'note' }, t('stage4.note')));

  nextBtn = ctx.setNav({
    back: true,
    onBack: () => ctx.go(3),
    next: { label: t('app.next'), enabled: Boolean(attempt.dictionary), onClick: () => ctx.go(5) },
  });

  if (attempt.dictionary) {
    showResult(attempt.dictionary);
    setStat(triedStat, null, i18n.num(attempt.dictionary.tried));
    pushLine(`$ attack --mode dictionary --target ${shortHash}`, 'cmd');
    pushLine(attempt.dictionary.found ? `[+] MATCH  ${attempt.dictionary.candidate}` : `[-] stopped: ${attempt.dictionary.stoppedBy}`, attempt.dictionary.found ? 'hit' : 'end');
  } else {
    pushLine('$ _', 'cmd');
  }

  return {
    el,
    destroy() { if (worker) { worker.terminate(); worker = null; } },
  };
}

// Stage 5: safe brute-force demonstration on a short demo password of the fictional account,
// then extrapolation to longer passwords and to the learner's own password.

import { h, icon, primaryButton, secondaryButton } from './dom.js';
import { stageHeader, stat } from './components.js';
import { logLineChart } from './charts.js';
import { currentAttempt } from '../state.js';
import { LIMITS, FAST_HASH_RIG_RATE } from '../core/assumptions.js';
import { keyspace, bruteForceSeconds } from '../core/crackTime.js';
import { sha256Hex } from '../core/hashing.js';

const WORKER_URL = new URL('../workers/bruteForce.worker.js', import.meta.url);
const CHARSETS = {
  digits: '0123456789',
  lower: 'abcdefghijklmnopqrstuvwxyz',
  lower_digits: 'abcdefghijklmnopqrstuvwxyz0123456789',
  alnum: 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789',
};
const TABLE_LENGTHS = [4, 6, 8, 10, 12, 16];
const CHART_LENGTHS = [4, 6, 8, 10, 12, 14, 16];
const YEAR = 365.25 * 86400;

function randomDemo(charset, length) {
  const buf = new Uint32Array(length);
  crypto.getRandomValues(buf);
  return Array.from(buf, (n) => charset[n % charset.length]).join('');
}

export function render(ctx) {
  const { t, i18n, state } = ctx;
  const attempt = currentAttempt(state);
  if (!attempt) { ctx.go(3); return { el: h('div') }; }
  const demo = state.demo;
  if (!demo.password) demo.password = randomDemo(CHARSETS[demo.charsetId], demo.length);
  let worker = null;

  // --- demo controls -------------------------------------------------------
  const charsetSelect = h('select', { id: 'pl-charset', class: 'select' },
    Object.keys(CHARSETS).map((id) => h('option', { value: id, selected: id === demo.charsetId || undefined }, t(`stage5.charsets.${id}`))));
  const lengthSelect = h('select', { id: 'pl-length', class: 'select', dir: 'ltr' },
    [1, 2, 3, 4].map((n) => h('option', { value: n, selected: n === demo.length || undefined }, String(n))));
  const demoValue = h('code', { class: 'demo-pw', dir: 'ltr' });
  const keyspaceText = h('p', { class: 'muted' });
  const drawDemo = () => {
    demoValue.textContent = demo.password;
    keyspaceText.textContent = t('stage5.keyspace', { n: i18n.num(keyspace(CHARSETS[demo.charsetId].length, demo.length)) });
  };
  const newDemo = () => {
    demo.charsetId = charsetSelect.value;
    demo.length = Math.min(Number(lengthSelect.value), LIMITS.bruteForceMaxLength);
    demo.password = randomDemo(CHARSETS[demo.charsetId], demo.length);
    drawDemo();
  };
  charsetSelect.addEventListener('change', newDemo);
  lengthSelect.addEventListener('change', newDemo);
  const randomBtn = secondaryButton(t('stage5.random'), {}, 'refresh');
  randomBtn.addEventListener('click', newDemo);

  // --- run -----------------------------------------------------------------
  const tryingStat = stat(t('stage5.trying'), '–');
  const triedStat = stat(t('stage4.tried'), '0');
  const speedStat = stat(t('stage4.speed'), '–');
  const set = (tile, v) => { tile.querySelector('.stat-value').textContent = v; };
  const resultBox = h('div', { class: 'result', role: 'status' });
  const startBtn = primaryButton(t('stage5.start'));
  const stopBtn = secondaryButton(t('stage5.stop'), { disabled: true }, 'stop');
  const extrapolation = h('div');

  const showResult = (r) => {
    const time = r.elapsedMs < 1000 ? i18n.t('units.underSecond') : i18n.duration(r.elapsedMs / 1000);
    resultBox.className = `result ${r.found ? 'result-bad' : 'result-neutral'}`;
    resultBox.replaceChildren(
      h('h3', null, icon(r.found ? 'alert' : 'info'), h('span', null, r.found
        ? t('stage5.foundTitle', { candidate: r.candidate, guesses: i18n.num(r.tried), time })
        : t('stage5.notFoundTitle', { guesses: i18n.num(r.tried) }))),
      h('p', null, t('stage5.deviceRate', { n: i18n.num(r.rate) })));
  };

  const setRunning = (running) => {
    startBtn.disabled = running;
    stopBtn.disabled = !running;
    charsetSelect.disabled = running;
    lengthSelect.disabled = running;
    randomBtn.disabled = running;
  };

  const start = async () => {
    if (worker) return;
    setRunning(true);
    resultBox.replaceChildren();
    demo.hash = await sha256Hex(demo.password);
    worker = new Worker(WORKER_URL, { type: 'module' });
    worker.onmessage = (e) => {
      const m = e.data;
      if (m.type === 'progress') {
        set(tryingStat, m.sample);
        set(triedStat, i18n.num(m.tried));
        set(speedStat, t('stage4.speedValue', { n: i18n.num(m.rate) }));
      } else if (m.type === 'done') {
        worker.terminate();
        worker = null;
        setRunning(false);
        set(triedStat, i18n.num(m.tried));
        set(speedStat, t('stage4.speedValue', { n: i18n.num(m.rate) }));
        if (m.found) set(tryingStat, m.candidate);
        if (m.stoppedBy !== 'stopped' || m.tried > 100000) {
          demo.result = { found: m.found, tried: m.tried, elapsedMs: m.elapsedMs, rate: m.rate };
          // Only trust the rate from a run long enough to measure.
          if (m.tried >= 50000 || m.elapsedMs >= 250) demo.deviceRate = m.rate;
        }
        showResult(m);
        drawExtrapolation();
        ctx.announce(resultBox.textContent);
      }
    };
    worker.onerror = () => { if (worker) worker.terminate(); worker = null; setRunning(false); };
    worker.postMessage({
      type: 'start', targetHash: demo.hash, charsetId: demo.charsetId,
      maxLength: demo.length, maxSeconds: LIMITS.bruteForceMaxSeconds,
    });
  };
  startBtn.addEventListener('click', start);
  stopBtn.addEventListener('click', () => { if (worker) worker.postMessage({ type: 'stop' }); });

  // --- extrapolation -------------------------------------------------------
  function drawExtrapolation() {
    const rate = demo.deviceRate;
    const rows = TABLE_LENGTHS.map((len) => h('tr', null,
      h('td', { dir: 'ltr' }, String(len)),
      h('td', null, rate ? i18n.duration(bruteForceSeconds(94, len, rate)) : '–'),
      h('td', null, i18n.duration(bruteForceSeconds(94, len, FAST_HASH_RIG_RATE)))));
    const table = h('div', { class: 'table-wrap' }, h('table', { class: 'table' },
      h('thead', null, h('tr', null,
        h('th', { scope: 'col' }, t('stage5.colLength')),
        h('th', { scope: 'col' }, t('stage5.colDevice')),
        h('th', { scope: 'col' }, t('stage5.colRig')))),
      h('tbody', null, rows)));

    const series = [
      { id: 'lower', pool: 26, cls: 'series-a' },
      { id: 'mixed', pool: 52, cls: 'series-b' },
      { id: 'full', pool: 94, cls: 'series-c' },
    ].map((sr) => ({
      ...sr,
      label: t(`stage5.series.${sr.id}`),
      points: CHART_LENGTHS.map((len) => ({ x: len, y: bruteForceSeconds(sr.pool, len, FAST_HASH_RIG_RATE) })),
    }));
    const tickValues = [1e-3, 1, 3600, 86400 * 30, YEAR, YEAR * 1e3, YEAR * 1e6];
    const chart = logLineChart({
      title: t('stage5.chartTitle'),
      xLabel: t('stage5.chartX'),
      series,
      xValues: CHART_LENGTHS,
      yMin: 1e-3,
      yMax: YEAR * 1e8,
      yTicks: tickValues.map((v) => ({ value: v, label: i18n.duration(v) })),
    });

    const pool = attempt.analysis.classes.poolSize;
    const len = attempt.analysis.length;
    extrapolation.replaceChildren(
      h('div', { class: 'card' },
        h('h3', null, t('stage5.extrapolateHeading')),
        h('p', { class: 'muted' }, t('stage5.extrapolateLead', { rig: i18n.big(FAST_HASH_RIG_RATE) })),
        rate ? null : h('p', { class: 'note' }, t('stage5.runFirst')),
        h('div', { class: 'grid-2 grid-chart' }, table, chart)),
      h('div', { class: 'card card-light' },
        h('h3', null, t('stage5.yourHeading')),
        h('p', null, t('stage5.yourText', {
          length: i18n.num(len), pool: i18n.num(pool), keyspace: i18n.big(keyspace(pool, len)),
          time: i18n.duration(bruteForceSeconds(pool, len, FAST_HASH_RIG_RATE)),
        })),
        h('p', { class: 'muted' }, t('stage5.yourNote'))));
  }

  const el = h('section', { class: 'stage stage-5' },
    stageHeader(t('stage5.heading'), t('stage5.lead'), 'key'),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('h3', null, t('stage5.demoHeading')),
        h('div', { class: 'form-row' },
          h('div', { class: 'field' }, h('label', { for: 'pl-charset', class: 'field-label' }, t('stage5.charset')), charsetSelect),
          h('div', { class: 'field field-narrow' }, h('label', { for: 'pl-length', class: 'field-label' }, t('stage5.length')), lengthSelect)),
        h('div', { class: 'demo-row' }, h('span', { class: 'field-label' }, t('stage5.demoLabel')), demoValue, randomBtn),
        keyspaceText,
        h('p', { class: 'muted' }, t('stage5.limits', { max: LIMITS.bruteForceMaxLength, seconds: LIMITS.bruteForceMaxSeconds })),
        h('div', { class: 'row' }, startBtn, stopBtn)),
      h('div', { class: 'card card-console' },
        h('div', { class: 'console-head' }, h('span', { class: 'dots' }, h('i'), h('i'), h('i')), h('span', null, t('stage4.console'))),
        h('div', { class: 'stats stats-3' }, tryingStat, triedStat, speedStat),
        resultBox)),
    extrapolation);

  drawDemo();
  drawExtrapolation();
  if (demo.result) showResult({ ...demo.result, candidate: demo.password });

  ctx.setNav({
    back: true,
    onBack: () => ctx.go(4),
    next: { label: t('app.next'), onClick: () => ctx.go(6) },
  });

  return { el, destroy() { if (worker) { worker.terminate(); worker = null; } } };
}

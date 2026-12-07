// Inline SVG charts (no library). Log-scale line chart for brute-force times.

import { h, s } from './dom.js';

/**
 * series: [{ id, label, cls, points: [{ x, y }] }]  (y in seconds, > 0)
 * yTicks: [{ value, label }]
 */
export function logLineChart({ title, xLabel, series, xValues, yTicks, yMin, yMax }) {
  const W = 640;
  const H = 320;
  const m = { top: 24, right: 24, bottom: 48, left: 150 };
  const iw = W - m.left - m.right;
  const ih = H - m.top - m.bottom;
  const x0 = xValues[0];
  const x1 = xValues[xValues.length - 1];
  const lyMin = Math.log10(yMin);
  const lyMax = Math.log10(yMax);
  const X = (x) => m.left + ((x - x0) / (x1 - x0)) * iw;
  const Y = (y) => {
    const ly = Math.min(Math.max(Math.log10(Math.max(y, yMin)), lyMin), lyMax);
    return m.top + ih - ((ly - lyMin) / (lyMax - lyMin)) * ih;
  };

  const grid = s('g', { class: 'chart-grid' },
    yTicks.map((tk) => s('g', null,
      s('line', { x1: m.left, x2: m.left + iw, y1: Y(tk.value), y2: Y(tk.value) }),
      s('text', { x: m.left - 10, y: Y(tk.value) + 4, 'text-anchor': 'end', class: 'chart-tick' }, tk.label))),
    xValues.map((x) => s('text', { x: X(x), y: m.top + ih + 20, 'text-anchor': 'middle', class: 'chart-tick' }, String(x))));

  const lines = series.map((sr) => s('g', { class: `chart-series ${sr.cls}` },
    s('polyline', { points: sr.points.map((p) => `${X(p.x)},${Y(p.y)}`).join(' '), fill: 'none' }),
    sr.points.map((p) => s('circle', { cx: X(p.x), cy: Y(p.y), r: 3.5 }))));

  const svg = s('svg', { viewBox: `0 0 ${W} ${H}`, class: 'chart-svg', role: 'img', 'aria-label': title },
    grid,
    s('line', { class: 'chart-axis', x1: m.left, x2: m.left + iw, y1: m.top + ih, y2: m.top + ih }),
    s('text', { x: m.left + iw / 2, y: H - 6, 'text-anchor': 'middle', class: 'chart-axis-label' }, xLabel),
    lines);

  const legend = h('ul', { class: 'chart-legend' },
    series.map((sr) => h('li', { class: sr.cls }, h('span', { class: 'swatch' }), h('span', null, sr.label))));

  return h('figure', { class: 'chart' },
    h('figcaption', null, title),
    h('div', { class: 'chart-frame', dir: 'ltr' }, svg),
    legend);
}

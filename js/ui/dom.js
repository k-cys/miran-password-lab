// Small DOM helpers. Text is always set with textContent, never innerHTML, so nothing a
// learner types can ever be interpreted as markup.

const SVG_NS = 'http://www.w3.org/2000/svg';

function applyProps(el, props) {
  if (!props) return;
  for (const [key, value] of Object.entries(props)) {
    if (value === undefined || value === null || value === false) continue;
    if (key === 'class') el.setAttribute('class', Array.isArray(value) ? value.filter(Boolean).join(' ') : value);
    else if (key === 'text') el.textContent = value;
    else if (key === 'dataset') Object.assign(el.dataset, value);
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value);
    else if (value === true) el.setAttribute(key, '');
    else el.setAttribute(key, String(value));
  }
}

function append(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child === null || child === undefined || child === false) continue;
    el.append(child instanceof Node ? child : document.createTextNode(String(child)));
  }
}

/** h('div', { class: 'card' }, 'text', childNode, [more]) */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  applyProps(el, props);
  append(el, children);
  return el;
}

/** Same as h() for SVG elements. */
export function s(tag, props, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  applyProps(el, props);
  append(el, children);
  return el;
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild);
}

/** Render text with one highlighted span (inclusive character indexes). */
export function highlighted(text, span, className = 'pw-hl') {
  const arr = Array.from(text);
  if (!span) return h('span', { class: 'pw-text', dir: 'ltr' }, text);
  const [i, j] = span;
  return h('span', { class: 'pw-text', dir: 'ltr' },
    arr.slice(0, i).join(''),
    h('mark', { class: className }, arr.slice(i, j + 1).join('')),
    arr.slice(j + 1).join(''));
}

/** Simple inline icon set (outline style, matching the MIRAN mockups). */
const ICONS = {
  arrow: 'M9 6l6 6-6 6',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  alert: 'M12 8v5M12 16.5v.5M10.3 3.9L2.6 17.5A2 2 0 004.3 20.5h15.4a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  info: 'M12 11v6M12 7.5v.5M12 21a9 9 0 110-18 9 9 0 010 18z',
  shield: 'M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6l7-3z',
  key: 'M14.5 9.5a3.5 3.5 0 11-7 0 3.5 3.5 0 017 0zM13.5 12l6.5 6.5M17 16l2-2M15 14l1.5-1.5',
  lock: 'M7 11V8a5 5 0 0110 0v3M6 11h12v9H6z',
  eye: 'M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  refresh: 'M20 11a8 8 0 10-2.3 5.7M20 5v6h-6',
  play: 'M8 5l11 7-11 7z',
  stop: 'M7 7h10v10H7z',
  print: 'M7 9V4h10v5M7 17H5a2 2 0 01-2-2v-4a2 2 0 012-2h14a2 2 0 012 2v4a2 2 0 01-2 2h-2M7 14h10v6H7z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  badge: 'M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 14l-1.5 7 5-3 5 3-1.5-7',
};

export function icon(name, extraClass = '') {
  return s('svg', { class: `icon ${extraClass}`.trim(), viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' },
    s('path', { d: ICONS[name] || ICONS.info }));
}

/** Pill button with the circled arrow used across MIRAN. */
export function primaryButton(label, props = {}) {
  return h('button', { type: 'button', class: 'btn btn-primary', ...props },
    h('span', null, label), h('span', { class: 'btn-arrow' }, icon('arrow')));
}

export function secondaryButton(label, props = {}, iconName = null) {
  return h('button', { type: 'button', class: 'btn btn-secondary', ...props },
    iconName ? icon(iconName) : null, h('span', null, label));
}

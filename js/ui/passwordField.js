// Password input used in stages 2 and 3. It is not inside a <form> and asks browsers and
// password managers not to offer saving, so the fictional password is not stored anywhere.

import { h, icon } from './dom.js';

export function passwordField(i18n, { id, label, hint, value = '', onInput }) {
  const input = h('input', {
    id,
    type: 'password',
    class: 'pw-input',
    dir: 'ltr',
    value,
    autocomplete: 'off',
    autocapitalize: 'off',
    autocorrect: 'off',
    spellcheck: 'false',
    name: 'miran-lab-fictional-secret',
    'data-lpignore': 'true',
    'data-1p-ignore': 'true',
    'data-bwignore': 'true',
    'data-form-type': 'other',
    maxlength: 64,
    'aria-describedby': hint ? `${id}-hint` : undefined,
  });
  input.value = value;
  const toggleText = h('span', null, i18n.t('stage2.show'));
  const toggle = h('button', { type: 'button', class: 'btn btn-ghost pw-toggle', 'aria-pressed': 'false', 'aria-controls': id },
    icon('eye'), toggleText);
  toggle.addEventListener('click', () => {
    const show = input.type === 'password';
    input.type = show ? 'text' : 'password';
    toggle.setAttribute('aria-pressed', String(show));
    toggleText.textContent = i18n.t(show ? 'stage2.hide' : 'stage2.show');
  });
  input.addEventListener('input', () => onInput && onInput(input.value));
  const el = h('div', { class: 'field' },
    h('label', { for: id, class: 'field-label' }, label),
    h('div', { class: 'pw-wrap' }, input, toggle),
    hint ? h('p', { class: 'field-hint', id: `${id}-hint` }, hint) : null);
  return {
    el,
    input,
    set(v) { input.value = v; if (onInput) onInput(v); },
  };
}

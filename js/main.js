// Standalone bootstrap: mounts the lab into index.html.
// Optional URL parameter: ?lang=en or ?lang=ar (no other parameters are read).

import { mount } from './lab.js';

const params = new URLSearchParams(window.location.search);
const lang = params.get('lang');
const target = document.getElementById('miran-pwlab-root');

const lab = mount(target, {
  lang: lang === 'en' || lang === 'ar' ? lang : undefined,
  showHeader: true,
  onStageChange(stage) {
    document.documentElement.dataset.stage = String(stage);
  },
  // When this page runs inside a same-origin iframe (see INTEGRATION.md, option B), hand the
  // privacy-safe summary to the parent page. postMessage is not a network request.
  onComplete(summary) {
    if (window.parent !== window) {
      window.parent.postMessage({ type: 'miran:pwlab-complete', summary }, window.location.origin);
    }
  },
});

// Keep the page's own lang/dir in sync with the lab (helps screen readers and fonts).
const syncDocument = () => {
  const root = target.querySelector('.miran-pwlab');
  if (!root) return;
  document.documentElement.lang = root.getAttribute('lang');
  document.documentElement.dir = root.getAttribute('dir');
};
new MutationObserver(syncDocument).observe(target, { attributes: true, subtree: true, attributeFilter: ['lang', 'dir'] });
syncDocument();

window.addEventListener('pagehide', () => lab.destroy());

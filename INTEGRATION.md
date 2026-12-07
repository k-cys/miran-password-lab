# Integrating the Password Security Lab into MIRAN

The lab is a self-contained module. A developer can add it to the MIRAN website without rebuilding anything. Pick **Option A** (embed in a page) or **Option B** (iframe, full isolation).

## 1. Copy the folder

Copy `miran-password-lab/` into the site's static files, for example:

```
/public/labs/miran-password-lab/
```

Everything the lab needs (code, styles, fonts, word lists, icons) is inside this folder and loaded with relative paths, so the folder can live at any URL.

## Option A: embed in a MIRAN page

### 2. Add the stylesheets

```html
<link rel="stylesheet" href="/labs/miran-password-lab/css/tokens.css">
<link rel="stylesheet" href="/labs/miran-password-lab/css/base.css">
<link rel="stylesheet" href="/labs/miran-password-lab/css/layout.css">
<link rel="stylesheet" href="/labs/miran-password-lab/css/components.css">
<link rel="stylesheet" href="/labs/miran-password-lab/css/print.css" media="print">
```

All rules are scoped to `.miran-pwlab`, so they do not affect the rest of the page. The `body.miran-page` rules in `base.css` only apply if you add that class.

### 3. Add a container and mount the lab

```html
<div id="password-lab"></div>

<script type="module">
  import { mount } from '/labs/miran-password-lab/js/lab.js';

  const lab = mount(document.getElementById('password-lab'), {
    lang: document.documentElement.lang === 'en' ? 'en' : 'ar',
    showHeader: false,                 // MIRAN already shows its own header
    logoUrl: '/assets/miran-logo.svg', // optional
    onStageChange(stage) {
      // 1..7: update MIRAN's "متابعة التدريب" progress bar if you want
    },
    async onComplete(summary) {
      // Scores and categories only. Never contains a password or hash.
      await fetch('/api/training/lab-results', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(summary),
      });
    },
  });

  // Later, if MIRAN switches language:  lab.setLang('en');
  // When leaving the page (single-page apps): lab.destroy();
</script>
```

Non-module code can use the global instead, after the module has loaded: `window.MiranPasswordLab.mount(el, options)`.

### API

| Call | Description |
| --- | --- |
| `mount(element, options)` | Renders the lab inside `element` (its contents are replaced). Returns the lab object. |
| `lab.setLang('ar' \| 'en')` | Switches language and direction; keeps the current stage and data. |
| `lab.goTo(stage)` | Goes to a stage the learner has already visited. |
| `lab.stage` | Current stage (1–7). |
| `lab.destroy()` | Stops workers, wipes every password and hash from memory, removes the lab. |
| `lab.version` | `"1.0.0"` |

| Option | Default | Description |
| --- | --- | --- |
| `lang` | saved choice, else `'ar'` | Initial language. |
| `showHeader` | `true` | Show the lab's own MIRAN header. Use `false` inside MIRAN pages. |
| `logoUrl` | bundled logo | Logo image for the header. |
| `onStageChange(stage)` | none | Called on every stage change. |
| `onComplete(summary)` | none | Called once, when the learner submits the quiz in stage 7. |

The lab also dispatches a bubbling DOM event on the container:

```js
document.addEventListener('miran:pwlab-complete', (e) => console.log(e.detail)); // same summary
```

### The completion summary

```json
{
  "labId": "miran-password-security",
  "version": "1.0.0",
  "lang": "ar",
  "completedAt": "2026-12-07T12:40:12.594Z",
  "durationSeconds": 540,
  "attempts": 2,
  "score": {
    "total": 86, "strength": 40, "improvement": 20, "quiz": 24, "completion": 10,
    "quizCorrect": 4, "quizTotal": 5, "badgeEarned": true
  },
  "before": {
    "strengthScore": 2, "lengthBand": "8_11",
    "findingTypes": ["local_word", "year", "short", "capital_start"],
    "crackedByDictionary": true
  },
  "after": {
    "strengthScore": 4, "lengthBand": "15_plus",
    "findingTypes": [], "crackedByDictionary": false
  }
}
```

`lengthBand` is one of `under_8`, `8_11`, `12_14`, `15_plus`. Suggested database table:

```sql
CREATE TABLE lab_results (
  id              BIGSERIAL PRIMARY KEY,
  user_id         BIGINT NOT NULL REFERENCES users(id),
  lab_id          TEXT NOT NULL,          -- 'miran-password-security'
  lab_version     TEXT NOT NULL,
  score_total     SMALLINT NOT NULL,
  badge_earned    BOOLEAN NOT NULL,
  summary         JSONB NOT NULL,         -- the object above, as received
  completed_at    TIMESTAMPTZ NOT NULL
);
```

Server-side, reject any request body containing keys such as `password`, `hash` or `candidate` as a second safeguard.

### Content Security Policy for the host page

The lab needs only same-origin resources:

```
script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; worker-src 'self';
```

To keep the lab's "no network" guarantee inside MIRAN, serve the lab page (or the lab folder) with `connect-src 'self'` limited to the endpoint that stores `onComplete` results, or use Option B.

## Option B: iframe (full isolation)

```html
<iframe
  src="/labs/miran-password-lab/index.html?lang=ar"
  title="مختبر أمن كلمات المرور"
  style="width:100%; min-height:100vh; border:0"
  sandbox="allow-scripts allow-same-origin allow-modals">
</iframe>
```

`index.html` keeps its own `connect-src 'none'` policy, so the lab inside the iframe cannot make any network request. When it runs in a same-origin iframe, `js/main.js` already posts the summary to the parent page with `postMessage` (not a network request), so nothing needs editing. Listen for it in the parent page:

```js
window.addEventListener('message', (e) => {
  if (e.origin === window.location.origin && e.data?.type === 'miran:pwlab-complete') saveResult(e.data.summary);
});
```

## Adding the lab to the training catalogue

- Track card icon: `assets/icons/track-passwords.svg` (same style as the Phishing and Governance cards).
- Suggested card text: **كلمات المرور** · «تعلّم كيف تُكسر كلمات المرور وكيف تختار كلمة قوية» · «ابدأ التدريب».
- Badge name: **حارس كلمات المرور** (Password Guardian), earned at 70/100 or more.

## Updating the lab later

- Text: `i18n/*.js`. Guess rates: `js/core/assumptions.js`. Lists: `data/*.js`.
- Bump `LAB_VERSION` in `js/core/report.js` so stored results show which version produced them.
- Run `tests/test.html` and `tests/CHECKLIST.md` before releasing.

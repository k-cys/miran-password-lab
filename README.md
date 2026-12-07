# MIRAN Password Security Lab · مختبر أمن كلمات المرور

**Version 1.0.0** · Standalone HTML, CSS and vanilla JavaScript · Arabic-first with full English · No build step, no dependencies, no back end.

[العربية](#العربية) · [English](#english)

---

## English

### What it is

An interactive lab for the MIRAN cybersecurity awareness platform. Learners create a **fictional** employee account, choose a password, and see how attackers would treat it. Everything runs inside the learner's browser: no password or hash is ever sent anywhere or stored.

The seven stages:

1. **Briefing**: why passwords get cracked, lab rules, consent.
2. **Fictional test account**: generated persona (`@miran-lab.test` email) and a password.
3. **Strength analysis**: live meter, guess estimate, and findings with the weak part of the password highlighted.
4. **Dictionary attack simulation**: 10,000 common passwords, local word lists, then mangling rules, against an unsalted SHA-256 hash of the fictional password.
5. **Safe brute-force demonstration**: a real brute force on a short (max 4 characters) demo password, then extrapolation to longer passwords.
6. **Crack-time estimates and recommendations**: five attacker scenarios with sourced guess rates, top 3 personal tips, and a loop back to stage 3 to improve and re-test.
7. **Educational report**: before/after (masked), what made it weak, what the attacks showed, SHA-256 vs Argon2id/bcrypt, quiz, score and badge, print/PDF.

### Quick start

Browsers do not run JavaScript modules or Web Workers from a page opened by double-clicking (`file://`). Serve the folder with any static web server:

```bash
cd miran-password-lab
python -m http.server 8080        # or: python3 -m http.server 8080
# then open http://localhost:8080
```

Alternatives: `npx http-server -p 8080`, the VS Code "Live Server" extension, or any web server (Nginx, Apache, IIS). If the page is opened the wrong way, it shows a bilingual notice explaining this.

Optional URL parameter: `?lang=en` or `?lang=ar`.

**Browser support:** current Chrome, Edge, Firefox (114+), Safari (15+) on desktop and mobile. Needs JavaScript modules, module Web Workers and Web Crypto.

### Folder structure

```
miran-password-lab/
├── index.html              Standalone page (CSP blocks all network connections)
├── README.md               This file
├── INTEGRATION.md          How to embed the lab in MIRAN
├── LICENSE-THIRD-PARTY.md  Licences for the word list and fonts
├── css/
│   ├── tokens.css          Brand colours, fonts, spacing (--miran-* variables)
│   ├── base.css            Typography and resets, scoped to .miran-pwlab
│   ├── layout.css          Shell, stepper, grids, responsive breakpoints
│   ├── components.css      Buttons, cards, meter, console, tables, quiz, report
│   └── print.css           Report print / PDF layout
├── js/
│   ├── main.js             Standalone bootstrap
│   ├── lab.js              Public API: mount(element, options)
│   ├── state.js            In-memory session state and stage machine
│   ├── i18n.js             Language, direction, numbers, durations
│   ├── core/               Pure logic, no DOM (unit-tested)
│   │   ├── strength.js         Guess estimate, score 0–4, findings
│   │   ├── matchers.js         Dictionary, l33t, layout, keyboard, sequence, repeat, date, phone
│   │   ├── keyboards.js        QWERTY and Arabic layout maps
│   │   ├── crackTime.js        Crack-time maths and duration units
│   │   ├── assumptions.js      Attacker guess rates, sources, safety limits
│   │   ├── recommendations.js  Finding → tip rules
│   │   ├── persona.js          Fictional account generator
│   │   ├── hashing.js          SHA-256 (Web Crypto + fast sync for short strings)
│   │   ├── report.js           Score, masking, privacy-safe summary
│   │   └── quiz.js             Quiz answers and grading
│   ├── workers/
│   │   ├── dictionaryAttack.worker.js
│   │   └── bruteForce.worker.js
│   └── ui/                 One file per stage + shell, components, charts, DOM helpers
├── i18n/ar.js, i18n/en.js  All text
├── data/                   Word lists (common passwords, local Arabic-context words, English words)
├── assets/                 Logo, icons, self-hosted fonts
└── tests/                  Automated tests and manual checklist
```

### Privacy and safety design

| Rule | How it is enforced |
| --- | --- |
| Passwords never leave the browser | `index.html` sets a Content Security Policy with `connect-src 'none'`, so the browser blocks every `fetch`, XHR, WebSocket and beacon. The source contains no network calls (checked by `tests/privacy.test.js`). |
| Passwords and hashes are never stored | Kept in memory only, wiped on "Start over", on `destroy()` and when the page closes. No cookies, session storage or IndexedDB. The only stored value is the language choice (`miran-pwlab-lang`). |
| Host receives no secrets | `onComplete(summary)` contains scores and finding categories from an allow-list. A test fails if the password, any fragment of it, or the hash appears. |
| Attacks are limited to the fictional account | Workers accept only a 64-character SHA-256 hex hash created by the lab. No file upload, URL or hash input exists. Dictionary attack: max 250,000 guesses or 30 s. Brute force: max 4 characters from fixed sets, max 30 s. |
| No markup injection | All text is set with `textContent`; no `innerHTML` or `eval` (checked by tests). |
| No third-party code | No CDN, analytics or libraries. Fonts and data are bundled. |

The lab deliberately hashes the fictional password with **unsalted SHA-256** to model a badly stored leaked database. Stage 7 explains why real systems must use **Argon2id** (or bcrypt for legacy systems) with a unique salt.

### Crack-time assumptions

Edit `js/core/assumptions.js`. Each value carries its source and date, and the lab shows them in stage 6.

| Scenario | Default rate | Source |
| --- | --- | --- |
| Online, with lockout | First 100 guesses only | NIST SP 800-63B rev. 4 |
| Online, no protection | 10 / s | Classroom assumption (zxcvbn) |
| Leaked DB, SHA-256 (no salt) | 2.2 × 10¹¹ / s | 8× RTX 5090, Specops research 2026 |
| Leaked DB, bcrypt cost 10 | 4.6 × 10⁴ / s | RTX 4090 hashcat 6.2.6 benchmark (cost 5), scaled to cost 10 × 8 GPUs |
| Leaked DB, Argon2id | 500 / s | 8× RTX 5090, Specops research 2026 |

Times use the average case (half the guesses); the worst case is shown too. "Guesses" is the strength estimate, or the number of guesses the dictionary simulation actually needed if it cracked the password.

### Customising

- **Text:** `i18n/ar.js` and `i18n/en.js` (same keys in both; a test checks this).
- **Colours, fonts, spacing:** `css/tokens.css` (`--miran-*` variables).
- **Logo:** replace `assets/logo/miran-mark-tile.png`, or pass `logoUrl` to `mount()`. See `assets/logo/README.md`.
- **Word lists:** `data/*.js`.
- **Guess rates and safety limits:** `js/core/assumptions.js`.
- **Quiz:** answers in `js/core/quiz.js`, text in `i18n/*.js` under `quiz`.

### Running the tests

- **Browser (all tests, including workers and privacy):** serve the folder and open `http://localhost:8080/tests/test.html`.
- **Node.js 18+ (engine only):** `node tests/run-node.mjs`.
- **Manual:** `tests/CHECKLIST.md` (layout, RTL, accessibility, browsers).

### Integrating into MIRAN

See **[INTEGRATION.md](INTEGRATION.md)**. In short: copy the folder, add a container element, call `mount()`, and (optionally) save the `onComplete` summary to MIRAN's own database.

---

## العربية

### ما هو المختبر؟

مختبر تفاعلي ضمن منصة مِران للتوعية بالأمن السيبراني. ينشئ المتدرب حسابًا **افتراضيًا** لموظف، ويختار له كلمة مرور، ثم يرى كيف سيتعامل معها المهاجمون. كل شيء يعمل داخل متصفح المتدرب: لا تُرسل كلمة المرور أو تجزئتها إلى أي مكان، ولا تُحفظ.

المراحل السبع:

1. **التعريف بالمختبر**: لماذا تُكسر كلمات المرور، قواعد المختبر، والموافقة.
2. **الحساب التجريبي الافتراضي**: موظف وهمي (بريد على النطاق `miran-lab.test`) وكلمة مرور.
3. **تحليل القوة**: مقياس مباشر، وعدد التخمينات المقدّر، والملاحظات مع تمييز الجزء الضعيف.
4. **محاكاة هجوم القاموس**: أشهر 10,000 كلمة مرور، وقوائم كلمات محلية، ثم قواعد التحوير، على تجزئة SHA-256 دون ملح.
5. **عرض آمن للقوة الغاشمة**: تجربة حقيقية على رمز تجريبي قصير (4 أحرف كحد أقصى)، ثم استقراء للأطوال الأكبر.
6. **الزمن المقدّر للكسر والتوصيات**: خمسة سيناريوهات بمعدلات موثقة المصدر، وأهم 3 توصيات شخصية، وإمكانية العودة للتحسين وإعادة الاختبار.
7. **التقرير التعليمي**: قبل/بعد (مقنّعة)، أسباب الضعف، نتائج الهجمات، الفرق بين SHA-256 وArgon2id/bcrypt، اختبار قصير، النتيجة والشارة، وطباعة/PDF.

### التشغيل السريع

لا تشغّل المتصفحات وحدات JavaScript أو Web Workers من صفحة مفتوحة مباشرة من الملف (`file://`)، لذا شغّل المجلد عبر خادم ويب محلي:

```bash
cd miran-password-lab
python -m http.server 8080
# ثم افتح http://localhost:8080
```

بدائل: `npx http-server -p 8080` أو إضافة Live Server في VS Code أو أي خادم ويب. وإذا فُتحت الصفحة بالطريقة الخاطئة، تظهر رسالة توضيحية باللغتين.

لاختيار اللغة عبر الرابط: `?lang=ar` أو `?lang=en`.

### الخصوصية والأمان

- **لا شيء يغادر المتصفح:** سياسة أمان المحتوى في `index.html` تتضمن `connect-src 'none'`، فيمنع المتصفح أي اتصال شبكي.
- **لا تخزين:** كلمات المرور والتجزئات في الذاكرة فقط، وتُمسح عند «ابدأ من جديد» أو `destroy()` أو إغلاق الصفحة. القيمة الوحيدة المخزنة هي اللغة المختارة.
- **الجهة المستضيفة لا تتلقى أي أسرار:** ملخص `onComplete` يحتوي على الدرجات وفئات الملاحظات فقط.
- **الهجمات مقتصرة على الحساب الافتراضي:** لا يوجد أي حقل لرفع ملفات أو إدخال روابط أو تجزئات، مع حدود صارمة للوقت وعدد المحاولات.
- **لا شيفرة من أطراف ثالثة:** الخطوط والبيانات مضمّنة في الحزمة.

### التخصيص

- النصوص: `i18n/ar.js` و`i18n/en.js`.
- الألوان والخطوط: `css/tokens.css`.
- الشعار: استبدل `assets/logo/miran-mark-tile.png` أو مرّر `logoUrl` إلى `mount()`.
- معدلات التخمين وحدود الأمان: `js/core/assumptions.js`.

### الاختبارات

- في المتصفح: افتح `http://localhost:8080/tests/test.html`.
- عبر Node.js (المحرك فقط): `node tests/run-node.mjs`.
- يدويًا: `tests/CHECKLIST.md`.

### الدمج في منصة مِران

راجع **[INTEGRATION.md](INTEGRATION.md)**: انسخ المجلد، وأضف عنصرًا حاويًا، واستدعِ `mount()`، واحفظ ملخص `onComplete` في قاعدة بيانات مِران إن رغبت.

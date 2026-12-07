// Stage 7: educational report, quiz and score. The password is masked; the hash is never shown.

import { h, icon, primaryButton, secondaryButton } from './dom.js';
import { stageHeader, tipCard, habitCard, strengthMeter } from './components.js';
import { effectiveGuesses } from '../state.js';
import { crackTimes } from '../core/crackTime.js';
import { HABITS } from '../core/recommendations.js';
import { QUIZ } from '../core/quiz.js';
import { maskPassword, computeScore, BADGE_THRESHOLD, LAB_VERSION } from '../core/report.js';
import { ruleText } from './stage4-dictionary.js';
import { topTips } from './stage6-results.js';

function attemptCard(ctx, attempt, titleKey) {
  const { t, i18n } = ctx;
  const meter = strengthMeter(i18n);
  meter.update(attempt.analysis.score);
  const { guesses } = effectiveGuesses(attempt);
  const times = crackTimes(guesses);
  const sha = times.find((x) => x.id === 'sha256');
  const argon = times.find((x) => x.id === 'argon2id');
  let dictText = t('stage7.notRun');
  if (attempt.dictionary) dictText = attempt.dictionary.found ? t('stage7.cracked') : t('stage7.notCracked');
  return h('div', { class: 'card report-card' },
    h('h3', null, t(titleKey)),
    h('code', { class: 'masked', dir: 'ltr' }, maskPassword(attempt.password)),
    meter.el,
    h('dl', { class: 'kv' },
      h('dt', null, t('stage3.lengthLabel')), h('dd', null, i18n.num(attempt.analysis.length)),
      h('dt', null, t('stage3.guessesLabel')), h('dd', null, i18n.big(guesses)),
      h('dt', null, t('stage4.heading')), h('dd', null, dictText),
      h('dt', null, t('stage7.sha256Time')), h('dd', null, i18n.duration(sha.averageSeconds)),
      h('dt', null, t('stage7.argonTime')), h('dd', null, i18n.duration(argon.averageSeconds))));
}

export function render(ctx) {
  const { t, i18n, state } = ctx;
  if (!state.attempts.length) { ctx.go(3); return { el: h('div') }; }
  const first = state.attempts[0];
  const last = state.attempts[state.attempts.length - 1];

  // What made it weak: finding categories across attempts (no password fragments).
  const types = [...new Set(state.attempts.flatMap((a) => a.analysis.findings.map((f) => f.type)))];
  const weakList = types.length
    ? h('ul', { class: 'tag-list' }, types.map((ty) => h('li', { class: 'tag' }, t(`findingLabels.${ty}`))))
    : h('p', { class: 'muted' }, t('stage3.noFindings'));

  const dictLines = state.attempts.map((a, i) => {
    let result = t('stage7.notRun');
    if (a.dictionary) {
      result = a.dictionary.found
        ? `${t('stage4.foundTitle', { guesses: i18n.num(a.dictionary.tried) })} (${ruleText(i18n, a.dictionary).replace(/"[^"]*"|«[^»]*»/g, '…')})`
        : t('stage4.notFoundTitle');
    }
    return h('li', null, `${t('stage6.attemptLabel', { n: i + 1 })}: ${t('stage7.attackDict', { result })}`);
  });
  const bruteLine = state.demo.deviceRate
    ? t('stage7.attackBrute', { rate: i18n.num(state.demo.deviceRate) })
    : t('stage7.attackBruteNotRun');

  // Quiz.
  const quizForm = h('div', { class: 'quiz' });
  const questionEls = QUIZ.map((q, qi) => {
    const name = `pl-q-${q.id}`;
    const options = i18n.raw(`quiz.${q.id}.options`).map((opt, oi) => {
      const input = h('input', {
        type: 'radio', name, value: oi, id: `${name}-${oi}`,
        checked: state.quizAnswers[qi] === oi || undefined, disabled: state.quizSubmitted || undefined,
      });
      input.addEventListener('change', () => { state.quizAnswers[qi] = oi; updateSubmit(); });
      return h('label', { class: 'quiz-opt', for: `${name}-${oi}` }, input, h('span', null, opt));
    });
    const feedback = h('p', { class: 'quiz-feedback', 'aria-live': 'polite' });
    const fieldset = h('fieldset', { class: 'quiz-q' },
      h('legend', null, `${qi + 1}. ${t(`quiz.${q.id}.question`)}`), options, feedback);
    return { fieldset, feedback, q };
  });
  questionEls.forEach((x) => quizForm.append(x.fieldset));
  const submit = primaryButton(t('stage7.quizSubmit'));
  const quizResult = h('p', { class: 'quiz-result', role: 'status' });
  const updateSubmit = () => { submit.disabled = state.quizSubmitted || state.quizAnswers.some((a) => a === null); };

  const scoreBox = h('div', { class: 'card score-card' });
  const drawScore = () => {
    if (!state.quizSubmitted) {
      scoreBox.replaceChildren(h('h3', null, t('stage7.scoreHeading')), h('p', { class: 'muted' }, t('stage7.quizFirst')));
      return null;
    }
    const score = computeScore({
      firstScore: first.analysis.score,
      finalScore: last.analysis.score,
      attempts: state.attempts.length,
      quizAnswers: state.quizAnswers,
      completedAllStages: [1, 2, 3, 4, 5, 6, 7].every((n) => state.visited.has(n)),
    });
    const part = (key, value, max) => h('li', null, h('span', null, t(`stage7.scoreParts.${key}`)),
      h('strong', { dir: 'ltr' }, t('stage7.outOf', { n: value, max })));
    scoreBox.replaceChildren(
      h('h3', null, t('stage7.scoreHeading')),
      h('div', { class: 'score-total', dir: 'ltr' }, h('span', { class: 'score-num' }, String(score.total)), h('span', null, '/ 100')),
      h('ul', { class: 'score-parts' },
        part('strength', score.strength, 40), part('improvement', score.improvement, 20),
        part('quiz', score.quiz, 30), part('completion', score.completion, 10)),
      score.badgeEarned
        ? h('p', { class: 'badge-earned' }, icon('badge'), h('span', null, t('stage7.badge')))
        : h('p', { class: 'muted' }, t('stage7.noBadge', { n: BADGE_THRESHOLD })));
    return score;
  };

  const showQuizFeedback = () => {
    let correct = 0;
    questionEls.forEach(({ feedback, q, fieldset }, qi) => {
      const ok = state.quizAnswers[qi] === q.correct;
      if (ok) correct += 1;
      fieldset.classList.toggle('is-correct', ok);
      fieldset.classList.toggle('is-wrong', !ok);
      fieldset.querySelectorAll('input').forEach((inp) => { inp.disabled = true; });
      feedback.textContent = `${t(ok ? 'stage7.correct' : 'stage7.incorrect')}: ${t(`quiz.${q.id}.explain`)}`;
    });
    quizResult.textContent = t('stage7.quizResult', { correct, total: QUIZ.length });
  };

  submit.addEventListener('click', () => {
    if (state.quizAnswers.some((a) => a === null)) return;
    state.quizSubmitted = true;
    updateSubmit();
    showQuizFeedback();
    const score = drawScore();
    if (score && !state.completedNotified) {
      state.completedNotified = true;
      ctx.complete(score);
    }
    ctx.announce(quizResult.textContent);
  });

  const printBtn = secondaryButton(t('stage7.print'), {}, 'print');
  printBtn.addEventListener('click', () => window.print());
  const restartBtn = secondaryButton(t('stage7.restart'), {}, 'refresh');
  restartBtn.addEventListener('click', () => ctx.restart());

  const el = h('section', { class: 'stage stage-7 report' },
    stageHeader(t('stage7.heading'), t('stage7.lead'), 'badge'),
    h('p', { class: 'muted' }, t('stage7.attempts', { n: state.attempts.length })),
    h('div', { class: 'grid-2' },
      attemptCard(ctx, first, 'stage7.before'),
      state.attempts.length > 1 ? attemptCard(ctx, last, 'stage7.after') : null),
    h('div', { class: 'card' }, h('h3', null, t('stage7.findingsHeading')), weakList),
    h('div', { class: 'card' },
      h('h3', null, t('stage7.attacksHeading')),
      h('ul', { class: 'plain-list' }, dictLines, h('li', null, bruteLine))),
    h('div', { class: 'card card-light storage' },
      h('h3', null, t('stage7.storageHeading')),
      i18n.raw('stage7.storage').map((p) => h('p', null, p)),
      h('p', { class: 'callout' }, icon('info'), h('span', null, t('stage7.storageExample')))),
    h('div', { class: 'grid-2' },
      h('div', { class: 'card' },
        h('h3', null, t('stage7.tipsHeading')),
        h('ol', { class: 'tips' }, topTips(first).map((tip, i) => tipCard(i18n, tip, i)))),
      h('div', { class: 'card card-light' },
        h('h3', null, t('stage6.habitsHeading')),
        h('ul', { class: 'habits' }, HABITS.map((id) => habitCard(i18n, id))))),
    h('div', { class: 'card quiz-card no-print-controls' },
      h('h3', null, t('stage7.quizHeading')), quizForm, h('div', { class: 'row' }, submit), quizResult),
    scoreBox,
    h('div', { class: 'row report-actions' }, printBtn, restartBtn),
    h('p', { class: 'note legal' }, t('stage7.legal')),
    h('p', { class: 'muted generated' }, t('stage7.generated', { date: new Date().toLocaleDateString(i18n.lang === 'ar' ? 'ar-SA-u-nu-latn' : 'en-GB'), version: LAB_VERSION })));

  updateSubmit();
  if (state.quizSubmitted) showQuizFeedback();
  drawScore();

  ctx.setNav({ back: true, onBack: () => ctx.go(6), next: null });
  return { el };
}

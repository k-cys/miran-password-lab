// Quiz questions for stage 7. Text lives in i18n under "quiz.<id>".
// Each question has 4 options; `correct` is the index of the right one.

export const QUIZ = Object.freeze([
  { id: 'q1', correct: 2 },
  { id: 'q2', correct: 0 },
  { id: 'q3', correct: 1 },
  { id: 'q4', correct: 3 },
  { id: 'q5', correct: 0 },
]);

export const POINTS_PER_QUESTION = 6;

/** answers: array of chosen option indexes (or null). Returns { correct, total, points }. */
export function gradeQuiz(answers) {
  let correct = 0;
  QUIZ.forEach((q, i) => { if (answers[i] === q.correct) correct += 1; });
  return { correct, total: QUIZ.length, points: correct * POINTS_PER_QUESTION };
}

import extraQuestions from './questions-maxford-english4-extra.js';
// The printed lowercase and capital letter practice spreads in Simply Phonics Step B.
const lessonPages = [6, 10, 14, 18, 24, 28, 32, 36, 42, 46, 50, 54, 60, 64, 68, 72, 78, 82, 86, 90, 94, 100, 104, 108, 112, 116];
const box = (x, y, w, h) => ({ x, y, w, h });
const questions = {};
for (const [index, page] of lessonPages.entries()) {
  const lower = String.fromCharCode(97 + index);
  for (const capital of [false, true]) {
    const letter = capital ? lower.toUpperCase() : lower;
    const top = capital ? 37.2 : 26.5;
    const spacing = capital ? 10.5 : 10.4;
    const lines = Array.from({ length: capital ? 5 : 6 }, (_, row) =>
      [10.4, 26.7, 43, 59.3, 75.6].map(x => box(x, top + row * spacing, 13, spacing - .5))).flat();
    questions[page + (capital ? 2 : 1)] = [{
      type: 'question', kind: 'write', title: `Trace and write ${letter}.`,
      say: 'Start at the red dot on each dotted letter. Write the letter on the remaining lines.',
      button: capital ? { x: 69, y: 8 } : { x: 63, y: 8 },
      crop: box(7, top - .6, 86, capital ? 53 : 63),
      lines,
      workbookGuide: { kind: 'words', examples: capital ? 15 : 5 }
    }];
  }
}
// The match and choose exercises, written by tools/make_maxford_english4.py from the printed pages.
for (const [page, list] of Object.entries(extraQuestions)) (questions[page] ??= []).push(...list);

window.BOOK_QUESTIONS = window.BOOK_QUESTIONS || {};
window.BOOK_QUESTIONS['maxford-global-qaida-4-english'] = questions;

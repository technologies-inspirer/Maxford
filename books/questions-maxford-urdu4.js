import extraQuestions from './questions-maxford-urdu4-extra.js';
// The first printed writing page after each letter introduction.
const writingPages = [
  5, 7, 11, 14, 17, 20, 23, 30, 33, 36, 39, 46, 48, 50, 52, 54, 56, 58, 64,
  67, 70, 73, 76, 78, 84, 87, 90, 93, 96, 99, 105, 108, 111, 114, 116, 119, 121
];
const followupPages = [12, 15, 18, 21, 24, 31, 34, 37, 40, 65, 68, 71, 74, 85, 88, 91, 94, 97, 100, 106, 109, 112, 117, 122];
const exercises = [...writingPages, ...followupPages, 3, 127, 128, 129, 130];

const questions = Object.fromEntries(
  exercises.map(page => [page, [{
    type: 'question',
    kind: 'write',
    urduTrace: true,
    title: 'پڑھیں، پنسل پھیریں اور لکھیں۔',
    say: 'دائیں طرف سے شروع کریں۔ نقطوں پر پنسل پھیریں، پھر خالی جگہ پر حرف لکھیں۔',
    button: { x: 49, y: writingPages.includes(page) ? 25 : 8.8 },
    crop: writingPages.includes(page)
      ? { x: 6.5, y: 27.2, w: 87, h: 59 }
      : { x: 6.5, y: 12, w: 87, h: 80 }
  }]])
);

// The match and colour exercises, written by tools/make_maxford_urdu4.py from the printed pages.
for (const [page, list] of Object.entries(extraQuestions)) (questions[page] ??= []).push(...list);

window.BOOK_QUESTIONS = window.BOOK_QUESTIONS || {};
window.BOOK_QUESTIONS['maxford-global-qaida-4-urdu'] = questions;

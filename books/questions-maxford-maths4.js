import extraQuestions from './questions-maxford-maths4-extra.js';
// The writing grids on the printed Number practice pages.
const practicePages = [6, 8, 10, 12, 14, 20, 22, 24, 26, 30, 46, 48, 50, 52, 54, 60, 62, 64, 66, 68];
const grid = { x: 9, y: 12.2, w: 84.5, h: 34.4 };
const writeNumber = (number, crop, lines, button) => ({
  type: 'question',
  kind: 'write',
  title: `Trace and write the number ${number}.`,
  say: `Trace the dotted ${number}, then write it in the blank boxes.`,
  button,
  crop,
  lines,
  hint: { x: lines[0].x + 2, y: lines[0].y + 2 },
  stepBGuide: { kind: 'digits', number, examples: 4 }
});

const gridCells = Array.from({ length: 4 }, (_, row) =>
  Array.from({ length: 6 }, (_, column) => ({
    x: 9.7 + column * 13.9,
    y: 12.4 + row * 8.5,
    w: 13.3,
    h: 8.2
  })).slice(row === 0 ? 2 : 0)
).flat();

const questions = Object.fromEntries(practicePages.map((page, index) => [
  page,
  [writeNumber(index + 1, grid, gridCells, { x: 49, y: 9.2 })]
]));

questions[27] = [
  writeNumber(0, { x: 11, y: 44.5, w: 76, h: 29 }, [
    ...[11.3, 31.1, 50.9].map(x => ({ x, y: 45, w: 19.5, h: 12.5 })),
    ...[36.9, 49.2, 61.5, 73.8].map(x => ({ x, y: 59.4, w: 12.2, h: 6.7 })),
    ...[12.3, 24.6, 36.9, 49.2, 61.5, 73.8].map(x => ({ x, y: 66.3, w: 12.2, h: 6.7 }))
  ], { x: 71, y: 44 }),
  {
    type: 'question',
    kind: 'choose',
    title: 'Tick the basket with 0 bananas.',
    say: 'Find the basket with no bananas and tap it.',
    button: { x: 58, y: 76 },
    crop: { x: 10, y: 77, w: 79, h: 14.5 },
    options: [
      { x: 11, y: 78, w: 24, h: 13, correct: false, label: 'Basket with two bananas' },
      { x: 37, y: 78, w: 24, h: 13, correct: true, label: 'Empty basket' },
      { x: 63, y: 78, w: 24, h: 13, correct: false, label: 'Basket with one banana' }
    ]
  }
];

const box = (x, y, w, h) => ({ x, y, w, h });
const cells = (xs, top, rowStep, count, width, height) => Array.from({ length: count }, (_, row) =>
  xs.map(x => box(x, top + row * rowStep, width, height))).flat();
const traceExercise = (title, crop, lines, kind, number, button) => ({
  type: 'question', kind: 'write', title,
  say: 'Start at the red dot and follow the printed guide. Write in any blank boxes.',
  crop, lines, button, stepBGuide: { kind, number }
});

// The number introduction pages have outlined digits with a printed start marker.
const introductions = [5, 7, 9, 11, 13, 19, 21, 23, 25, 29, 45, 47, 49, 51, 53, 59, 61, 63, 65, 67];
introductions.forEach((page, index) => {
  const number = index + 1;
  const firstTen = number <= 10;
  const lines = firstTen
    ? [...cells([11, 30.5, 50, 69.5], 77, 0, 1, 19, 11.9),
      number === 10 ? box(40, 62, 15.5, 13) : box(36, 62, 16, 13)]
    : cells([10.7, 30.5, 50.3], 77.2, 0, 1, 19.2, 12.4);
  questions[page] = [traceExercise(`Trace the number ${number}.`,
    firstTen ? box(10.5, 61, 79, 29) : box(10, 76.5, 61, 14),
    lines, 'outline', number, { x: firstTen ? 65 : 43, y: firstTen ? 57 : 73 })];
});
questions[27][0].stepBGuide = { kind: 'zero', number: 0 };

for (const page of [39, 41]) {
  questions[page] = [traceExercise('Trace the numbers in words.', box(7, 23.5, 87, 69),
    cells([7.4, 25, 42.5, 60, 77.5], 24.3, 7.85, 8, 14, 5.7),
    'words', null, { x: 57, y: 9 })];
}
for (const page of [79, 105, 106]) {
  questions[page] = [traceExercise('Trace and write the numbers in words.', box(18, 12, 77, 81),
    page === 106 ? cells([19.8, 45.2, 70.6], 12.8, 8, 10, 21.6, 5)
      : page === 105 ? cells([21, 39.5, 58.1, 76.6], 13.4, 8.2, 10, 14.4, 5.2)
      : cells([20, 45.3, 70.6], 12.8, 8, 10, 21.4, 6.5),
    'words', null, { x: 54, y: 8.5 })];
  if (page === 105) questions[page][0].stepBGuide.exampleColumns = { total: 4, traced: 2 };
  if (page === 106) questions[page][0].stepBGuide.exampleColumns = { total: 3, traced: 1 };
}
questions[93] = [traceExercise('Trace the numbers from 51 to 100.', box(7, 15.8, 89, 72),
  cells([8.7, 26.4, 44, 61.5, 79.2], 16.4, 7.06, 10, 13.4, 6.7),
  'digits', null, { x: 55, y: 9 })];

for (const page of [35, 36, 71, 72]) {
  const xs = page < 70 ? [8, 25.6] : [8, 24.5, 41.3];
  questions[page] = [traceExercise('Trace and write in counting order.', box(7.2, 20, xs.at(-1) + 14 - 7.2, 68),
    cells(xs, 20.4, 6.79, 10, 13.1, 5.9), 'digits', null, { x: 58, y: 9 })];
  questions[page][0].stepBGuide.exampleColumns = { total: xs.length, traced: 1 };
}
for (const page of [83, 84, 85, 86, 89, 90]) {
  const top = page < 89 ? 35.9 : 29.7;
  questions[page] = [traceExercise('Count the beads, then trace and write the numbers.', box(8.8, top - .6, 84.6, 90 - top),
    cells([9.2, 26.2, 43.2, 60.2, 77.2], top, 6.6, page < 89 ? 8 : 9, 15.6, 6.5),
    'digits', null, { x: 69, y: 11.3 })];
  questions[page][0].stepBGuide.examples = 5;
}

// The colour, match and choose exercises, written by tools/make_maxford_maths4.py from the printed pages.
for (const [page, list] of Object.entries(extraQuestions)) (questions[page] ??= []).push(...list);

window.BOOK_QUESTIONS = window.BOOK_QUESTIONS || {};
window.BOOK_QUESTIONS['maxford-global-qaida-4-maths'] = questions;

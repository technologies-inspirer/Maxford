import extraQuestions from './questions-maxford-maths5-extra.js';
const box = (x, y, w, h) => ({ x, y, w, h });
const writing = (title, say, button, crop, lines) => ({
  type: 'question',
  kind: 'write',
  title,
  say,
  button,
  crop,
  lines
});

// Measurements from the printed number-word worksheets, in page percentages.
const wordPages = [
  [7, 14.41, 45.35, 70.23, 22.44],
  [12, 14.23, 45.35, 70.23, 22.44],
  [21, 14.41, 44.68, 69.22, 23.46],
  [25, 14.23, 44.68, 69.22, 23.46],
  [29, 14.41, 44.68, 69.22, 23.46],
  [45, 14.41, 44.68, 69.22, 23.46],
  [49, 14.41, 44.68, 69.22, 23.46],
  [53, 14.41, 44.68, 69.22, 23.46],
  [57, 14.59, 44.68, 69.22, 23.46],
  [61, 14.41, 44.64, 69.18, 23.46]
];
const questions = Object.fromEntries(wordPages.map(([page, top, left, right, width], index) => [
  page,
  [writing(
    `Write the numbers ${index * 10}–${index * 10 + 9} in words.`,
    'Read the number word and copy it into the two blank boxes.',
    { x: 55, y: 10.8 },
    box(7, 13.6, 87, 76),
    Array.from({ length: 10 }, (_, row) =>
      [left, right].map(x => box(x, top + row * 7.7, width, 5.43))
    ).flat()
  )]
]));

questions[74] = [writing(
  'Addition with objects',
  'Count the objects in each group, then add the groups together. Write the total.',
  { x: 57, y: 8.2 },
  box(8, 14, 85, 74.8),
  [
    box(42.8, 16.2, 5, 4.5), box(70.7, 16.2, 5, 4.5), box(82.7, 14.8, 9.3, 7.2), box(39.8, 24.6, 8, 2.5),
    box(35, 31.7, 5, 4.5), box(72.2, 31.7, 5, 4.5), box(82.7, 30.4, 9.3, 7.2), box(42.5, 40.1, 8, 2.5),
    box(42.4, 47.3, 5, 4.5), box(71.7, 47.3, 5, 4.5), box(82.7, 46, 9.3, 7.2), box(47.6, 55.6, 8, 2.5),
    box(42.4, 62.3, 5, 4.5), box(82.7, 60.5, 9.3, 7.2), box(43, 70.6, 8, 2.5),
    box(43.5, 79.2, 5, 4.5), box(70.5, 79.2, 5, 4.5), box(82.7, 76, 9.3, 7.2), box(42.1, 86, 8, 2.5)
  ]
)];
questions[84] = [writing(
  'Subtraction with objects',
  'Count what is left in the first two pictures. In the other boxes, cross out the objects to subtract, then write each answer.',
  { x: 54, y: 8.2 },
  box(0, 14.3, 100, 74.5),
  [
    box(26.5, 36.2, 6, 3.4), box(77, 36.2, 6, 3.4),
    ...[45.4, 67.9].flatMap(y => [14, 41, 68].map(x => box(x, y, 21.4, 20.8)))
  ]
)];

const outline = (...points) => [...points, points[0]];
const ellipse = (x, y, rx, ry, from = -Math.PI / 2, to = from + Math.PI * 2) =>
  Array.from({ length: 41 }, (_, i) => {
    const angle = from + (to - from) * i / 40;
    return [x + rx * Math.cos(angle), y + ry * Math.sin(angle)];
  });
const prism = (x, y, w, h, dx, dy) => [
  outline([x, y], [x + w, y], [x + w, y + h], [x, y + h]),
  outline([x + dx, y - dy], [x + w + dx, y - dy], [x + w + dx, y + h - dy], [x + dx, y + h - dy]),
  ...[[x, y], [x + w, y], [x, y + h], [x + w, y + h]].map(([a, b]) => [[a, b], [a + dx, b - dy]])
];
const shapes = {
  18: [
    [ellipse(191, 132, 48, 48)],
    [outline([147, 214], [238, 214], [238, 307], [147, 307])],
    [outline([196, 339], [142, 433], [251, 433])]
  ],
  40: [
    [outline([130, 90], [264, 90], [264, 172], [130, 172])],
    [Array.from({ length: 49 }, (_, i) => {
      const angle = -Math.PI / 2 + i * 2 * Math.PI / 48;
      return [199.5 + (38 + 8 * Math.sin(angle)) * Math.cos(angle), 260 + 49 * Math.sin(angle)];
    })],
    [outline([199, 337], [236, 375], [199, 438], [163, 375]), [[199, 337], [199, 438]], [[163, 375], [236, 375]]]
  ],
  66: [
    prism(36, 220, 88, 88, 44, 23),
    [ellipse(297, 253, 60, 60), ellipse(297, 252, 60, 24)]
  ],
  72: [
    [ellipse(101, 206, 44, 14), [[57, 206], [102, 313], [145, 206]]],
    prism(228, 244, 118, 52, 24, 20)
  ],
  81: [
    [ellipse(102, 210, 41, 16), [[61, 210], [61, 295]], [[143, 210], [143, 295]], ellipse(102, 295, 41, 16, Math.PI, 0)],
    [outline([234, 288], [289, 313], [356, 292], [301, 270]),
      ...[[234, 288], [289, 313], [356, 292], [301, 270]].map(point => [[299, 190], point])]
  ]
};
for (const [page, groups] of Object.entries(shapes)) {
  const flat = groups.length === 3;
  const lines = flat
    ? [16, 41.2, 66.5].map(y => box(69.2, y, 23.5, 17.6))
    : [box(11, 64.5, 29, 21.5), box(59, 64.5, 30, 21.5)];
  const exercise = writing('Trace the shapes and write their names.',
    'Start at each red dot. Follow the dotted edges, then write each shape’s name on its lines.',
    { x: 51, y: 8.4 }, flat ? box(29.5, 15, 64, 73) : box(6.5, 37, 85, 50), lines);
  exercise.workbookGuide = { paths: groups.flatMap((strokes, group) => strokes.map(points => ({ points, group }))) };
  questions[page] = [exercise];
}

// The match, choose and colour exercises, written by tools/make_maxford_maths5.py from the printed pages.
for (const [page, list] of Object.entries(extraQuestions)) (questions[page] ??= []).push(...list);

window.BOOK_QUESTIONS = window.BOOK_QUESTIONS || {};
window.BOOK_QUESTIONS['maxford-global-qaida-5-maths'] = questions;

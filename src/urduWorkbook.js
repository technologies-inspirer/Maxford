// Tracing and blank writing areas follow the printed workbook layouts.
import { strokeMark } from './urduTracing.js';

const qaida4 = 'maxford-global-qaida-4-urdu';
const qaida5 = 'maxford-global-qaida-5-urdu';
const rect = (x, y, w, h) => ({ x, y, w, h });

const rows = (ys, xs, height, width) => ys.flatMap(y => xs.slice().reverse().map(x => rect(x, y, width, height)));
const repeat = (start, step, count) => Array.from({ length: count }, (_, i) => start + step * i);

const prepWords = [28, 30, 34, 36, 40, 44, 45];
const prepTrace = new Set([2, 3, ...prepWords, 48, 49, 56, 57, 70, 71, 72, 73, 74, 76, 77, 80, 104, 105]);

export function advancedUrduExercise(bookId, question) {
  return (bookId === qaida4 || bookId === qaida5) && question?.kind === 'write' && question.urduTrace;
}

export function prepUrduTracePage(page) {
  return prepTrace.has(page);
}

function ruledCells(pixels, crop) {
  const { w, h, data } = pixels;
  const lines = [];
  for (let y = Math.floor(crop.y * h / 100); y < (crop.y + crop.h) * h / 100; y++) {
    let start = 0, length = 0, misses = 0;
    for (let x = Math.floor(crop.x * w / 100); x < (crop.x + crop.w) * w / 100; x++) {
      const i = (y * w + x) * 4;
      if (Math.min(data[i], data[i + 1], data[i + 2]) < 236) {
        if (!length) start = x;
        length = x - start + 1;
        misses = 0;
      } else if (++misses > 3) {
        if (length >= w * .36) break;
        length = 0;
      }
    }
    if (length < w * .36) continue;
    const line = rect(start / w * 100, y / h * 100, length / w * 100, 0);
    if (lines.length && line.y - lines.at(-1).y < .65) {
      if (line.w > lines.at(-1).w) lines[lines.length - 1] = line;
    } else lines.push(line);
  }
  return lines.flatMap((line, index) => {
    const previous = lines[index - 1];
    const top = Math.max(crop.y, line.y - 7, (previous?.y ?? crop.y) + 1.25);
    if (line.y - top < 3) return [];
    const count = line.w > 65 ? 6 : 3;
    const cellWidth = line.w / count;
    return rows([top], repeat(line.x + .7, cellWidth, count), line.y + 2.25 - top, cellWidth - 1.4);
  });
}

function traceCells(bookId, page, pixels, q) {
  if (bookId === qaida4) {
    if (page === 3) return [
      ...rows([13.4], [41.5, 54.5], 8, 7),
      ...rows([23], [10, 24, 39, 55, 68, 81], 9.7, 12),
      ...rows([34], [19, 35, 51, 68], 10, 15),
      ...rows([44], [13, 23, 34, 46, 56, 67, 78], 9, 10),
      ...rows([54, 64, 73], [10, 23, 36, 49, 63, 76], 10, 13),
      ...rows([84], [34, 53], 8, 14)
    ];
    if (page === 127 || page === 128) return rows([14.5], [11, 27, 43, 59], 9, 14);
    if (page === 129 || page === 130) return rows(repeat(13.2, 8.1, 10), [45.3, 63.8], 6.5, 16);
    return ruledCells(pixels, q.crop);
  }
  if (page === 2) {
    return [
      ...rows([23], repeat(15, 11.8, 6), 6.7, 11),
      ...rows([35], repeat(24, 14.2, 4), 6.3, 13),
      ...rows([46, 56, 67, 77], repeat(15, 12, 6), 6.2, 11)
    ];
  }
  if (page === 3) return [
    ...rows([17.8], [15, 30, 45, 60, 75], 7.8, 11),
    ...rows([28.7, 39.7, 50.6, 61.5, 72.45], [15, 35, 55, 75], 7.8, 12)
  ];
  if (prepWords.includes(page)) return rows(repeat(14, page === 45 ? 7.1 : 6.8, page === 45 ? 6 : 7), [7.6, 35.6, 63.5], 5.9, 10.1);
  if (page === 48) return [...rows([21, 29], [24, 39, 54, 69], 6.4, 13), ...rows(repeat(45, 9.3, 5), [45, 62], 7.7, 14)];
  if (page === 49) return rows(repeat(16, 7.35, 10), [45, 62], 7, 13);
  if (page === 56 || page === 57) return rows([16.5], [58], 7, 17);
  if (page === 70) return rows([40.2, 47, 76, 82.4], [37, 81], 5.4, 10.5);
  if (page === 71) return rows(repeat(22, 10, 7), [54.5], 7, 18);
  if (page === 72 || page === 73 || page === 74) return rows([19.5], [21, 63], 7, 13);
  if (page === 76 || page === 77) return rows(repeat(18.3, 14.9, 5), [30, 49, 69], 6, 12);
  if (page === 80) return rows(repeat(19.3, 6.22, 9), [63], 5.2, 14);
  return rows(repeat(18.5, 10.15, 7), [56], 7, 17);
}

function cellStrokes(pixels, cell, letterGroup, toSheet, pale) {
  const sampleWidth = Math.min(650, pixels.w), sampleHeight = Math.round(sampleWidth * pixels.h / pixels.w);
  const left = Math.max(0, Math.ceil(cell.x * sampleWidth / 100));
  const top = Math.max(0, Math.ceil(cell.y * sampleHeight / 100));
  const width = Math.min(sampleWidth, Math.floor((cell.x + cell.w) * sampleWidth / 100)) - left;
  const height = Math.min(sampleHeight, Math.floor((cell.y + cell.h) * sampleHeight / 100)) - top;
  if (width < 8 || height < 7) return [];
  const dots = [], markers = new Uint8Array(width * height);
  const neutral = new Uint8Array(width * height);
  for (let y = 0; y < height; y++) {
    const line = [];
    const sourceY = Math.floor((top + y) * pixels.h / sampleHeight);
    for (let x = 0; x < width; x++) {
      const sourceX = Math.floor((left + x) * pixels.w / sampleWidth);
      const i = (sourceY * pixels.w + sourceX) * 4;
      const high = Math.max(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2]);
      const low = Math.min(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2]);
      const marker = high - low > 55 && low < 166;
      if (marker || (high < (pale ? 236 : 224) && high - low < 48)) line.push([x, marker]);
    }
    if (line.length >= width * .67) continue;
    for (const [x, marker] of line) {
      dots.push([x, y]);
      if (marker) markers[y * width + x] = 1;
      else neutral[y * width + x] = 1;
    }
  }
  if (dots.length < 6) return [];

  // Connect the printed dash gaps, then give each disconnected stroke or letter dot its own target.
  const ink = new Uint8Array(width * height);
  for (const [x, y] of dots) {
    for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) {
      if (dx * dx + dy * dy > 6 || x + dx < 0 || x + dx >= width || y + dy < 0 || y + dy >= height) continue;
      ink[(y + dy) * width + x + dx] = 1;
    }
  }
  const parts = [];
  for (let i = 0; i < ink.length; i++) {
    if (!ink[i]) continue;
    const points = [i];
    ink[i] = 0;
    let x0 = width, y0 = height, x1 = 0, y1 = 0;
    let startX = 0, startY = 0, count = 0, neutralCount = 0;
    for (let j = 0; j < points.length; j++) {
      const p = points[j], x = p % width, y = Math.floor(p / width);
      x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
      if (markers[p]) { startX += x; startY += y; count++; }
      neutralCount += neutral[p];
      for (const k of [x ? p - 1 : -1, x < width - 1 ? p + 1 : -1, p - width, p + width]) {
        if (!ink[k]) continue;
        ink[k] = 0;
        points.push(k);
      }
    }
    if (points.length < 10 || !neutralCount) continue;
    const boxWidth = x1 - x0 + 1, boxHeight = y1 - y0 + 1;
    parts.push({ points, x0, y0, boxWidth, boxHeight, printedStart: count ? [startX / count, startY / count] : null });
  }
  // An isolated printed placement dot in an otherwise empty cell is still a blank writing prompt.
  if (!parts.some(p => Math.max(p.boxHeight, p.boxWidth) >= 10 && p.points.length >= 27)) return [];
  return parts.sort((a, b) => b.points.length - a.points.length).map(part => {
    const { points, x0, y0, boxWidth, boxHeight, printedStart } = part;
    const inkPoints = new Set(points);
    const original = dots.filter(([x, y]) => inkPoints.has(y * width + x));
    const rank = ([x, y]) => y - x * .37;
    const start = printedStart ?? (boxWidth < 9 && boxHeight < 9
      ? [(x0 * 2 + boxWidth - 1) / 2, (y0 * 2 + boxHeight - 1) / 2]
      : original.reduce((a, b) => rank(a) < rank(b) ? a : b));
    const mask = document.createElement('canvas');
    mask.width = boxWidth;
    mask.height = boxHeight;
    const context = mask.getContext('2d');
    const rgba = context.createImageData(boxWidth, boxHeight);
    for (const p of points) rgba.data[((Math.floor(p / width) - y0) * boxWidth + p % width - x0) * 4 + 3] = 255;
    context.putImageData(rgba, 0, 0);
    const [x, y] = toSheet((left + x0) / sampleWidth * 100, (top + y0) / sampleHeight * 100);
    const [endX, endY] = toSheet((left + x0 + boxWidth) / sampleWidth * 100, (top + y0 + boxHeight) / sampleHeight * 100);
    const box = [x, y, endX - x, endY - y];
    return { glyph: 'ur', letterGroup, ...(pale ? { lineWidth: 1.8, compactStart: true } : {}),
      start: toSheet((left + start[0]) / sampleWidth * 100, (top + start[1]) / sampleHeight * 100),
      box, ink: { src: mask.toDataURL(), box } };
  });
}

export function advancedUrduMarks(bookId, page, pixels, question, crop = { x: 0, y: 0, w: 100, h: 100 }) {
  const toSheet = (x, y) => [(x - crop.x) / crop.w * 100, (y - crop.y) / crop.h * 100];
  if (bookId === qaida5 && page === 3) {
    const marks = halfLetters.flatMap((strokes, letterGroup) => strokes.map(points => ({
      ...strokeMark(points.map(([x, y]) => [85 + x * .335, 115.2 + y * 396.8 / 700]), crop, 0, 0, 1.6),
      letterGroup, compactStart: true, strictEnd: true
    })));
    const traceBoxes = traceCells(bookId, page, pixels, question).map(({ x, y, w, h }) =>
      [...toSheet(x, y), w / crop.w * 100, h / crop.h * 100]);
    return { marks, traceBoxes };
  }
  const marked = traceCells(bookId, page, pixels, question).flatMap((cell, group) => {
    const x = Math.max(cell.x, question.crop.x), y = Math.max(cell.y, question.crop.y);
    const w = Math.min(cell.x + cell.w, question.crop.x + question.crop.w) - x;
    const h = Math.min(cell.y + cell.h, question.crop.y + question.crop.h) - y;
    if (w <= 0 || h <= 0) return [];
    const strokes = cellStrokes(pixels, rect(x, y, w, h), group, toSheet, bookId === qaida5);
    return strokes.length ? [{ strokes, box: [...toSheet(x, y), w / crop.w * 100, h / crop.h * 100] }] : [];
  });
  return { marks: marked.flatMap(item => item.strokes), traceBoxes: marked.map(item => item.box) };
}
// Printed half-letters at the start of Prep Urdu. Each row is in reading order.
// Points use the enlarged artwork coordinates below, including the actual green starts.
const halfBowl = [[0, 0], [-3, 8], [-11, 15], [-21, 21], [-34, 23], [-42, 19], [-46, 14]];
const halfLoop = [[0, 0], [7, -7], [17, -10], [29, -10], [39, -5], [31, 3], [20, 8], [9, 12], [-18, 13]];
const halfAin = [[0, 0], [-10, 2], [-21, 9], [-24, 14], [-20, 18], [-10, 17], [7, 11], [-9, 19], [-20, 24], [-33, 28]];
const halfFe = [[0, 0], [-12, 2], [-19, -3], [-17, -8], [-11, -12], [-5, -12], [2, -9], [4, -3], [0, 5], [-9, 11], [-19, 15], [-32, 16]];
const halfTall = [[0, 0], [0, 11], [0, 22], [-3, 32], [-8, 39]];
const halfSeen = [[0, 0], [-7, 8], [-16, 9], [-21, 7], [-28, 13], [-35, 16], [-42, 11], [-48, 19], [-60, 24], [-64, 26]];
const halfSad = [[0, 0], [10, -10], [23, -16], [32, -18], [38, -15], [38, -10], [33, -2], [22, 3], [10, 3], [-5, 0], [-19, 7], [-39, 10]];
const at = (shape, x, y) => shape.map(([dx, dy]) => [x + dx, y + dy]);
const point = (x, y) => [[x, y], [x, y + .3]];
const halfLetters = [
  [at(halfBowl, 963, 26), point(935, 59)],
  [at(halfBowl, 743, 26), point(709, 58), point(719, 58), point(714, 63)],
  [at(halfBowl, 522, 27), point(500, 21), point(511, 21)],
  [at(halfBowl, 301, 27), [[284, 9], [282, 16], [275, 23], [286, 21], [290, 17], [285, 15], [280, 20]]],
  [at(halfBowl, 81, 27), point(60, 18), point(73, 18), point(67, 11)],
  [at(halfLoop, 927, 160), point(927, 182)],
  [at(halfLoop, 636, 160), point(631, 181), point(642, 181), point(636, 187)],
  [at(halfLoop, 343, 160)],
  [at(halfLoop, 48, 160), point(69, 142)],
  [at(halfSeen, 963, 272)],
  [at(halfSeen, 677, 273), point(659, 265), point(672, 265), point(665, 258)],
  [at(halfSad, 357, 288)],
  [at(halfSad, 60, 288), point(70, 262)],
  [at(halfAin, 956, 394)],
  [at(halfAin, 659, 394), point(633, 389)],
  [at(halfFe, 362, 406), point(361, 383)],
  [at(halfFe, 74, 406), point(61, 385), point(73, 385)],
  [[[963, 500], [950, 506], [935, 516], [931, 522], [931, 534], [923, 545]]],
  [[[663, 502], [651, 508], [633, 518], [631, 526], [631, 537], [624, 545]], [[655, 497], [644, 503], [627, 510]]],
  [at(halfTall, 363, 506)],
  [[[69, 535], [75, 524], [81, 522], [88, 527], [90, 533], [86, 539], [78, 540], [70, 537], [52, 544], [32, 546]]],
  [[[963, 650], [960, 660], [953, 668], [942, 669], [932, 664], [927, 652]], point(947, 636)],
  [[[665, 656], [660, 665], [651, 669], [642, 667], [639, 660], [639, 651], [643, 643]], [[652, 675], [646, 680], [642, 686], [645, 690], [650, 688], [653, 683]]],
  [[[377, 648], [373, 658], [368, 665], [360, 669], [352, 668], [344, 664], [340, 658]], point(354, 680), point(365, 680)],
  [[[80, 637], [79, 648], [75, 658], [66, 666], [52, 669], [37, 669]], point(52, 680), point(65, 680)],
];

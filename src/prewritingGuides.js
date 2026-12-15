import { spread } from './colourFill.js';
import { printedTraceStart } from './traceCheck.js';

const modelWidth = 650;
const modelHeight = 825;

const row = (count, x, spacing, make) =>
  Array.from({ length: count }, (_, i) => make(x + i * spacing));

const arc = (x, y, from, to) =>
  Array.from({ length: 49 }, (_, i) => {
    const angle = (from + (to - from) * i / 48) * Math.PI / 180;
    return [x + 48 * Math.cos(angle), y + 48 * Math.sin(angle)];
  });

const patterns = {
  5: [
    ...[135, 167].flatMap(y => row(6, 58, 96, x => [[x, y], [x + 62, y]])),
    ...[200, 296].flatMap(y => row(9, 88, 64, x => [[x, y], [x, y + 64]])),
    ...row(9, 88, 64, x => [[x, 392], [x - 32, 455]]),
    ...row(9, 57, 64, x => [[x, 485], [x + 32, 549]]),
    ...row(9, 88, 64, x => [[x, 584], [x - 32, 647], [x, 710]]),
  ],
  6: [
    ...[165, 229].flatMap(y => row(4, 137, 127.5, x => arc(x, y, 180, 360))),
    ...[261, 324].flatMap(y => row(4, 137, 127.5, x => arc(x, y, 180, 0))),
    ...[436, 563].flatMap(y => row(4, 137, 127, x => arc(x, y, 180, 540))),
    Array.from({ length: 177 }, (_, i) => {
      const x = 73 + 525 * i / 176;
      return [x, 674 + 32 * Math.cos((x - 73) * Math.PI / 48)];
    }),
  ],
};

const stepB = 'maxford-global-qaida-4-maths';
const englishB = 'maxford-global-qaida-4-english';
const onEnglishModel = ([x, y]) => [x * 650 / 400, y * 825 / 504];
const englishPrewriting = [
  ...row(9, 54.5, 39.3, x => [[x, 69.5], [x - 19.7, 127.8]]),
  ...[146, 165.5, 185.2, 204.6].flatMap(y => row(6, 35.6, 59, x => [[x, y], [x + 38.5, y]])),
  ...row(9, 54.5, 39.3, x => [[x, 222.5], [x, 282]]),
  ...row(4, 84, 78.6, x => Array.from({ length: 41 }, (_, i) => {
    const angle = Math.PI + i * 2 * Math.PI / 40;
    return [x + 29.4 * Math.cos(angle), 328.4 + 29.4 * Math.sin(angle)];
  })),
  [[54.5, 375.8], [54.5, 414], [58, 426], [66, 433], [75, 434], [85, 430], [92, 421], [93.8, 397],
    [98, 383], [108, 376], [117, 376], [126, 381], [132, 393], [133, 413], [137, 426], [146, 433],
    [155, 434], [165, 429], [170, 420], [172, 397], [176, 383], [186, 376], [195, 376], [205, 381],
    [210, 393], [212, 414], [216, 426], [225, 433], [235, 434], [244, 429], [250, 420], [251, 399],
    [255, 385], [265, 377], [276, 376], [285, 381], [290, 394], [291, 414], [295, 426], [305, 433],
    [315, 434], [324, 429], [329, 418], [330, 399], [335, 384], [345, 376], [355, 376], [364, 382], [369, 395], [369, 434]]
].map(points => points.map(onEnglishModel));
// Measured from the printed numbered formation arrows, in digit-outline coordinates.
const outlinedTwo = [
  [[.13, .23], [.22, .16], [.34, .10], [.48, .09], [.62, .11], [.73, .17], [.79, .24],
    [.80, .31], [.76, .40], [.69, .49], [.58, .60], [.47, .69], [.33, .81], [.21, .91]],
  [[.21, .91], [.38, .91], [.56, .91], [.73, .91], [.89, .91]]
];
const patternPage = (bookId, page) => bookId === stepB && page === 3 ? 5
  : bookId === 'maxford-global-qaida-3-maths' ? page : null;

export function hasPrewritingGuide(bookId, page) {
  return bookId === englishB && page === 4 || Boolean(patterns[patternPage(bookId, page)]);
}

export function prewritingMarks(bookId, page, crop = { x: 0, y: 0, w: 100, h: 100 }) {
  const guides = bookId === englishB && page === 4 ? englishPrewriting : patterns[patternPage(bookId, page)];
  if (!guides) return [];
  return guides.map(points => ({
    ...pointTraceMark(points, modelWidth, modelHeight, crop),
    ...(bookId === stepB || bookId === englishB ? { orderedTrace: true } : {})
  }));
}

function pointTraceMark(points, pageWidth, pageHeight, crop, weight = 4) {
  const onSheet = ([x, y]) => [
    (x / pageWidth * 100 - crop.x) / crop.w * 100,
    (y / pageHeight * 100 - crop.y) / crop.h * 100
  ];
  const boxOf = (x, y, w, h) => [...onSheet([x, y]), w / pageWidth * 10000 / crop.w, h / pageHeight * 10000 / crop.h];
  const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
  const x = Math.min(...xs) - 6, y = Math.min(...ys) - 6;
  const w = Math.max(...xs) - x + 6, h = Math.max(...ys) - y + 6;
  const path = points.map(([px, py], i) =>
    (i ? 'L' : 'M') + ((px - x) / w).toFixed(4) + ' ' + ((py - y) / h).toFixed(4)).join('');
  const line = points.map(([px, py]) => `${px - x},${py - y}`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${w} ${h}"><polyline points="${line}" fill="none" stroke="black" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  const box = boxOf(x, y, w, h);
  return { glyph: 'line', pen: path, box, start: onSheet(points[0]), traceColour: '#222222',
    ink: { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, box } };
}

export function dottedWorkbookExercise(bookId, page, question) {
  if (question?.kind === 'write' && question.workbookGuide) return true;
  if (bookId === stepB) return question?.kind === 'write' && Boolean(question.stepBGuide);
  return bookId === 'maxford-global-qaida-3-maths' && page >= 10 && question?.kind === 'write' &&
    /^(?:Count.*trace|Trace(?: and write| each number| the (?:circles|squares|rectangles|triangles)))/i.test(question.title);
}

export function dottedWorkbookMarks(pixels, lines, crop = { x: 0, y: 0, w: 100, h: 100 }, title = '', guide, digitPath) {
  const marks = [], blanks = [];
  if (guide?.paths) {
    return {
      marks: guide.paths.map(({ points, group }) => ({
        ...pointTraceMark(points, 400, 504, crop, 1.9),
        orderedTrace: true, strictEnd: true, traceTolerance: .013, compactStart: true, letterGroup: group
      })),
      blanks: lines
    };
  }
  const shape = /^Trace the (?:circles|squares|rectangles|triangles)/i.test(title);
  const inset = shape ? -.3 : .72;
  const traceThenWrite = /^Count, trace and write the number./i.test(title);
  const onSheet = (x, y) => [(x / pixels.w * 100 - crop.x) / crop.w * 100, (y / pixels.h * 100 - crop.y) / crop.h * 100];
  for (const [index, cell] of lines.entries()) {
    const columns = guide?.exampleColumns;
    if ((guide?.examples != null && index >= guide.examples) || (columns && index % columns.total >= columns.traced)) {
      blanks.push(cell);
      continue;
    }
    if (guide?.kind === 'outline' || guide?.kind === 'zero') {
      const outlined = guide.kind === 'zero' && index >= 3 ? []
        : outlinedNumberMarks(pixels, cell, crop, guide.number, digitPath, index);
      (outlined.length ? marks : blanks).push(...(outlined.length ? outlined : [cell]));
      continue;
    }
    if (traceThenWrite && index > 0) {
      blanks.push(cell);
      continue;
    }
    const x0 = Math.ceil((cell.x + inset) * pixels.w / 100), x1 = Math.floor((cell.x + cell.w - inset) * pixels.w / 100);
    const y0 = Math.ceil((cell.y + inset) * pixels.h / 100), y1 = Math.floor((cell.y + cell.h - inset) * pixels.h / 100);
    const dots = [], starts = [];
    let left = x1, right = x0, top = y1, bottom = y0;
    for (let y = y0; y < y1; y++) {
      const rowInk = [];
      for (let x = x0; x < x1; x++) {
        const i = (y * pixels.w + x) * 4;
        const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2];
        if (r > 135 && r - g > 65 && (shape || r - b > 38)) starts.push([x, y]);
        if (Math.max(r, g, b) > (shape || guide?.kind === 'words' ? 230 : 198) || Math.max(r, g, b) - Math.min(r, g, b) > 26) continue;
        rowInk.push(x);
      }
      if (guide?.kind === 'words' && rowInk.length > (x1 - x0) * .75) continue;
      for (const x of rowInk) {
        dots.push([x, y]);
        left = Math.min(left, x); right = Math.max(right, x);
        top = Math.min(top, y); bottom = Math.max(bottom, y);
      }
    }
    if (dots.length < 12 || Math.max(right - left, bottom - top) < 12) {
      blanks.push(cell);
      continue;
    }
    const padding = Math.max(4, Math.ceil(pixels.w * .004));
    const numeric = guide?.kind === 'digits' || /\b(?:number|numeral)\b/i.test(title);
    const printed = !shape && numeric
      ? printedTraceStart(pixels.data, pixels.w, pixels.h, [
        left - padding, top - padding,
        (guide?.number >= 10 ? (right - left) * .58 : right - left) + padding * 2,
        bottom - top + padding * 2
      ])
      : null;
    const candidates = starts.filter(([x, y]) => x >= left - 12 && x <= right + 12 && y >= top - 12 && y <= bottom + 12);
    let first;
    if (candidates.length) {
      const [x, y] = candidates.reduce((a, b) => b[0] + b[1] * .35 < a[0] + a[1] * .35 ? b : a);
      const cluster = candidates.filter(p => Math.hypot(p[0] - x, p[1] - y) < 8);
      first = cluster.reduce(([sx, sy], p) => [sx + p[0] / cluster.length, sy + p[1] / cluster.length], [0, 0]);
    } else if (printed) {
      first = printed;
    } else {
      first = dots.reduce((a, b) => b[1] < a[1] ? b : a);
    }
    if (guide?.kind === 'digits' && guide.number === 2) {
      const width = right - left, height = bottom - top;
      const points = [first, ...[[.14, .11], [.36, .02], [.61, .02], [.80, .10], [.90, .23],
        [.87, .39], [.70, .55], [.43, .74], [.03, .99], [1, .99]]
        .map(([u, v]) => [left + u * width, top + v * height])];
      marks.push({ ...pointTraceMark(points, pixels.w, pixels.h, crop, pixels.w / 420),
        orderedTrace: true, strictEnd: true, compactStart: true, traceTolerance: .0075, allowTraceGaps: true });
      continue;
    }
    let outline;
    if (/circles/i.test(title)) {
      const cx = (left + right) / 2, cy = (top + bottom) / 2;
      const rx = (right - left) / 2, ry = (bottom - top) / 2;
      outline = [first, ...Array.from({ length: 64 }, (_, i) => {
        const angle = -Math.PI / 2 - 2 * Math.PI * (i + 1) / 64;
        return [cx + rx * Math.cos(angle), cy + ry * Math.sin(angle)];
      })];
    } else if (/triangles/i.test(title)) {
      outline = [first, [left, bottom], [right, bottom], first];
    } else if (shape) {
      outline = [first, [first[0], bottom], [right, bottom], [right, first[1]], first];
    }
    const radius = guide ? Math.max(2, pixels.w / 425) : Math.max(4, Math.min(9, (bottom - top) * .065));
    left = Math.floor(Math.min(left, first[0]) - radius - 2); top = Math.floor(Math.min(top, first[1]) - radius - 2);
    const w = Math.ceil(Math.max(right, first[0]) - left + radius + 2);
    const h = Math.ceil(Math.max(bottom, first[1]) - top + radius + 2);
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext('2d');
    let pen;
    ctx.beginPath();
    if (outline) {
      ctx.lineWidth = 5;
      ctx.lineCap = ctx.lineJoin = 'round';
      pen = outline.map(([x, y], i) => {
        const px = x - left, py = y - top;
        if (i) ctx.lineTo(px, py);
        else ctx.moveTo(px, py);
        return (i ? 'L' : 'M') + (px / w).toFixed(4) + ' ' + (py / h).toFixed(4);
      }).join('');
      ctx.stroke();
    } else {
      for (const [x, y] of [...dots, first]) {
        ctx.moveTo(x - left + radius, y - top);
        ctx.arc(x - left, y - top, radius, 0, Math.PI * 2);
      }
      ctx.fill();
    }
    const box = [...onSheet(left, top), w / pixels.w * 10000 / crop.w, h / pixels.h * 10000 / crop.h];
    marks.push({ glyph: outline ? 'line' : 'ur', pen, box, start: onSheet(...first), traceColour: guide?.colours?.[index] || '#222222',
      ...(guide ? { compactStart: true, lineWidth: Math.max(1.8, pixels.w / 580) } : {}),
      ink: { src: canvas.toDataURL(), box } });
  }
  return { marks, blanks };
}

function outlinedNumberMarks(pixels, cell, crop, number, digitPath, group) {
  const { w, h, data } = pixels;
  const digits = String(number);
  const columns = [];
  const left = Math.ceil((cell.x + 1) * w / 100), right = Math.floor((cell.x + cell.w - 1) * w / 100);
  const top = Math.ceil((cell.y + .65) * h / 100), bottom = Math.floor((cell.y + cell.h - .65) * h / 100);
  for (let y = top; y < bottom; y++) {
    for (let x = left; x < right; x++) {
      const i = (y * w + x) * 4;
      const r = data[i], g = data[i + 1], b = data[i + 2];
      if (Math.min(r, g, b) > 230 || Math.max(r, g, b) - Math.min(r, g, b) < 14) continue;
      (columns[x] ||= []).push([x, y]);
    }
  }
  const bands = [];
  let last = -Infinity;
  columns.forEach((points, x) => {
    if (points.length < 2) return;
    if (x - last > w * .003) bands.push([]);
    bands.at(-1).push(...points);
    last = x;
  });
  const boundsFor = points => {
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
    const x = Math.min(...xs), y = Math.min(...ys);
    const width = Math.max(...xs) - x, height = Math.max(...ys) - y;
    return height >= (bottom - top) * .55 && width > w * .003 ? [{ x, y, width, height }] : [];
  };
  let bounds = bands.flatMap(boundsFor);
  // The two outlines can nearly touch in 10 and 20. Find the least ink between digit columns.
  if (digits.length === 2 && bounds.length === 1) {
    const [{ x, width }] = bounds;
    let gap = x + Math.round(width / 2);
    const center = gap;
    const cost = col => (columns[col]?.length || 0) + Math.abs(col - center) * .11;
    for (let col = x + Math.round(width * .24); col <= x + Math.round(width * .76); col++) {
      if (cost(col) < cost(gap)) gap = col;
    }
    bounds = [
      ...boundsFor(bands.flat().filter(([px]) => px < gap)),
      ...boundsFor(bands.flat().filter(([px]) => px > gap))
    ];
  }
  if (bounds.length !== digits.length) return [];
  return [...digits].flatMap((digit, i) => {
    const boundsForDigit = bounds[i];
    const { x, y, width, height } = boundsForDigit;
    const strokes = digit === '2'
      ? outlinedTwo.map(stroke => stroke.map(([u, v]) => [x + width * u, y + height * v]))
      : digitPath(digit).map(stroke =>
        stroke.map(([u, v]) => [x + width * (.08 + u * .84), y + height * (.06 + v * .88)]));
    const fills = outlinedStrokeFills(pixels, boundsForDigit, strokes, crop);
    return strokes.map((points, index) => ({
      ...pointTraceMark(points, w, h, crop, w / 325), orderedTrace: true, strictEnd: true,
      compactStart: true, letterGroup: group, fill: fills[index],
      ...(digit === '2' ? { traceTolerance: .01, allowTraceGaps: true } : {})
    }));
  });
}

function outlinedStrokeFills({ w, h, data }, { x, y, width, height }, strokes, crop) {
  const margin = Math.max(3, Math.ceil(w / 325));
  const verticalMargin = Math.max(margin, Math.ceil(h * .018));
  const left = Math.max(0, x - margin), top = Math.max(0, y - verticalMargin);
  const bw = Math.min(w - left, x + width + margin + 1 - left);
  const bh = Math.min(h - top, y + height + verticalMargin + 1 - top);
  const border = new Uint8Array(bw * bh);
  for (let p = 0; p < border.length; p++) {
    const i = ((top + Math.floor(p / bw)) * w + left + p % bw) * 4;
    const r = data[i], g = data[i + 1], b = data[i + 2];
    border[p] = Math.min(r, g, b) < 236 && Math.max(r, g, b) - Math.min(r, g, b) > 13 ? 1 : 0;
  }
  let region = null;
  for (const radius of [1, 2, 3]) {
    region = enclosedStrokeRegion(border, bw, bh, strokes, left, top, radius);
    if (region) break;
  }
  if (!region) return [];
  const { interior, radius } = region;
  const filled = fillSmallHoles(spread(interior, bw, bh, radius), bw, bh);
  const owners = new Uint8Array(filled.length);
  if (strokes.length > 1) {
    for (let p = 0; p < filled.length; p++) {
      if (!filled[p]) continue;
      const x = left + p % bw, y = top + Math.floor(p / bw);
      let best = Infinity;
      strokes.forEach((stroke, index) => {
        for (const [sx, sy] of stroke) {
          const d = (x - sx) ** 2 + (y - sy) ** 2;
          if (d < best) { best = d; owners[p] = index; }
        }
      });
    }
  }
  const box = [(left / w * 100 - crop.x) * 100 / crop.w, (top / h * 100 - crop.y) * 100 / crop.h,
    bw / w * 10000 / crop.w, bh / h * 10000 / crop.h];
  return strokes.map((_, index) => {
    const canvas = document.createElement('canvas');
    canvas.width = bw;
    canvas.height = bh;
    const context = canvas.getContext('2d'), rgba = context.createImageData(bw, bh);
    for (let p = 0; p < filled.length; p++) if (filled[p] && owners[p] === index) rgba.data[p * 4 + 3] = 255;
    context.putImageData(rgba, 0, 0);
    return { box, src: softEdge(canvas) };
  });
}

// The printed arrows and numbered start circles sit inside the outline and are not part of the "inside": they
// would stay as holes in the colour. Holes much smaller than a digit are filled; a digit's own counter
// (the middle of 0, 6, 8, 9) is bigger than that and stays open.
function fillSmallHoles(filled, bw, bh) {
  const limit = bw * bh * .01, seen = new Uint8Array(filled.length), out = filled.slice();
  for (let seed = 0; seed < filled.length; seed++) {
    if (filled[seed] || seen[seed]) continue;
    const points = [seed];
    seen[seed] = 1;
    let touchesEdge = false;
    for (let j = 0; j < points.length; j++) {
      const p = points[j], col = p % bw;
      if (!col || col === bw - 1 || p < bw || p >= filled.length - bw) touchesEdge = true;
      for (const k of [col ? p - 1 : -1, col + 1 < bw ? p + 1 : -1, p - bw, p + bw]) {
        if (k < 0 || k >= filled.length || filled[k] || seen[k]) continue;
        seen[k] = 1;
        points.push(k);
      }
    }
    if (!touchesEdge && points.length < limit) for (const p of points) out[p] = 1;
  }
  return out;
}

// The colour's edge, softened by a pixel so that a finger-traced digit looks smooth, not cut with scissors.
function softEdge(canvas) {
  const grown = document.createElement('canvas'), out = document.createElement('canvas');
  grown.width = out.width = canvas.width; grown.height = out.height = canvas.height;
  // grown by two pixels first: no pale halo along the printed line, and no hairline where two strokes meet
  const g = grown.getContext('2d');
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, -1], [1, -1], [-1, 1], [2, 0], [-2, 0], [0, 2], [0, -2], [0, 0]]) g.drawImage(canvas, dx, dy);
  const context = out.getContext('2d');
  context.filter = 'blur(.6px)';
  context.drawImage(grown, 0, 0);
  return out.toDataURL();
}

function enclosedStrokeRegion(border, bw, bh, strokes, left, top, radius) {
  const wall = spread(border, bw, bh, radius);
  const labels = new Int32Array(wall.length);
  const interiors = [];
  for (let seed = 0; seed < wall.length; seed++) {
    if (wall[seed] || labels[seed]) continue;
    const id = interiors.length + 1, points = [seed];
    labels[seed] = id;
    let reachesEdge = false;
    for (let j = 0; j < points.length; j++) {
      const p = points[j], col = p % bw;
      if (!col || col === bw - 1 || p < bw || p >= wall.length - bw) reachesEdge = true;
      for (const k of [col ? p - 1 : -1, col + 1 < bw ? p + 1 : -1, p - bw, p + bw]) {
        if (k < 0 || k >= wall.length || wall[k] || labels[k]) continue;
        labels[k] = id;
        points.push(k);
      }
    }
    interiors.push(reachesEdge ? [] : points);
  }
  const votes = interiors.map(() => 0);
  for (const [px, py] of strokes.flat()) {
    const col = Math.round(px - left), row = Math.round(py - top);
    if (col < 0 || col >= bw || row < 0 || row >= bh) continue;
    const id = labels[row * bw + col] - 1;
    if (interiors[id]?.length >= bw * bh * .035) votes[id]++;
  }
  const winner = votes.reduce((a, count, i) => count > (votes[a] || 0) ? i : a, -1);
  if (winner < 0) return null;
  const interior = new Uint8Array(wall.length);
  for (const p of interiors[winner]) interior[p] = 1;
  return { interior, radius };
}


export function dottedPatternMarks(pagePixels, rows, c, ratio, fullPage = false) {
  const limit = document.createElement('canvas');
  const starts = document.createElement('canvas');
  limit.width = starts.width = Math.round(c.w * 12);
  limit.height = starts.height = Math.round(c.h * 12 / ratio);
  // Bridge the printed dashes with a small margin for touch, and use only the coloured dots to start a stroke.
  const maskPattern = (lx, sx, row) => {
    const scaleX = limit.width / c.w, scaleY = limit.height / c.h;
    const x0 = Math.max(0, Math.ceil((row.x - c.x) * scaleX));
    const y0 = Math.max(0, Math.ceil((row.y - c.y) * scaleY));
    const x1 = Math.min(limit.width, Math.floor((row.x + row.w - c.x) * scaleX));
    const y1 = Math.min(limit.height, Math.floor((row.y + row.h - c.y) * scaleY));
    const radius = Math.max(5, Math.round(limit.width * .009)), startRadius = 2;
    lx.beginPath();
    sx.beginPath();
    for (let y = y0; y < y1; y++) {
      const py = Math.floor((c.y + (y + .5) / scaleY) * pagePixels.h / 100);
      for (let x = x0; x < x1; x++) {
        const px = Math.floor((c.x + (x + .5) / scaleX) * pagePixels.w / 100);
        const offset = (py * pagePixels.w + px) * 4;
        const r = pagePixels.data[offset], g = pagePixels.data[offset + 1], b = pagePixels.data[offset + 2];
        const high = Math.max(r, g, b), low = Math.min(r, g, b);
        const marker = high - low > 75 && low < 145;
        if (!marker && (high > 205 || high - low > 35)) continue;
        lx.moveTo(x + radius, y);
        lx.arc(x, y, radius, 0, Math.PI * 2);
        if (marker) {
          sx.moveTo(x + startRadius, y);
          sx.arc(x, y, startRadius, 0, Math.PI * 2);
        }
      }
    }
    lx.fill();
    sx.fill();
  };
  const ink = limit.getContext('2d'), startDots = starts.getContext('2d');
  for (const row of rows) maskPattern(ink, startDots, row);
  const { width: bw, height: bh } = limit;
  const pixels = limit.getContext('2d').getImageData(0, 0, bw, bh).data;
  const markers = starts.getContext('2d').getImageData(0, 0, bw, bh).data;
  // Assign each joined dash to its nearest printed start along the ink. Adjacent shapes sometimes
  // touch after the dashes are joined, but each printed dot still gets its own target.
  const markerWall = new Uint8Array(bw * bh);
  const owner = new Int16Array(bw * bh);
  const queue = new Int32Array(bw * bh);
  for (let i = 0; i < markerWall.length; i++) markerWall[i] = markers[i * 4 + 3] < 128;
  const groups = [];
  let head = 0, tail = 0;
  for (let i = 0; i < markerWall.length; i++) {
    if (markerWall[i]) continue;
    const group = { sx: 0, sy: 0, count: 0, points: [] };
    groups.push(group);
    const stack = [i];
    markerWall[i] = 1;
    while (stack.length) {
      const k = stack.pop(), x = k % bw;
      for (const j of [x > 0 ? k - 1 : -1, x < bw - 1 ? k + 1 : -1, k - bw, k + bw]) {
        if (j < 0 || j >= markerWall.length || markerWall[j]) continue;
        markerWall[j] = 1;
        stack.push(j);
      }
      if (pixels[k * 4 + 3] < 128) continue;
      owner[k] = groups.length;
      queue[tail++] = k;
      group.sx += k % bw;
      group.sy += Math.floor(k / bw);
      group.count++;
    }
  }
  while (head < tail) {
    const i = queue[head++], x = i % bw;
    const id = owner[i];
    groups[id - 1].points.push(i);
    for (const k of [x > 0 ? i - 1 : -1, x < bw - 1 ? i + 1 : -1, i - bw, i + bw]) {
      if (k < 0 || k >= owner.length || owner[k] || pixels[k * 4 + 3] < 128) continue;
      owner[k] = id;
      queue[tail++] = k;
    }
  }
  const marks = [];
  for (const { sx, sy, count, points } of groups) {
    let left = bw, top = bh, right = 0, bottom = 0;
    for (const i of points) {
      const x = i % bw, y = Math.floor(i / bw);
      left = Math.min(left, x); top = Math.min(top, y);
      right = Math.max(right, x); bottom = Math.max(bottom, y);
    }
    if (!count || points.length < 120) continue;
    const width = right - left + 1, height = bottom - top + 1;
    const mask = document.createElement('canvas');
    mask.width = width; mask.height = height;
    const ctx = mask.getContext('2d'), rgba = ctx.createImageData(width, height);
    for (const i of points) rgba.data[((Math.floor(i / bw) - top) * width + i % bw - left) * 4 + 3] = 255;
    ctx.putImageData(rgba, 0, 0);
    const box = [left / bw * 100, top / bh * 100, width / bw * 100, height / bh * 100];
    marks.push({ glyph: 'ur', box, start: [sx / count / bw * 100, sy / count / bh * 100],
      lineWidth: Math.max(3, bw * .004), ink: { src: mask.toDataURL(), box } });
  }
  marks.sort((a, b) => Math.floor(a.start[1] / 7) - Math.floor(b.start[1] / 7) || b.start[0] - a.start[0]);
  if (fullPage) for (const mark of marks) {
    const [x, y, w, h] = mark.box;
    mark.box = mark.ink.box = [c.x + x * c.w / 100, c.y + y * c.h / 100, w * c.w / 100, h * c.h / 100];
    mark.start = [c.x + mark.start[0] * c.w / 100, c.y + mark.start[1] * c.h / 100];
  }
  return marks;
}

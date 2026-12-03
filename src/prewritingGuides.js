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

export function prewritingMarks(bookId, page, crop = { x: 0, y: 0, w: 100, h: 100 }) {
  if (bookId !== 'maxford-global-qaida-3-maths' || !patterns[page]) return [];
  const onSheet = ([x, y]) => [
    (x / modelWidth * 100 - crop.x) / crop.w * 100,
    (y / modelHeight * 100 - crop.y) / crop.h * 100
  ];
  const boxOf = (x, y, w, h) => [...onSheet([x, y]), w / modelWidth * 10000 / crop.w, h / modelHeight * 10000 / crop.h];
  return patterns[page].map(points => {
    const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
    const x = Math.min(...xs) - 6, y = Math.min(...ys) - 6;
    const w = Math.max(...xs) - x + 6, h = Math.max(...ys) - y + 6;
    const path = points.map(([px, py], i) =>
      (i ? 'L' : 'M') + ((px - x) / w).toFixed(4) + ' ' + ((py - y) / h).toFixed(4)).join('');
    const line = points.map(([px, py]) => `${px - x},${py - y}`).join(' ');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${Math.ceil(w)}" height="${Math.ceil(h)}" viewBox="0 0 ${w} ${h}"><polyline points="${line}" fill="none" stroke="black" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const box = boxOf(x, y, w, h);
    return { glyph: 'line', pen: path, box, start: onSheet(points[0]), traceColour: '#222222',
      ink: { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, box } };
  });
}

export function dottedWorkbookExercise(bookId, page, question) {
  return bookId === 'maxford-global-qaida-3-maths' && page >= 10 && question?.kind === 'write' &&
    /^(?:Count.*trace|Trace(?: and write| each number| the (?:circles|squares|rectangles|triangles)))/i.test(question.title);
}

export function dottedWorkbookMarks(pixels, lines, crop = { x: 0, y: 0, w: 100, h: 100 }, title = '') {
  const marks = [], blanks = [];
  const shape = /^Trace the (?:circles|squares|rectangles|triangles)/i.test(title);
  const inset = shape ? -.3 : .72;
  const traceThenWrite = /^Count, trace and write the number./i.test(title);
  const onSheet = (x, y) => [(x / pixels.w * 100 - crop.x) / crop.w * 100, (y / pixels.h * 100 - crop.y) / crop.h * 100];
  for (const [index, cell] of lines.entries()) {
    if (traceThenWrite && index > 0) {
      blanks.push(cell);
      continue;
    }
    const x0 = Math.ceil((cell.x + inset) * pixels.w / 100), x1 = Math.floor((cell.x + cell.w - inset) * pixels.w / 100);
    const y0 = Math.ceil((cell.y + inset) * pixels.h / 100), y1 = Math.floor((cell.y + cell.h - inset) * pixels.h / 100);
    const dots = [], starts = [];
    let left = x1, right = x0, top = y1, bottom = y0;
    for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
      const i = (y * pixels.w + x) * 4;
      const r = pixels.data[i], g = pixels.data[i + 1], b = pixels.data[i + 2];
      if (r > 135 && r - g > 65 && (shape || r - b > 38)) starts.push([x, y]);
      if (Math.max(r, g, b) > (shape ? 220 : 198) || Math.max(r, g, b) - Math.min(r, g, b) > 26) continue;
      dots.push([x, y]);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
    if (dots.length < 12 || Math.max(right - left, bottom - top) < 12) {
      blanks.push(cell);
      continue;
    }
    const candidates = starts.filter(([x, y]) => x >= left - 12 && x <= right + 12 && y >= top - 12 && y <= bottom + 12);
    let first;
    if (candidates.length) {
      const [x, y] = candidates.reduce((a, b) => b[0] + b[1] * .35 < a[0] + a[1] * .35 ? b : a);
      const cluster = candidates.filter(p => Math.hypot(p[0] - x, p[1] - y) < 8);
      first = cluster.reduce(([sx, sy], p) => [sx + p[0] / cluster.length, sy + p[1] / cluster.length], [0, 0]);
    } else {
      first = dots.reduce((a, b) => b[1] < a[1] ? b : a);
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
    const radius = Math.max(4, Math.min(9, (bottom - top) * .065));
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
    marks.push({ glyph: outline ? 'line' : 'ur', pen, box, start: onSheet(...first), traceColour: '#222222',
      ink: { src: canvas.toDataURL(), box } });
  }
  return { marks, blanks };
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

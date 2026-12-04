const bookId = 'maxford-global-qaida-3-urdu';
const fullPage = { x: 0, y: 0, w: 100, h: 100 };
const letterParts = {
  3: [1, 2, 2, 4, 3, 2, 4],
  4: [2, 4, 1, 2, 1, 2, 2],
  5: [1, 2, 2, 4, 1, 4, 1],
  6: [2, 1, 2, 1, 2, 2, 3, 1],
  7: [2, 1, 1, 2, 1, 1, 1, 2],
};

// Centre lines read from the publisher's white guides on the five raised-letter pages.
// Each M starts a separate printed stroke. Letter dots retain their own targets.
const raised = {
  3: [
    'M404 126 L404 150 404 174 401 196',
    'M195 143 L193 163 193 185 191 205', 'M222 100 L214 109 204 115 197 116 187 113 177 125',
    'M447 314 L440 325 424 332 405 335 377 335 363 331 360 324 361 315', 'M398 358 l0 1',
    'M234 314 L225 325 211 331 191 336 165 336 152 333 148 326 149 314', 'M179 358 l0 1', 'M196 358 l0 1', 'M188 377 l0 1',
    'M437 538 L429 547 416 554 395 558 370 558 354 555 350 550 350 539', 'M400 526 l0 1', 'M381 526 l0 1',
    'M294 537 L289 545 278 552 259 557 226 561 212 558 207 553 207 539', 'M250 505 L248 518 245 526 240 532 253 528 258 523 255 519 249 523 244 529',
    'M149 537 L142 547 130 554 113 559 91 561 72 559 64 555 63 539', 'M99 511 l0 1', 'M93 526 l0 1', 'M106 526 l0 1',
  ],
  4: [
    'M877 125 L884 118 905 117 894 128 883 144 876 164 877 180 883 195 896 203 909 201 926 192 939 173', 'M911 155 l0 1',
    'M670 124 L678 117 698 116 684 131 674 148 669 165 669 180 674 193 686 200 701 200 715 191 728 171', 'M694 152 l0 1', 'M714 150 l0 1', 'M705 171 l0 1',
    'M882 289 L890 282 913 282 898 298 888 314 882 331 881 349 886 361 896 369 910 369 925 362 941 343',
    'M669 306 L679 299 697 298 683 315 672 334 668 354 672 369 680 378 694 380 711 373 725 357', 'M687 271 l0 1',
    'M936 491 L944 496 948 506 946 518 936 531 915 543',
    'M792 506 L799 513 799 525 789 536 773 544', 'M795 454 L794 470 791 479 783 484 795 481 803 475 802 470 797 471 791 478',
    'M649 502 L657 509 660 520 657 531 646 540 627 545', 'M653 468 l0 1',
  ],
  5: [
    'M1436 149 L1432 166 1427 182 1418 198 1405 208 1385 215',
    'M1218 166 L1214 184 1209 200 1199 212 1176 220', 'M1210 103 L1208 126 1204 138 1196 144 1209 142 1221 135 1222 128 1218 125 1212 127 1203 140',
    'M1426 330 L1422 348 1415 365 1403 377 1382 386', 'M1420 297 l0 1',
    'M1218 332 L1214 351 1208 365 1199 376 1173 386', 'M1210 277 l0 1', 'M1196 307 l0 1', 'M1222 306 l0 1',
    'M1407 436 L1401 443 1395 443 1393 446 1386 447 1385 461 1382 479 1375 493 1362 505 1349 507 1339 501 1335 489 1339 465',
    'M1260 453 L1255 459 1249 458 1245 463 1239 461 1238 478 1232 497 1223 510 1210 516 1200 514 1193 506 1192 494 1196 477', 'M1247 423 l0 1', 'M1237 436 l0 1', 'M1254 437 l0 1',
    'M1123 437 L1117 443 1110 449 1103 453 1096 452 1096 469 1091 485 1082 498 1069 505 1057 503 1049 494 1048 481 1052 469',
  ],
  6: [
    'M413 784 L418 790 430 786 443 776 443 770 438 769 427 778 414 795 412 813 407 831 399 843 385 853 372 854 361 848 356 837 357 822 362 808', 'M423 749 l0 1',
    'M204 748 L198 770 199 792 197 812 191 833 174 854 192 853 213 847 229 834 233 824 228 816 218 815 206 821 195 834 177 852',
    'M424 904 L420 923 420 941 417 959 407 975 398 983 416 982 433 975 444 965 444 956 437 952 425 956 413 968 402 981', 'M446 922 l0 1',
    'M276 903 L270 909 263 918 266 923 273 922 287 914 273 929 260 948 255 963 255 973 261 983 273 987 285 983 298 973 308 955',
    'M140 921 L134 926 127 934 129 939 137 938 147 932 134 947 123 966 119 982 123 992 133 998 144 996 155 989 168 968', 'M136 905 l0 1',
    'M441 1159 L439 1166 435 1171 440 1174 447 1173 447 1180 442 1190 429 1196 411 1199 383 1198 371 1194 371 1179', 'M443 1137 l0 1',
    'M291 1134 L287 1140 287 1147 295 1150 299 1145 299 1157 294 1171 284 1189 270 1199 258 1199 249 1191 246 1180 250 1156', 'M274 1111 l0 1', 'M293 1111 l0 1',
    'M162 1109 L154 1118 140 1128 131 1138 127 1148 127 1173 123 1185 113 1193 97 1198 74 1198 62 1195 62 1179',
  ],
  7: [
    'M955 759 L944 770 930 780 921 791 919 810 918 830 909 841 892 846 868 847 856 844 853 829', 'M950 749 L942 757 930 766 923 774',
    'M726 749 L726 779 728 803 724 821 714 837 700 850 688 855 677 851 671 840 670 826 675 806',
    'M867 900 L873 905 871 911 863 914 852 917 842 924 836 936 834 952 834 996',
    'M755 899 L754 921 754 938 749 950 741 961 726 970 713 972 701 969 695 958 694 944 699 919', 'M724 929 l0 1',
    'M577 904 L572 912 568 923 571 929 579 932 585 928 587 918 583 907 578 904 585 909 591 924 587 942 578 955 566 965 550 973',
    'M931 1074 L938 1074 946 1078 950 1087 948 1100 941 1114 933 1121 926 1119 924 1111 927 1098 931 1082',
    'M794 1073 L786 1071 777 1077 770 1086 769 1094 777 1100 787 1099 802 1087 789 1100 775 1112 762 1124',
    'M616 1062 L610 1068 606 1076 609 1084 613 1088 608 1098 601 1104 593 1104 589 1098 589 1088 591 1078', 'M573 1099 L568 1106 558 1113 557 1117 575 1121 604 1119',
  ],
};

export function urduTracingExercise(id, page, question) {
  return id === bookId && question?.kind === 'write' &&
    (Boolean(raised[page]) || (!question.trace && question.title.includes('پنسل پھیریں')));
}

export function strokeMark(points, crop, offsetX = 0, offsetY = 0, weight = 5) {
    const xs = points.map(([x]) => x), ys = points.map(([, y]) => y);
    const x = Math.min(...xs) - 6, y = Math.min(...ys) - 6;
    const w = Math.max(...xs) - x + 6, h = Math.max(...ys) - y + 6;
    const onSheet = ([px, py]) => [((px - offsetX) / 5 - crop.x) * 100 / crop.w, ((py - offsetY) / 6.4 - crop.y) * 100 / crop.h];
    const box = [...onSheet([x, y]), w * 20 / crop.w, h * 15.625 / crop.h];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><polyline points="${points.map(([px, py]) => `${px - x},${py - y}`).join(' ')}" fill="none" stroke="black" stroke-width="${weight}" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
    const pen = points.map(([px, py], i) => `${i ? 'L' : 'M'}${(px - x) / w} ${(py - y) / h}`).join(' ');
    return { glyph: 'line', pen, box, start: onSheet(points[0]), lineWidth: 8, traceColour: '#222222',
      orderedTrace: true, ink: { src: `data:image/svg+xml,${encodeURIComponent(svg)}`, box } };
}

export function raisedUrduMarks(id, page, crop = fullPage) {
  if (id !== bookId || !raised[page]) return [];
  const offsetX = (page - 3) % 3 * 500;
  const offsetY = Math.floor((page - 3) / 3) * 640;
  const strokes = raised[page].map(path => {
    const points = path.match(/-?\d+ -?\d+/g).map(pair => pair.split(' ').map(Number));
    if (path.includes(' l')) points[1] = points[0].map((v, i) => v + points[1][i]);
    return strokeMark(points, crop, offsetX, offsetY);
  });
  let index = 0;
  return letterParts[page].flatMap((count, letterGroup) => {
    const parts = strokes.slice(index, index + count).map(mark => ({ ...mark, letterGroup }));
    index += count;
    return parts;
  });
}

export function urduPatternMarks(id, page, crop = fullPage) {
  if (id !== bookId || (page !== 9 && page !== 10)) return [];
  const row = (xs, y, shape) => xs.slice().reverse().map(x => shape.map(([dx, dy]) => [x + dx, y + dy]));
  const straight = [[0, 0], [-1, 12], [-1, 25], [-3, 42]];
  const wave = [[0, 0], [-6, 6], [-12, 10], [-19, 11], [-27, 8], [-34, 7], [-42, 11], [-50, 19]];
  const bowl = [[0, 0], [-1, 7], [-6, 12], [-15, 16], [-26, 18], [-40, 19], [-50, 18], [-55, 15], [-57, 8], [-57, 3]];
  const hook = [[0, 0], [-8, 9], [-15, 20], [-19, 33], [-18, 45], [-13, 52], [-6, 55], [2, 54], [9, 50], [15, 42], [22, 29]];
  const twinCurve = [[0, 0], [-3, 11], [-9, 21], [-16, 26], [-22, 25], [-27, 20], [-31, 29], [-39, 36], [-46, 38], [-53, 35], [-58, 25]];
  const oval = [[0, 0], [8, -10], [18, -17], [30, -18], [39, -15], [41, -9], [36, -3], [26, 2], [14, 5], [0, 5], [-9, 1], [-14, -4]];
  const circle = Array.from({ length: 29 }, (_, i) => {
    const a = -2.4 + i * 2 * Math.PI / 28;
    return [12 + 17 * Math.cos(a), 12 + 19 * Math.sin(a)];
  });
  circle[0] = [0, 0];
  const zigzag = [[0, 0], [-11, 18], [15, 18], [-12, 41]];
  const curl = [[0, 0], [-8, 4], [-14, 11], [-15, 17], [-11, 21], [-5, 22], [-4, 29], [-8, 38], [-16, 43], [-24, 44], [-31, 39], [-33, 30], [-31, 19], [-27, 8]];
  const tail = [[0, 0], [-4, 6], [-12, 9], [-19, 11], [-22, 15], [-20, 19], [-11, 21], [5, 21], [21, 20], [34, 18]];
  const paths = page === 9 ? [
    ...[113, 170].flatMap(y => row([61, 103, 145, 187, 229, 270, 312, 354, 396, 438], y, straight)),
    ...[252, 305].flatMap(y => row([105, 172, 239, 306, 373, 440], y, wave)),
    ...[365, 418].flatMap(y => row([112, 178, 244, 309, 374, 440], y, bowl)),
    ...row([119, 219, 318, 417], 479, hook),
    ...row([79, 178, 277, 377], 523, hook.map(([x, y]) => [x * .9, y * .93])),
  ] : [
    ...[110, 167].flatMap(y => row([117, 198, 279, 360, 441], y, twinCurve)),
    ...[259, 312].flatMap(y => row([72, 155, 237, 320, 401], y, oval)),
    ...row([76, 159, 241, 324, 407], 360, circle),
    ...row([83, 166, 248, 331, 414], 406, zigzag),
    ...row([102, 185, 268, 350, 433], 482, curl),
    ...row([80, 163, 246, 329, 411], 549, tail),
  ];
  return paths.map(points => strokeMark(points, crop, 0, 0, 3));
}

export function urduLetterWorkbookMarks(id, page, crop = fullPage) {
  if (id !== bookId || ![21, 22, 28, 29].includes(page)) return [];
  const ta = page >= 28;
  const columns = [112, 196, 280, 364, 448];
  const rows = page === 21 || page === 28
    ? [[124, columns.slice(0, 2)], [205, columns], [286, columns],
      ...[367, 447, 527].map(y => [y, columns.slice(3)])]
    : [129, 209, 289, 369].map(y => [y, columns]);
  const copies = rows.flatMap(([y, xs]) => xs.slice().reverse().map(x => [x, y]));
  const practice = copies.flatMap(([x, y], letterGroup) => {
    const curve = [[0, 0], [-2, 5], [-6, 9], [-13, 12], [-22, 14], [-34, 15],
      [-47, 15], [-55, 14], [-59, 11], [-61, 7], [-61, 0]];
    const body = strokeMark(curve.map(([dx, dy]) => [x + dx, y + dy]), crop, 0, 0, 3.2);
    const dotY = ta ? y + 2 : y + 27;
    const dots = (ta ? [x - 28, x - 34] : [x - 34]).map(dotX =>
      strokeMark([[dotX, dotY], [dotX, dotY + .5]], crop, 0, 0, 3.3));
    return [body, ...dots].map(mark => ({ ...mark, letterGroup }));
  });
  if (page !== 28) return practice;

  const model = [
    [ [[318, 99], [313, 106], [305, 111], [294, 115], [277, 119], [258, 120], [240, 118], [231, 115], [231, 107], [232, 97]],
      [228, 94, 93, 34], 'M232 96 C231 106 234 109 247 110 C274 114 304 110 316 98 Q320 92 320 97 C316 110 304 119 289 123 C274 128 247 129 235 125 Q225 122 228 106 Z' ],
    [ [[283, 87], [283, 88]], [273, 77, 20, 22], 'M282 78 L292 85 L284 98 L273 90 Z' ],
    [ [[263, 87], [263, 88]], [253, 77, 22, 22], 'M263 78 L274 86 L265 98 L254 89 Z' ],
  ].map(([points, [x, y, w, h], path]) => {
    const mark = strokeMark(points, crop);
    const box = [(x / 5 - crop.x) * 100 / crop.w, (y / 6.4 - crop.y) * 100 / crop.h,
      w * 20 / crop.w, h * 15.625 / crop.h];
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${x} ${y} ${w} ${h}"><path d="${path}"/></svg>`;
    return { ...mark, letterGroup: copies.length, fill: { box, src: `data:image/svg+xml,${encodeURIComponent(svg)}` } };
  });
  return [...model, ...practice];
}

export function urduWorkbookMarks(pixels, rows, crop = fullPage) {
  const { w, h, data } = pixels;
  const marks = [];
  for (const row of rows) {
    const columns = [];
    for (let y = Math.ceil(row.y * h / 100); y < (row.y + row.h) * h / 100; y++) {
      const line = [];
      for (let x = Math.ceil(row.x * w / 100); x < (row.x + row.w) * w / 100; x++) {
        const i = (y * w + x) * 4;
        const hi = Math.max(data[i], data[i + 1], data[i + 2]);
        const lo = Math.min(data[i], data[i + 1], data[i + 2]);
        if (hi < 185 || (lo < 120 && hi - lo > 65)) line.push([x, y, hi - lo > 65]);
      }
      // A printed ruling runs across the row. Dotted letter strokes leave gaps.
      if (line.length > row.w * w / 100 * .46) continue;
      for (const point of line) (columns[point[0]] ||= []).push(point);
    }
    const groups = [];
    let last = -Infinity;
    columns.forEach((points, x) => {
      if (x - last > w * .015) groups.push([]);
      groups.at(-1).push(...points);
      last = x;
    });
    for (const points of groups.reverse()) {
      const ys = points.map(p => p[1]);
      const top = Math.min(...ys), bottom = Math.max(...ys);
      if (bottom - top < h * .018) continue; // Blank writing rows contain only isolated position dots.
      const xs = points.map(p => p[0]);
      const pad = Math.ceil(w * .006);
      const x = Math.min(...xs) - pad, y = top - pad;
      const width = Math.max(...xs) - x + pad, height = bottom - y + pad;
      const printed = points.filter(p => p[2]);
      const first = (printed.length ? printed : points).reduce((a, b) => {
        const rank = p => p[1] - p[0] * .25;
        return rank(a) < rank(b) ? a : b;
      });
      const cluster = points.filter(p => Math.hypot(p[0] - first[0], p[1] - first[1]) <= w * .004);
      const start = [0, 1].map(axis => cluster.reduce((sum, p) => sum + p[axis], 0) / cluster.length);
      const onSheet = ([px, py]) => [(px / w * 100 - crop.x) * 100 / crop.w, (py / h * 100 - crop.y) * 100 / crop.h];
      const box = [...onSheet([x, y]), width / w * 10000 / crop.w, height / h * 10000 / crop.h];
      const mask = document.createElement('canvas');
      mask.width = width;
      mask.height = height;
      const ctx = mask.getContext('2d');
      const radius = Math.max(2, w * .0024);
      ctx.beginPath();
      for (const [px, py] of points) {
        ctx.moveTo(px - x + radius, py - y);
        ctx.arc(px - x, py - y, radius, 0, 2 * Math.PI);
      }
      ctx.fill();
      marks.push({ glyph: 'ur', start: onSheet(start), box, lineWidth: 6, ink: { src: mask.toDataURL(), box } });
    }
  }
  return marks;
}

// Trace against the centre line and paint with the separate silhouette of the printed letter.
export function raisedUrduFills(pixels, marks, crop = fullPage) {
  const { w, h, data } = pixels;
  const labels = new Int32Array(w * h);
  for (let p = 0; p < labels.length; p++) {
    const i = p * 4;
    const high = Math.max(data[i], data[i + 1], data[i + 2]);
    const low = Math.min(data[i], data[i + 1], data[i + 2]);
    if (high - low >= 72 && low < 155) labels[p] = -1;
  }

  const components = new Map();
  const componentAt = seed => {
    if (labels[seed] >= 0) return labels[seed];
    const id = components.size + 1;
    const points = [seed];
    labels[seed] = id;
    let left = w, top = h, right = 0, bottom = 0;
    for (let i = 0; i < points.length; i++) {
      const p = points[i], x = p % w, y = Math.floor(p / w);
      left = Math.min(left, x); right = Math.max(right, x);
      top = Math.min(top, y); bottom = Math.max(bottom, y);
      for (const k of [x ? p - 1 : -1, x + 1 < w ? p + 1 : -1, p - w, p + w]) {
        if (labels[k] !== -1) continue;
        labels[k] = id;
        points.push(k);
      }
    }
    components.set(id, { points, left, top, right, bottom });
    return id;
  };

  const componentFor = mark => {
    const [x, y, bw, bh] = mark.box;
    const votes = new Map();
    for (const [, u, v] of mark.pen.matchAll(/[ML]([\d.]+) ([\d.]+)/g)) {
      const px = Math.round((crop.x + (x + Number(u) * bw) * crop.w / 100) * w / 100);
      const py = Math.round((crop.y + (y + Number(v) * bh) * crop.h / 100) * h / 100);
      const radius = Math.ceil(w * .005);
      for (let dy = -radius; dy <= radius; dy++) for (let dx = -radius; dx <= radius; dx++) {
        const id = componentAt((py + dy) * w + px + dx);
        if (id) votes.set(id, (votes.get(id) || 0) + 1);
      }
    }
    return [...votes].sort((a, b) => b[1] - a[1]).find(([candidate]) => {
      const part = components.get(candidate);
      const width = (part.right - part.left + 1) * 10000 / (w * crop.w);
      const height = (part.bottom - part.top + 1) * 10000 / (h * crop.h);
      // Adjacent dots in some letters touch in the printed artwork.
      const margin = bw * crop.w / 100 < 3 && bh * crop.h / 100 < 3 ? 10 : 6;
      return width <= bw + margin * 100 / crop.w && height <= bh + margin * 100 / crop.h;
    })?.[0];
  };
  const ids = marks.map(componentFor);
  const starts = marks.map(({ start: [x, y] }) => [
    (crop.x + x * crop.w / 100) * w / 100, (crop.y + y * crop.h / 100) * h / 100
  ]);
  return marks.map((mark, index) => {
    const id = ids[index];
    if (!id) return mark;
    const { points, left, top, right, bottom } = components.get(id);
    const related = ids.flatMap((other, i) => other === id ? [i] : []);
    const width = right - left + 1, height = bottom - top + 1;
    const mask = document.createElement('canvas');
    mask.width = width;
    mask.height = height;
    const ctx = mask.getContext('2d');
    const rgba = ctx.createImageData(width, height);
    for (const p of points) {
      const x = p % w, y = Math.floor(p / w);
      const distance = i => (x - starts[i][0]) ** 2 + (y - starts[i][1]) ** 2;
      const owner = related.reduce((a, b) => distance(a) <= distance(b) ? a : b);
      if (owner === index) rgba.data[((y - top) * width + x - left) * 4 + 3] = 255;
    }
    // Close the small gaps from the white dashed guide without filling the letter's larger counters.
    const gap = Math.ceil(w * .008);
    for (let row = 0; row < height; row++) {
      let last = -Infinity;
      for (let col = 0; col < width; col++) {
        if (!rgba.data[(row * width + col) * 4 + 3]) continue;
        if (col - last <= gap) {
          for (let between = last + 1; between < col; between++) rgba.data[(row * width + between) * 4 + 3] = 255;
        }
        last = col;
      }
    }
    ctx.putImageData(rgba, 0, 0);
    const box = [(left / w * 100 - crop.x) * 100 / crop.w, (top / h * 100 - crop.y) * 100 / crop.h,
      width / w * 10000 / crop.w, height / h * 10000 / crop.h];
    return { ...mark, fill: { src: mask.toDataURL(), box } };
  });
}

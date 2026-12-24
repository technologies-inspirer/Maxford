"""Find the printed checklists of the practice pages and write books/checklists.js.

A checklist is two columns of small white answer boxes on a yellow panel (Yes / No, or جی ہاں / جی نہیں), one
row per statement, and in the Urdu books a row of five stars for the teacher's rating under them. The reader
turns each into a question the child (or teacher) ticks (app.js openQuestion, kind 'tick').

Run from the repository root:  python tools/find_checklists.py
"""
import json
from pathlib import Path
import cv2
import numpy as np

ROOT = Path(__file__).resolve().parents[1]
# book id: True for an Urdu (right-to-left) book, for example {'maxford-english-3': False, 'maxford-urdu-3': True}
# The 3+ books are left as they are; only English 3+ is listed, so that its checklists stay in the file.
BOOKS = {
    'maxford-global-qaida-3-english': False,
    'maxford-global-qaida-4-english': False, 'maxford-global-qaida-4-maths': False, 'maxford-global-qaida-4-urdu': True,
    'maxford-global-qaida-5-english': False, 'maxford-global-qaida-5-maths': False, 'maxford-global-qaida-5-urdu': True,
}

def white_parts(im, y_from):
    """White components (boxes, stars) below y_from (% of the page): [x, y, w, h] in % of the page."""
    h, w = im.shape[:2]
    white = (im.min(axis=2) > 236).astype(np.uint8)
    white[:int(y_from / 100 * h)] = 0
    n, _, stats, _ = cv2.connectedComponentsWithStats(white, connectivity=4)
    return [[x / w * 100, y / h * 100, bw / w * 100, bh / h * 100] for x, y, bw, bh, _ in stats[1:]]

def yellowish(im, r, blue_limit=200, below=False):
    """True when the ring round a box is the checklist's yellow panel."""
    h, w = im.shape[:2]
    x0, y0, x1, y1 = [int(v) for v in (r[0] / 100 * w - 6, r[1] / 100 * h - 6, (r[0] + r[2]) / 100 * w + 6, (r[1] + r[3]) / 100 * h + 6)]
    # Maxford's first answer row touches its green/red headings; inspect below the box there.
    if below:
        y0 = int((r[1] + r[3]) / 100 * h)
    ring = im[max(0, y0):y1, max(0, x0):x1].reshape(-1, 3).astype(int)
    b, g, rr = ring[:, 0], ring[:, 1], ring[:, 2]
    return ((rr > 220) & (g > 190) & (b < blue_limit)).mean() > .25

def panel(im):
    """The checklist's yellow panel, which reaches the foot of the page: [x, y, w, h] in % of the page, or None.
    Some pages fill it pale yellow, others only draw a yellow border round white, so take the whole shape, not
    the colour by a box. The end-of-book checklist fills a page on its own, so the panel may start high up; the
    yellow banner across the head of an ordinary page is ruled out because it does not reach down the page."""
    h, w = im.shape[:2]
    b, g, r = im[:, :, 0].astype(int), im[:, :, 1].astype(int), im[:, :, 2].astype(int)
    yellow = ((r > 215) & (g > 175) & (b < 205)).astype(np.uint8)
    yellow[:int(.05 * h)] = 0
    yellow = cv2.morphologyEx(yellow, cv2.MORPH_CLOSE, np.ones((9, 9), np.uint8))
    n, _, stats, _ = cv2.connectedComponentsWithStats(yellow, 8)
    wide = [s for s in stats[1:] if s[2] > .6 * w and s[3] > .05 * h and s[1] + s[3] > .78 * h]
    if not wide:
        return None
    x, y, bw, bh, _ = max(wide, key=lambda s: s[2] * s[3])
    return [x / w * 100, y / h * 100, bw / w * 100, bh / h * 100]

def find(book, page, urdu):
    im = cv2.imread(str(ROOT / f'books/{book}/p{page:03}.jpg'))
    if im is None:
        return None
    maxford = book.startswith('maxford-global-qaida-')
    # Maxford has smaller boxes on a paler yellow panel. Keep the other editions' thresholds unchanged.
    if maxford:
        p = panel(im)
        if not p:
            return None
        # look from the top of the panel, so that a checklist filling a whole page keeps all of its rows
        parts = white_parts(im, max(0, p[1] - 3))
        # the first answer row rides up onto the green/red headings, so allow a little above the panel
        inside = lambda r: (p[0] - 1 <= r[0] and r[0] + r[2] <= p[0] + p[2] + 1
                            and p[1] - 2.5 <= r[1] and r[1] + r[3] <= p[1] + p[3] + 1)
        # the English and Maths pages print small boxes; the Urdu ones are half as wide again and taller
        boxes = [r for r in parts if 2 < r[2] < 5.2 and 1.3 < r[3] < 3.1 and inside(r)]
    else:
        parts = white_parts(im, 60)
        boxes = [r for r in parts if 3.5 < r[2] < 11 and 1.6 < r[3] < 4.5 and yellowish(im, r)]
    if len(boxes) < 8:
        return None
    # two columns of boxes, rows paired by height
    xs = sorted({round(b[0]) for b in boxes})
    cols = []
    for b in sorted(boxes, key=lambda b: b[0]):
        for c in cols:
            if abs(c[0][0] - b[0]) < 2.5:
                c.append(b); break
        else:
            cols.append([b])
    cols = [sorted(c, key=lambda b: b[1]) for c in cols if len(c) >= 4]
    if len(cols) != 2:
        return None
    left, right = sorted(cols, key=lambda c: c[0][0])
    rows = []
    for a in left:
        b = min(right, key=lambda b: abs(b[1] - a[1]))
        if abs(b[1] - a[1]) < 1.2:
            rows.append((a, b))
    if len(rows) < 4:
        return None
    # Yes / No: English has Yes then No left to right; Urdu has جی نہیں (no) left of جی ہاں (yes)
    yes_no = [{'yes': [round(v, 2) for v in (b if urdu else a)], 'no': [round(v, 2) for v in (a if urdu else b)]} for a, b in rows]
    # only the paired answer boxes: a star of the teacher's rating can sit under a column and join it,
    # and counting it here would put the stars above the foot of the list and lose them
    bottom = max(r[1] + r[3] for pair in rows for r in pair)
    stars = []
    if urdu:
        stars = sorted([r for r in parts if 1.5 < r[2] < 4 and 1.2 < r[3] < 3.5 and bottom < r[1] < bottom + 6 and r[0] < 45],
                       key=lambda r: r[0])[:5]
        stars = [[round(v, 2) for v in s] for s in stars] if len(stars) == 5 else []
    top = min(r[1] for r in left + right)
    end = (max(s[1] + s[3] for s in stars) if stars else bottom) + 1.5
    heading = 3.8 if maxford else 5
    result = {'rows': yes_no, 'stars': stars, 'crop': [3, round(top - heading, 2), 94, round(end - top + heading, 2)]}
    if maxford:
        # Beside the banner, clear of the pictures above and the Yes/No headings on the right.
        result['button'] = {'x': 60, 'y': round(top - heading, 2)}
    return result

def main():
    out, count = {}, 0
    for book, urdu in BOOKS.items():
        meta = json.loads((ROOT / f'books/{book}/meta.json').read_text(encoding='utf-8')) if (ROOT / f'books/{book}/meta.json').exists() else None
        pages = meta['pages'] if meta else 100
        for page in range(1, pages + 1):
            found = find(book, page, urdu)
            if found:
                out.setdefault(book, {})[page] = found
                count += 1
    source = '// Generated by tools/find_checklists.py: the printed checklists of the practice pages.\n'
    source += 'window.BOOK_CHECKLISTS = ' + json.dumps(out, ensure_ascii=False, indent=1) + ';\n'
    (ROOT / 'books/checklists.js').write_text(source, encoding='utf-8')
    print(count, 'checklists:', {b: sorted(p) for b, p in out.items()})

if __name__ == '__main__':
    main()

"""Touch and hear: the pictures of each Maxford book and the word said when one is touched.

    python tools/say_words/make_say_words.py          # writes books/say-words-maxford.js

Each picture's box is its frame in the book's PDF (D:/pdf); a picture used again (the same image, same digest)
has one name. The names are in tools/say_words/all/<book>.names as "<n> <name>", where n counts the book's
distinct pictures in the order they first appear; they were given by looking at each picture (English names for
the English and Maths books, Urdu for the Urdu books). Unnamed pictures (QR codes, icons, page thumbnails,
grass strips) stay silent. Qaida 3+ English keeps its own list (made the same way earlier), carried over as it is.
English 5+ comes in three PDFs with two pages the app leaves out: all/5e-map.json maps each app page to them.
"""
import glob
import json
import os
import re
import sys

import pymupdf

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.join(HERE, '..', '..')
sys.path.insert(0, os.path.join(ROOT, 'tools'))
from import_pdf import blank  # noqa: E402

BOOKS = {'3-maths': 'QAIDA 3+ MATHS', '3-urdu': 'QAIDA 3+ URDU', '4-english': 'QAIDA 4+ ENGLISH', '4-maths': 'QAIDA 4+ MATHS',
         '4-urdu': 'QAIDA 4+ URDU', '5-maths': 'QAIDA 5+ MATHS', '5-english': '5+ English'}
OUT = os.path.join(ROOT, 'books', 'say-words-maxford.js')


def pdf_pages(book, key):
    pages = []
    for f in sorted(g for g in glob.glob('D:/pdf/*.pdf') if key.lower() in g.lower()):
        doc = pymupdf.open(f)
        pages += [p for p in doc if not blank(p)]
    if book == '5-english':
        order = json.load(open(os.path.join(HERE, 'all', '5e-map.json')))
        pages = [pages[k] for k in order]
    return pages


def pictures(pages):
    """[(app page, digest, box)] of every picture worth a touch (not tiny, not a whole background)."""
    out = []
    for i, pg in enumerate(pages, 1):
        W, H = pg.rect.width, pg.rect.height
        for im in pg.get_image_info(xrefs=True, hashes=True):
            x0, y0, x1, y1 = im['bbox']
            x0, x1 = max(0, x0 / W * 100), min(100, x1 / W * 100)
            y0, y1 = max(0, y0 / H * 100), min(100, y1 / H * 100)
            w, h = x1 - x0, y1 - y0
            if w < 4 or h < 3 or w > 55 or h > 50:
                continue
            key = im['digest'].hex() if im.get('digest') else f"x{im['xref']}"
            out.append((i, key, [round(x0, 2), round(y0, 2), round(w, 2), round(h, 2)]))
    return out


def overlap(a, b):
    ix = max(0, min(a[0] + a[2], b[0] + b[2]) - max(a[0], b[0]))
    iy = max(0, min(a[1] + a[3], b[1] + b[3]) - max(a[1], b[1]))
    return ix * iy / min(a[2] * a[3], b[2] * b[3])


def book_words(book, key):
    names = {}
    for line in open(os.path.join(HERE, 'all', f'{book}.names'), encoding='utf-8'):
        k, name = line.rstrip('\n').split(' ', 1)
        names[int(k)] = name
    index, pages = {}, {}
    for page, digest, box in pictures(pdf_pages(book, key)):
        n = index.setdefault(digest, len(index))
        name = names.get(n)
        if not name:
            continue
        items = pages.setdefault(page, [])
        for it in items:          # the same thing drawn twice in one place (a frame and its picture): one box
            if it['name'] == name and overlap(box, [it['x'], it['y'], it['w'], it['h']]) > .3:
                x0, y0 = min(it['x'], box[0]), min(it['y'], box[1])
                x1, y1 = max(it['x'] + it['w'], box[0] + box[2]), max(it['y'] + it['h'], box[1] + box[3])
                it.update(x=round(x0, 2), y=round(y0, 2), w=round(x1 - x0, 2), h=round(y1 - y0, 2))
                break
        else:
            items.append({'name': name, 'x': box[0], 'y': box[1], 'w': box[2], 'h': box[3]})
    return dict(sorted(pages.items()))


def main():
    text = open(OUT, encoding='utf-8').read()
    english3 = re.search(r"\['maxford-global-qaida-3-english'\] = (\{.*?\n\});", text, re.S).group(1)
    with open(OUT, 'w', encoding='utf-8', newline='\n') as f:
        f.write('// Touch and hear: the pictures of the Maxford books and their names, page by page (boxes in % of the page).\n')
        f.write("// Each box is the picture's own frame in the book's PDF; each name was given by looking at the picture.\n")
        f.write('// Made by tools/say_words/make_say_words.py (Qaida 3+ English was made the same way before it).\n')
        f.write('window.BOOK_SAY_WORDS = window.BOOK_SAY_WORDS || {};\n')
        f.write(f"window.BOOK_SAY_WORDS['maxford-global-qaida-3-english'] = {english3};\n")
        for book, key in BOOKS.items():
            pages = book_words(book, key)
            f.write(f"window.BOOK_SAY_WORDS['maxford-global-qaida-{book}'] = {{\n")
            f.write(',\n'.join(f' "{p}": [' + ', '.join(json.dumps(i, ensure_ascii=False) for i in v) + ']' for p, v in pages.items()))
            f.write('\n};\n')
            print(book, len(pages), 'pages', sum(len(v) for v in pages.values()), 'pictures')


if __name__ == '__main__':
    main()

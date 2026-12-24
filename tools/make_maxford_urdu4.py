"""The printed exercises of Maxford Global Qaida 4+ Urdu (آسان اردو قدم دوسرا) that are not writing: the
match and colour pages. The tracing and writing exercises stay in books/questions-maxford-urdu4.js, which
loads what this writes; the page checklists come from books/checklists.js.

Boxes are in % of the page, read off the printed page itself. Writes books/questions-maxford-urdu4-extra.js.

    py tools/make_maxford_urdu4.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'books/questions-maxford-urdu4-extra.js'

RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, PINK = (
    '#e63946', '#f4a261', '#f9c74f', '#43aa8b', '#4aa3df', '#7b5ea7', '#ff8fab')
MANY = [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, PINK]


def box(b):
    return {'x': b[0], 'y': b[1], 'w': b[2], 'h': b[3]}


def match(page, title, say, dots, crop, button):
    return {
        'type': 'question', 'kind': 'match', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]},
        'crop': box(crop),
        'dots': dots
    }


def colour(title, say, parts, crop, button):
    return {
        'type': 'question', 'kind': 'colour', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]},
        'crop': box(crop),
        'parts': [{'part': name, 'box': box(b), 'colours': colours} for name, b, colours in parts]
    }


questions = {}

# ---------------------------------------------------------------------------
# "درست اُلٹ الفاظ کو آپس میں ملائیں۔" — four picture cards with a printed dot beside each, the same four
# places on every one of these pages. The word on the top right goes with the one on the bottom left, and the
# top left with the bottom right, as the book prints them.
OPPOSITE_DOTS = {'tr': (60.85, 21.62), 'tl': (39.15, 21.62), 'br': (60.85, 40.96), 'bl': (39.15, 40.96)}
# page: (top right, bottom left), (top left, bottom right)
OPPOSITES = {
    28: (('بند', 'کھلا'), ('گرم', 'ٹھنڈا')),
    44: (('خوش', 'اداس'), ('پرانا', 'نیا')),
    62: (('گیلا', 'سوکھا'), ('رات', 'دن')),
    82: (('اندر', 'باہر'), ('بھرا', 'خالی')),
    103: (('ہلکا', 'بھاری'), ('اوپر', 'نیچے')),
}
# the two outlined pictures of an action under them, left then right on the printed page
ACTIONS = {
    28: [('تالی بجانا', [20.3, 57.2, 16.1, 24.9]), ('کودنا', [61.0, 57.6, 21.3, 25.3])],
    44: [('پینا', [16.6, 57.2, 26.8, 24.4]), ('کھانا', [56.6, 56.9, 31.2, 24.9])],
    62: [('رونا', [17.2, 57.3, 21.8, 24.9]), ('ہنسنا', [61.5, 57.3, 20.5, 24.9])],
    82: [('دوڑنا', [12.3, 57.7, 26.0, 24.3]), ('چلنا', [63.2, 57.1, 18.1, 25.7])],
    103: [('پڑھنا', [12.2, 57.4, 30.4, 24.8]), ('لکھنا', [55.2, 57.9, 33.5, 25.0])],
}

for page, pairs in OPPOSITES.items():
    (top_right, bottom_left), (top_left, bottom_right) = pairs
    dots = []
    for name, a, b in ((top_right, 'tr', 'bl'), (top_left, 'tl', 'br')):
        dots.append({'id': name, 'x': OPPOSITE_DOTS[a][0], 'y': OPPOSITE_DOTS[a][1]})
        dots.append({'id': name, 'x': OPPOSITE_DOTS[b][0], 'y': OPPOSITE_DOTS[b][1]})
    questions[page] = [
        match(page, 'درست اُلٹ الفاظ کو آپس میں ملائیں۔',
              'دونوں لفظ پڑھیں، پھر اُلٹ معنی والے لفظ کی تصویر سے لکیر ملائیں۔',
              dots, [5.0, 11.0, 90.0, 42.0], (12.0, 9.0)),
        colour('تصاویر میں رنگ بھریں اور دیے گئے افعال (کاموں) کو عملی طور پر ادا کریں۔',
               'رنگ چنیں اور تصویر کے اندر رنگ بھریں، پھر وہ کام کر کے دکھائیں۔',
               [(name, b, MANY) for name, b in ACTIONS[page]],
               [5.0, 55.0, 90.0, 33.0], (48.5, 53.5)),
    ]

# ---------------------------------------------------------------------------
# "دی گئی تصاویر کو ان کے درست نام سے ملائیں۔" — six names down the near side of the page, each with a printed
# dot, and six pictures with a dot of their own. NAME_Y are the six rows the names sit on, PICTURE holds each
# picture's dot; a name is listed with the row its picture is in.
NAME_X, NAME_Y = 27.23, (17.65, 30.84, 43.97, 57.16, 70.29, 83.47)
NAMES = {
    61: ([(69.38, 77.27, 69.38, 77.27, 69.38, 77.27)],
         ['ہاتھی', 'بندر', 'شیر', 'بلی', 'گائے', 'بکری'], [4, 3, 5, 0, 1, 2],
         [(17.68, 77.27), (30.84, 69.38), (43.97, 77.27), (57.13, 69.38), (70.32, 77.27), (83.44, 69.38)]),
    81: (None, ['کبوتر', 'بطخ', 'مرغی', 'چڑیا', 'کوّا', 'طوطا'], [3, 4, 5, 0, 1, 2],
         [(17.68, 77.27), (30.84, 69.38), (43.97, 76.42), (57.13, 69.38), (70.32, 77.27), (83.44, 69.38)]),
    102: (None, ['ناک', 'کان', 'ہاتھ', 'آنکھ', 'پاؤں', 'دانت'], [3, 5, 4, 0, 1, 2],
          [(17.68, 76.0), (30.84, 70.04), (43.97, 73.12), (57.13, 70.04), (70.32, 75.46), (83.44, 70.08)]),
}

for page, (_, names, picture_of, pictures) in NAMES.items():
    dots = []
    for name, y, picture in zip(names, NAME_Y, picture_of):
        dots.append({'id': name, 'x': NAME_X, 'y': y})
        dots.append({'id': name, 'x': pictures[picture][1], 'y': pictures[picture][0]})
    questions[page] = [match(page, 'دی گئی تصاویر کو ان کے درست نام سے ملائیں۔',
                             'ہر نام پڑھیں اور اس کی تصویر تک لکیر ملائیں۔',
                             dots, [5.0, 12.0, 92.0, 78.0], (12.0, 9.5))]

# ---------------------------------------------------------------------------
# The colouring pages: six outlined fruits and vegetables, all of the one colour the printed line names.
COLOUR_PAGES = {
    9: ('ہری سبزیوں اور پھلوں میں سبز رنگ بھریں۔', 'سبز', GREEN,
        [('امرود', [17.7, 14.6, 24.6, 19.0]), ('پالک', [61.1, 14.5, 21.7, 19.9]),
         ('انگور', [18.6, 39.7, 24.2, 20.6]), ('مٹر', [58.5, 40.3, 26.8, 20.0]),
         ('تربوز', [14.8, 65.7, 29.5, 19.6]), ('بھنڈی', [55.4, 66.6, 33.1, 17.8])]),
    27: ('سرخ سبزیوں اور پھلوں میں لال رنگ بھریں۔', 'لال', RED,
         [('سیب', [16.3, 14.9, 23.8, 19.2]), ('گاجر', [54.1, 14.7, 35.8, 18.7]),
          ('انار', [14.3, 40.1, 27.8, 19.8]), ('ٹماٹر', [59.7, 40.2, 24.5, 19.2]),
          ('اسٹرابیری', [20.1, 65.7, 17.6, 19.3]), ('کھیرا', [54.8, 66.6, 32.5, 17.6])]),
    43: ('پیلی سبزیوں اور پھلوں میں پیلا رنگ بھریں۔', 'پیلا', YELLOW,
         [('اناناس', [21.9, 14.0, 12.5, 20.9]), ('کیلا', [56.4, 15.8, 31.1, 17.3]),
          ('لیموں', [15.5, 40.4, 25.3, 19.1]), ('آم', [61.2, 40.3, 21.4, 19.3]),
          ('کدو', [16.2, 65.2, 25.6, 20.1]), ('خربوزہ', [57.4, 66.6, 29.1, 17.7])]),
}

for page, (title, colour_name, hex_colour, parts) in COLOUR_PAGES.items():
    questions[page] = [colour(title, f'{colour_name} رنگ چنیں اور ہر تصویر کے اندر رنگ بھریں۔',
                              [(name, b, [hex_colour]) for name, b in parts],
                              [8.0, 11.0, 86.0, 79.0], (12.0, 9.0))]

# ---------------------------------------------------------------------------
# Page 125: "حرف کی چھوٹی اشکال کو پوری اشکال سے ملائیں۔" — six letters in their joined form down the near side
# of the page and the same six in full down the far side, each in a printed circle. The circles carry no dot,
# so a dot goes on the inner edge of each. LETTER_Y is the middle of each circle.
LETTER_Y = (19.05, 31.95, 44.85, 57.85, 70.75, 83.65)
JOINED = ('م', 'ث', 'ی', 'ن', 'خ', 'ف')      # the near side, top to bottom
FULL = ('ی', 'خ', 'م', 'ف', 'ث', 'ن')        # the far side, top to bottom
dots = []
for row, letter in enumerate(JOINED):
    dots.append({'id': letter, 'x': 78.0, 'y': LETTER_Y[row]})
    dots.append({'id': letter, 'x': 22.0, 'y': LETTER_Y[FULL.index(letter)]})
questions[125] = [match(125, 'حرف کی چھوٹی اشکال کو پوری اشکال سے ملائیں۔',
                        'ہر حرف دیکھیں اور اس کی پوری شکل تک لکیر ملائیں۔',
                        dots, [3.0, 12.0, 94.0, 78.0], (20.0, 9.5))]

# ---------------------------------------------------------------------------
# Page 135: "پڑھیں، لکھیں اور تصاویر میں رنگ بھریں۔" — ten groups of outlined things, one for each number from
# one to ten, in two columns of five. The numbers are written on the printed lines, which stay as they are.
COUNT_ROWS = ((12.0, 12.4), (30.2, 9.2), (46.0, 9.4), (61.3, 9.8), (76.9, 9.7))
COUNT_NEAR = ('ایک', 'تین', 'پانچ', 'سات', 'نو')     # the right-hand column, which comes first
COUNT_FAR = ('دو', 'چار', 'چھے', 'آٹھ', 'دس')
questions[135] = [colour('پڑھیں، لکھیں اور تصاویر میں رنگ بھریں۔',
                         'رنگ چنیں اور ہر گروہ کی تصویروں میں رنگ بھریں۔',
                         [(name, [x, y, w, h], MANY)
                          for column, x, w in ((COUNT_NEAR, 52.0, 40.0), (COUNT_FAR, 8.0, 39.0))
                          for name, (y, h) in zip(column, COUNT_ROWS)],
                         [5.0, 11.0, 90.0, 77.0], (20.0, 9.0))]

# ---------------------------------------------------------------------------
# The four activity pages and the small-letter-shapes page, where the child writes, circles and joins
# with the pencil. The rest of the pages this file does not name are the letter introductions and the
# word lists, which are printed to be read aloud and have nothing to write on them.
W_FULL = [5.0, 13.0, 90.0, 77.0]
WRITE_PAGES = {
    25: ('تصاویر کے درست ابتدائی حرف کے گرد دائرہ لگائیں۔',
         'ہر تصویر کا نام بولیں، درست حرف پر دائرہ لگائیں، پھر اس کے نام کا پہلا حرف لکھیں۔'),
    41: ('تصویر کے نام کا ابتدائی حرف لکھیں۔',
         'ہر تصویر کا نام بولیں اور اس کا پہلا حرف خانے میں لکھیں۔'),
    59: ('حرف کے مطابق درست تصویر پر دائرہ لگائیں۔',
         'ہر حرف پڑھیں، اس سے شروع ہونے والی تصویر پر دائرہ لگائیں، پھر پہلا حرف لکھیں۔'),
    79: ('حرف کی چھوٹی اور بڑی اشکال کو ان کی درست تصویر سے ملائیں۔',
         'ہر شکل کو اس کی تصویر سے ملائیں، پھر درست حرف پر دائرہ لگائیں۔'),
    124: ('پڑھیں، نقش پھیریں اور لکھیں۔',
          'ہر حرف کی چھوٹی شکل پر پنسل پھیریں، پھر اسے خالی جگہ پر لکھیں۔'),
}
for page, (title, say) in WRITE_PAGES.items():
    questions.setdefault(page, []).append({
        'type': 'question', 'kind': 'write', 'title': title, 'say': say,
        'button': {'x': 50.0, 'y': 10.4}, 'crop': box(W_FULL)
    })


OUT.write_text(
    '// Generated by tools/make_maxford_urdu4.py: the match, colour and activity-page exercises of\n'
    '// Maxford Global Qaida 4+ Urdu. The other writing exercises are in questions-maxford-urdu4.js.\n'
    'export default ' + json.dumps({str(k): v for k, v in sorted(questions.items())},
                                   ensure_ascii=False, indent=1) + ';\n',
    encoding='utf-8')
print(f'{OUT.name}: {len(questions)} pages')

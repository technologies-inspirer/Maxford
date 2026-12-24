"""The printed exercises of Maxford Global Qaida 4+ Maths that are not writing: colour, match, choose and the
page checklists. The writing exercises stay in books/questions-maxford-maths4.js, which loads what this writes.

Boxes are in % of the page, read off the printed page itself. Writes books/questions-maxford-maths4-extra.js.

    py tools/make_maxford_maths4.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'books/questions-maxford-maths4-extra.js'

C = {'red': '#e63946', 'orange': '#f4a261', 'yellow': '#f9c74f', 'green': '#43aa8b', 'leaf': '#4caf50',
     'blue': '#4aa3df', 'purple': '#7b5ea7', 'pink': '#ff8fab', 'brown': '#8d5524', 'light brown': '#d4a373',
     'grey': '#9aa5b1', 'black': '#222222', 'white': '#ffffff'}
MANY = [C[k] for k in ('red', 'orange', 'yellow', 'green', 'blue', 'purple', 'pink')]


def box(b):
    return {'x': b[0], 'y': b[1], 'w': b[2], 'h': b[3]}


def pad(boxes, p=2.0):
    x0 = max(0.0, min(b[0] for b in boxes) - p)
    y0 = max(0.0, min(b[1] for b in boxes) - p)
    x1 = min(100.0, max(b[0] + b[2] for b in boxes) + p)
    y1 = min(100.0, max(b[1] + b[3] for b in boxes) + p)
    return [round(v, 2) for v in (x0, y0, x1 - x0, y1 - y0)]


def colour(title, say, parts, button=None):
    """parts: (name, box, colours)."""
    boxes = [b for _, b, _ in parts]
    crop = pad(boxes)
    first = parts[0][1]
    return {
        'type': 'question', 'kind': 'colour', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'hint': {'x': round(first[0] + first[2] / 2, 2), 'y': round(first[1] + first[3] / 2, 2)},
        'parts': [{'part': name, 'box': box(b), 'colours': cols} for name, b, cols in parts]
    }


# Still to do: page 10 (the triangle) and page 30 (the two hands). Both are drawn on a white background, and
# there the colouring refuses the tap with "Colour inside a picture!", unlike the pictures printed on a photo.

# ---------- "Colour the object" on the number practice pages ----------
# page: (what it is, the boxes of the outlined picture, the colours the printed note asks for)
COLOUR_OBJECT = {
    6:  ('sun', [[59.2, 59.1, 27.5, 21.7]], [C['yellow'], C['orange']],
         'The sun is the only one in our solar system. Colour the sun yellow.'),
    8:  ('cow', [[55.5, 61.5, 31.5, 21.4]], [C['brown'], C['black'], C['white']],
         'The cow has two horns. Colour the cow brown and its horns black.'),
    12: ('square', [[61.1, 63.6, 24.1, 19.8]], [C['blue']],
         'The square has four sides. Colour it blue.'),
    14: ('star', [[57.0, 58.3, 31.5, 21.7]], [C['yellow'], C['orange']],
         'The star has five corners. Colour it yellow.'),
    20: ('flower', [[66.0, 59.8, 22.5, 21.7]], MANY,
         'Make a flower for the honeybee. Colour its six petals.'),
    22: ('rainbow', [[53.9, 59.8, 38.9, 17.8]], MANY,
         'The rainbow has seven colours. Colour it with seven different colours.'),
    24: ('octopus', [[58.9, 61.7, 29.0, 18.5]], [C['pink'], C['purple']],
         'The octopus has eight arms. Colour it pink.'),
    26: ('nine balls', [[59.0, 58.5, 24.0, 24.5]], MANY,
         'Nine-ball pool is played with nine balls. Colour each ball a different colour.'),
}

QUESTIONS = {}
for page, (name, boxes, colours, say) in COLOUR_OBJECT.items():
    QUESTIONS[page] = [colour('Colour the object.', say, [(name, b, colours) for b in boxes])]


def choose(title, say, crop, options, button=None):
    return {
        'type': 'question', 'kind': 'choose', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'options': [{'x': round(x - w / 2, 2), 'y': round(y - h / 2, 2), 'w': w, 'h': h,
                     'correct': ok, 'label': label} for x, y, w, h, ok, label in options]
    }


# ---------- "Count the objects and tick the correct number" on the 11 to 15 practice pages ----------
# Each page shows two groups of things with four numbers under each. The count of each group was taken from
# the page itself, and it is one of the four numbers printed there.
TICK_X = (65.2, 70.4, 75.8, 81.3)      # the four circles, left to right
TICK = {   # page: ((circles' y, the four printed numbers, how many things are in the group), ...)
    46: ((69.9, (10, 11, 8, 5), 11), (87.9, (11, 4, 6, 9), 9)),
    48: ((69.8, (11, 12, 9, 6), 12), (87.3, (9, 10, 8, 11), 10)),
    50: ((69.6, (11, 10, 12, 9), 12), (87.3, (13, 9, 8, 12), 13)),
    52: ((69.3, (11, 13, 9, 6), 13), (87.4, (12, 10, 14, 11), 14)),
    54: ((69.4, (13, 12, 11, 14), 14), (87.4, (11, 13, 15, 12), 15)),
}
for page, groups in TICK.items():
    options = []
    for y, numbers, total in groups:
        assert total in numbers, (page, numbers, total)
        for x, number in zip(TICK_X, numbers):
            options.append((x, y - 1.5, 4.8, 9.0, number == total, str(number)))   # the number and its circle
    QUESTIONS.setdefault(page, []).append(choose(
        'Count the objects and tick the correct number.',
        'Count the things in each group. Tap the circle under the right number.',
        [49.0, 51.0, 43.0, 39.5], options))


def build():
    body = json.dumps({str(p): qs for p, qs in sorted(QUESTIONS.items())}, indent=1, ensure_ascii=False)
    OUT.write_text('// Generated by tools/make_maxford_maths4.py: the colour, match and choose exercises of\n'
                   '// Maxford Global Qaida 4+ Maths. The writing exercises are in questions-maxford-maths4.js.\n'
                   'export default ' + body + ';\n', encoding='utf-8')
    print('wrote', OUT.name, len(QUESTIONS), 'pages')


if __name__ == '__main__':
    build()

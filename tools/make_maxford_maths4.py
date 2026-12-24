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


def choose(title, say, crop, options, button=None, mark=None):
    """options: (middle x, middle y, width, height, is it right, what it is). mark 'tick' or 'cross' where the
    printed task asks for that mark instead of a ring round the answer."""
    q = {
        'type': 'question', 'kind': 'choose', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'options': [{'x': round(x - w / 2, 2), 'y': round(y - h / 2, 2), 'w': w, 'h': h,
                     'correct': ok, 'label': label} for x, y, w, h, ok, label in options]
    }
    if mark:
        q['mark'] = mark
    return q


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


def match(title, say, dots, crop, button=None):
    return {
        'type': 'question', 'kind': 'match', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'dots': dots
    }


# ---------- Review page 15 (printed 16) ----------
# 1. Count and colour the right number: three panels of pictures, "3 4 5" printed under each.
#    The white number boxes sit at y 27.0 to 30.9 of the page; the counts were taken from the page itself.
REVIEW15_X = {'butterflies': (15.4, 22.6, 29.8), 'spiders': (43.3, 50.5, 57.7), 'ladybirds': (71.1, 78.3, 85.5)}
REVIEW15_COUNT = {'butterflies': 4, 'spiders': 3, 'ladybirds': 5}
options = []
for group, xs in REVIEW15_X.items():
    for x, number in zip(xs, (3, 4, 5)):
        options.append((x, 29.0, 5.6, 4.3, number == REVIEW15_COUNT[group], str(number)))
QUESTIONS.setdefault(15, []).append(choose(
    'Count and colour the right number.',
    'Count the things in each box. Tap the number that tells how many.',
    [8.5, 11.8, 86.0, 20.8], options))

# 3. Count and connect each group to the correct number. Three groups point at the 4 and three at the 5, so each
#    number is one dot that every one of its three lines ends on.
FOUR, FIVE = (50.9, 66.0), (50.9, 75.4)
ROW_Y = (63.1, 73.9, 84.7)
GROUPS = [   # (what it is, which column, which row, how many)
    ('strawberries', 20.5, 0, 5), ('balls', 20.5, 1, 4), ('squirrels', 20.5, 2, 5),
    ('stars', 81.3, 0, 4), ('almonds', 81.3, 1, 5), ('apples', 81.3, 2, 4),
]
dots = [{'id': name, 'x': x, 'y': ROW_Y[row]} for name, x, row, _ in GROUPS]
for count, (x, y) in ((4, FOUR), (5, FIVE)):
    # one dot on each side of the printed number, so that neither hides it
    ids = [name for name, _, _, n in GROUPS if n == count]
    dots += [{'ids': ids, 'x': x - 4.5, 'y': y}, {'ids': ids, 'x': x + 4.5, 'y': y}]
QUESTIONS.setdefault(15, []).append(match(
    'Count and connect each group to the correct number.',
    'Count each group, then draw a line from it to the number that tells how many.',
    dots, [9.0, 58.2, 83.0, 31.6]))


# ---------- Review page 16 (printed 17) ----------
# "Colour as many squares as there are objects in each group." Each row has a ten frame of 5 by 2 squares; the
# squares to fill are the first ones of its top row, so the child fills it left to right.
FRAME_X, FRAME_W = 53.8, 23.2
ROWS16 = [(13.9, 'bees', 4), (26.4, 'butterflies', 3), (38.7, 'cherries', 5), (50.3, 'pears', 2), (63.3, 'the dog', 1)]
cell = FRAME_W / 5
options = []
for top, _, count in ROWS16:
    for row in range(2):
        for column in range(5):
            options.append((FRAME_X + cell * (column + .5), top + 1.86 + row * 3.72, 4.4, 3.5,
                            row == 0 and column < count, f'square {column + 1}'))
QUESTIONS.setdefault(16, []).append(choose(
    'Colour as many squares as there are objects in each group.',
    'Count the things in the row, then fill that many squares, starting from the left.',
    [8.0, 13.2, 82.0, 58.3], options))


# ---------- "Write 'B' for the biggest" and "Write 'S' for the shortest" ----------
# Three animals with an empty circle beside each. The child taps the circle of the one the page asks for.
BIGGEST = {   # page: (title, say, the three circles left to right, which one is right)
    17: ("Write 'B' for the biggest.", 'Look at the three animals. Tap the circle beside the biggest one.',
         ((31.8, 86.4), (59.0, 86.6), (81.5, 86.6)), 0, ('the elephant', 'the lion', 'the deer')),
    28: ("Write 'S' for the shortest.", 'Look at the three animals. Tap the circle beside the shortest one.',
         ((26.7, 87.9), (54.5, 88.1), (84.4, 88.0)), 1, ('the cat', 'the squirrel', 'the goat')),
}
for page, (title, say, circles, right, names) in BIGGEST.items():
    QUESTIONS.setdefault(page, []).append(choose(title, say, [8.0, 73.0, 84.0, 18.0], [
        (x, y, 5.6, 4.6, i == right, names[i]) for i, (x, y) in enumerate(circles)]))


# ---------- "Colour as many squares as there are objects in each group" on Review page 32 (printed 33) ----------
ROWS32 = [(14.2, 'bees', 7), (26.6, 'balls', 10), (39.2, 'bananas', 8), (52.1, 'strawberries', 6), (64.5, 'pencils', 9)]
options = []
for top, _, count in ROWS32:
    for row in range(2):
        for column in range(5):
            options.append((57.2 + 4.65 * (column + .5), top + 1.85 + row * 3.7, 4.4, 3.5,
                            row * 5 + column < count, f'square {row * 5 + column + 1}'))
QUESTIONS.setdefault(32, []).append(choose(
    'Colour as many squares as there are objects in each group.',
    'Count the things in the row, then fill that many squares, starting from the left.',
    [4.0, 13.5, 86.0, 58.8], options))


# ---------- "Connect each object to the figure that has the same shape" (page 18, printed 19) ----------
# The picture frame and the rectangle are joined on the page already, so the child draws the other three.
QUESTIONS.setdefault(18, []).append(match(
    'Connect each object to the figure that has the same shape.',
    'Look at each thing, then draw a line to the shape it is made of.',
    [{'id': 'circle', 'x': 42.2, 'y': 18.7}, {'id': 'circle', 'x': 82.2, 'y': 38.8},     # the clock
     {'id': 'square', 'x': 62.0, 'y': 18.3}, {'id': 'square', 'x': 19.8, 'y': 39.3},     # the gift
     {'id': 'triangle', 'x': 82.2, 'y': 18.4}, {'id': 'triangle', 'x': 39.2, 'y': 38.6}],  # the road sign
    [10.0, 13.5, 82.0, 30.0]))


# ---------- "How many are there? Connect each group to the correct number" (Review page 31, printed 32) ----------
GROUPS31 = [('chicks', 25.2, 19.0, 5), ('bananas', 25.2, 30.5, 7), ('the empty box', 25.2, 42.0, 0),
            ('stars', 76.9, 19.0, 8), ('strawberries', 76.9, 30.5, 2), ('bees', 76.9, 42.0, 9)]
NUMBER_Y31 = {8: 16.0, 7: 21.9, 0: 27.7, 9: 33.6, 5: 39.5, 2: 45.4}   # the discs down the middle of the page
dots = [{'id': name, 'x': x, 'y': y} for name, x, y, _ in GROUPS31]
# a dot on each side of the printed number, so that neither hides it
dots += [{'id': name, 'x': 51.0 + side, 'y': NUMBER_Y31[count]}
         for name, _, _, count in GROUPS31 for side in (-2.6, 2.6)]
QUESTIONS.setdefault(31, []).append(match(
    'How many are there? Connect each group to the correct number.',
    'Count the things in each box, then draw a line to the number that tells how many.',
    dots, [8.5, 12.0, 85.0, 37.5]))


# ---------- "Match the numbers with their names" (page 43, printed 44) ----------
NAMES43 = ['seven', 'three', 'nine', 'ten', 'eight', 'two', 'four', 'one', 'six', 'five']
ROW_Y43 = (15.0, 22.9, 30.7, 38.5, 46.4, 54.2, 62.0, 69.8, 77.7, 85.5)
NUMBER_NAME = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten']
dots = []
for i, number in enumerate(NUMBER_NAME):
    dots.append({'id': number, 'x': 18.6, 'y': ROW_Y43[i]})                       # the printed numeral 1 to 10
    dots.append({'id': number, 'x': 69.9, 'y': ROW_Y43[NAMES43.index(number)]})   # its name, in the printed order
QUESTIONS.setdefault(43, []).append(match(
    'Match the numbers with their names.',
    'Draw a line from each number to its name.',
    dots, [7.0, 12.0, 86.0, 78.0]))

# Page 34's "Circle the correct number" is left out: the three boxes there show one cube, one ten rod and one
# more ten rod, and none of the numbers printed under them (11 12 13, 11 13 18, 19 12 18) is what they hold.


# ---------- "Circle the number N" on the Review pages ----------
# A panel of fifteen numbers, five to a row; the child taps every one of them that is the number asked for.
CIRCLE_GRID = {   # page: (the number to find, where the columns and rows are, the fifteen numbers in reading order)
    55: (15, (17.8, 34.2, 51.1, 67.6, 83.8), (17.6, 23.7, 30.9),
         (8, 15, 7, 16, 10, 9, 5, 11, 15, 17, 12, 16, 15, 3, 4), [7.0, 12.0, 88.0, 24.0]),
    69: (18, (18.0, 34.3, 51.3, 67.7, 83.7), (16.6, 22.8, 28.8),
         (18, 12, 16, 18, 20, 11, 14, 18, 15, 18, 18, 13, 11, 18, 17), [7.0, 11.0, 88.0, 24.0]),
}
for page, (wanted, xs, ys, numbers, crop) in CIRCLE_GRID.items():
    assert len(numbers) == len(xs) * len(ys)
    options = [(xs[i % 5], ys[i // 5], 7.0, 5.0, n == wanted, str(n)) for i, n in enumerate(numbers)]
    QUESTIONS.setdefault(page, []).append(choose(
        f'Circle the number {wanted}.', f'Find every {wanted} on the page and tap it.', crop, options))


# ---------- "Count the objects in each group and colour the circle with the correct number" ----------
# Each group of pictures has three numbers printed under it, in their own little boxes.
COUNT_GROUPS = {   # page: (crop, ((the group, the three boxes' middle x, their y, the three numbers, the count), ...))
    55: ([8.0, 43.0, 85.0, 25.0], (
        ('flowers', (19.9, 29.6, 39.3), 64.0, (10, 12, 15), 12),
        ('stars', (62.8, 72.6, 82.3), 63.9, (10, 12, 14), 14))),
    69: ([7.0, 39.0, 88.0, 50.0], (
        ('flowers', (19.9, 29.6, 39.3), 60.6, (18, 15, 13), 18),
        ('watches', (62.8, 72.5, 82.2), 60.6, (19, 20, 12), 20),
        ('balloons', (19.9, 29.6, 39.3), 85.8, (19, 15, 16), 19),
        ('birds', (62.8, 72.5, 82.2), 85.8, (20, 14, 16), 16))),
}
for page, (crop, groups) in COUNT_GROUPS.items():
    options = []
    for name, xs, y, numbers, total in groups:
        assert total in numbers, (page, name, numbers, total)
        for x, number in zip(xs, numbers):
            options.append((x, y, 7.4, 4.2, number == total, f'{number}, under the {name}'))
    QUESTIONS.setdefault(page, []).append(choose(
        'Count the objects in each group and colour the circle with the correct number.',
        'Count the things in each group, then tap the number that tells how many.', crop, options))


# ---------- "Colour as many squares as there are objects in each group" on Review page 56 (printed 57) ----------
# Here each ten frame is cut to the size of its row, so every square of it is coloured.
ROWS56 = [(39.5, 'mangoes', 6, 4.10), (52.8, 'cars', 5, 4.62), (66.0, 'apples', 7, 3.57)]
options = []
for top, _, columns, cell in ROWS56:
    for row in range(2):
        for column in range(columns):
            options.append((57.1 + cell * (column + .5), top + 1.85 + row * 3.7, cell - .3, 3.5,
                            True, f'square {row * columns + column + 1}'))
QUESTIONS.setdefault(56, []).append(choose(
    'Colour as many squares as there are objects in each group.',
    'Count the things in the row, then fill that many squares, starting from the left.',
    [4.0, 38.0, 86.0, 36.5], options))


# ---------- "Write 'L' for the longest" (page 57, printed 58) ----------
QUESTIONS.setdefault(57, []).append(choose(
    "Write 'L' for the longest.", 'Look at the three vehicles. Tap the box beside the longest one.',
    [5.0, 73.0, 90.0, 19.0],
    [(34.8, 87.8, 7.5, 5.2, True, 'the bus'), (63.6, 87.8, 7.4, 5.2, False, 'the van'),
     (89.3, 87.8, 7.5, 5.2, False, 'the car')]))


# ---------- "Circle the correct number" on the Tens and Ones page 70 (printed 71) ----------
# Six boxes of blocks: a rod of ten and a stack of ones, with three numbers printed under each.
TENS_ONES = (   # (the three numbers' x, their y, the three numbers, what the blocks make)
    ((14.5, 20.8, 27.3), 65.3, (11, 12, 13), 11), ((43.5, 49.8, 56.3), 65.3, (11, 13, 18), 13),
    ((72.9, 79.0, 85.5), 65.3, (19, 12, 18), 18), ((14.8, 20.8, 27.3), 86.7, (14, 15, 16), 14),
    ((43.7, 49.9, 56.3), 86.7, (19, 14, 17), 17), ((72.7, 79.1, 85.5), 86.7, (11, 16, 15), 16),
)
options = []
for xs, y, numbers, total in TENS_ONES:
    assert total in numbers, (numbers, total)
    for x, number in zip(xs, numbers):
        options.append((x, y, 5.5, 3.4, number == total, str(number)))
QUESTIONS.setdefault(70, []).append(choose(
    'Circle the correct number.', 'Count the ten rod and the ones, then tap the number they make.',
    [7.0, 48.5, 86.0, 42.0], options))


# ---------- "Tick the group that has 'many'" and "Cross the group that has 'few'" (page 74, printed 75) ----------
QUESTIONS.setdefault(74, []).append(choose(
    "Tick (✓) the group that has 'many' objects.", 'Look at the two groups. Tap the circle of the one with more.',
    [8.0, 52.0, 85.0, 15.5],
    [(42.7, 63.4, 7.0, 5.6, False, 'four ice creams'), (87.8, 63.4, 7.0, 5.6, True, 'five ice creams')],
    mark='tick'))
QUESTIONS.setdefault(74, []).append(choose(
    "Cross (✗) the group that has 'few' objects.", 'Look at the two groups. Tap the circle of the one with fewer.',
    [8.0, 71.3, 85.0, 16.0],
    [(45.7, 82.5, 7.0, 5.5, False, 'ten erasers'), (87.5, 82.5, 7.0, 5.5, True, 'six erasers')],
    mark='cross'))


# ---------- Greater and smaller numbers (pages 75 to 78, printed 76 to 79) ----------
# Two numbers in each set; the child colours or ticks the one the page asks for.
GREATER_SMALLER = {
    # page: (title, say, mark, greater?, crop, ((left x, right x, y, width, height, left number, right number), ...))
    75: ('Colour the greater number in each set.', 'Look at the two numbers, then tap the greater one.',
         None, True, [1.0, 12.0, 96.0, 78.0], (
             (18.3, 34.2, 20.8, 12.0, 7.0, 16, 20), (18.3, 34.2, 35.4, 12.0, 7.0, 5, 3),
             (18.3, 34.2, 50.1, 12.0, 7.0, 10, 14), (18.3, 34.2, 64.7, 12.0, 7.0, 13, 10),
             (18.3, 34.2, 79.4, 12.0, 7.0, 8, 2),
             (65.8, 83.7, 21.4, 13.5, 10.5, 6, 1), (65.8, 83.7, 36.0, 13.5, 10.5, 7, 9),
             (65.8, 83.7, 50.8, 13.5, 10.5, 18, 20), (65.8, 83.7, 65.3, 13.5, 10.5, 3, 1),
             (65.8, 83.7, 80.0, 13.5, 10.5, 13, 19))),
    77: ('Colour the smaller number in each set.', 'Look at the two numbers, then tap the smaller one.',
         None, False, [1.0, 14.0, 96.0, 76.0], (
             (15.0, 34.5, 23.8, 13.0, 11.5, 3, 6), (15.0, 34.5, 41.9, 13.0, 11.5, 15, 10),
             (15.0, 34.5, 60.0, 13.0, 11.5, 12, 18), (15.0, 34.5, 78.1, 13.0, 11.5, 7, 2),
             (64.0, 83.3, 23.7, 15.5, 10.5, 20, 14), (64.0, 83.3, 41.8, 15.5, 10.5, 5, 10),
             (64.0, 83.3, 59.9, 15.5, 10.5, 19, 17), (64.0, 83.3, 78.0, 15.5, 10.5, 8, 13))),
    76: ('Tick (✓) the greater number in each set.', 'Look at the two numbers, then tap the circle under the greater one.',
         'tick', True, [10.0, 12.0, 80.0, 78.0], (
             (19.3, 33.5, 19.7, 6.5, 12.4, 11, 10), (19.3, 33.5, 35.3, 6.5, 12.4, 2, 20),
             (19.3, 33.5, 50.8, 6.5, 12.4, 9, 4), (19.3, 33.5, 66.4, 6.5, 12.4, 3, 10),
             (19.3, 33.5, 81.9, 6.5, 12.4, 13, 5),
             (66.4, 80.6, 19.7, 6.5, 12.4, 9, 12), (66.4, 80.6, 35.3, 6.5, 12.4, 15, 8),
             (66.4, 80.6, 50.8, 6.5, 12.4, 6, 16), (66.4, 80.6, 66.4, 6.5, 12.4, 18, 15),
             (66.4, 80.6, 81.9, 6.5, 12.4, 1, 7))),
    78: ('Tick (✓) the smaller number in each set.', 'Look at the two numbers, then tap the circle under the smaller one.',
         'tick', False, [10.0, 12.0, 80.0, 78.0], (
             (19.3, 33.5, 19.7, 6.5, 12.4, 20, 11), (19.3, 33.5, 35.3, 6.5, 12.4, 8, 15),
             (19.3, 33.5, 50.8, 6.5, 12.4, 10, 17), (19.3, 33.5, 66.4, 6.5, 12.4, 12, 6),
             (19.3, 33.5, 81.9, 6.5, 12.4, 9, 10),
             (66.4, 80.6, 19.7, 6.5, 12.4, 3, 4), (66.4, 80.6, 35.3, 6.5, 12.4, 19, 2),
             (66.4, 80.6, 50.8, 6.5, 12.4, 4, 8), (66.4, 80.6, 66.4, 6.5, 12.4, 13, 9),
             (66.4, 80.6, 81.9, 6.5, 12.4, 7, 17))),
}
for page, (title, say, mark, greater, crop, sets) in GREATER_SMALLER.items():
    options = []
    for lx, rx, y, w, h, left, right in sets:
        assert left != right, (page, y)
        wanted = max(left, right) if greater else min(left, right)
        options.append((lx, y, w, h, left == wanted, str(left)))
        options.append((rx, y, w, h, right == wanted, str(right)))
    QUESTIONS.setdefault(page, []).append(choose(title, say, crop, options, mark=mark))


# ---------- "Match the numbers with their names" for 11 to 20 (page 81, printed 82) ----------
NAMES81 = ['seventeen', 'twenty', 'fifteen', 'eleven', 'nineteen', 'twelve', 'fourteen', 'sixteen',
           'thirteen', 'eighteen']
TEEN_NAME = ['eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen',
             'nineteen', 'twenty']
dots = []
for i, number in enumerate(TEEN_NAME):
    dots.append({'id': number, 'x': 18.6, 'y': ROW_Y43[i]})                       # the printed numeral 11 to 20
    dots.append({'id': number, 'x': 65.3, 'y': ROW_Y43[NAMES81.index(number)]})   # its name, in the printed order
QUESTIONS.setdefault(81, []).append(match(
    'Match the numbers with their names.', 'Draw a line from each number to its name.',
    dots, [7.0, 12.0, 90.0, 78.0]))


# ---------- "Circle the odd one in each group" (page 87, printed 88) ----------
ODD_X, ODD_Y = (22.2, 42.0, 60.9, 80.2), (23.4, 40.8, 57.3, 74.7)
ODD_ROWS = (   # (what the four pictures are, which one does not belong)
    (('a lollipop', 'a slice of cake', 'an ice cream', 'a lemon'), 3),
    (('a mango', 'an apple', 'a pear', 'a sandwich'), 3),
    (('a crocodile', 'a mantis', 'an ant', 'a butterfly'), 0),
    (('a jacket', 'a shirt', 'a life jacket', 'a pair of shoes'), 3),
)
options = []
for row, (names, odd) in enumerate(ODD_ROWS):
    for column, name in enumerate(names):
        options.append((ODD_X[column], ODD_Y[row], 15.0, 13.0, column == odd, name))
QUESTIONS.setdefault(87, []).append(choose(
    'Circle the odd one in each group.',
    'Look at each row. Three of them belong together. Tap the one that does not.',
    [8.0, 12.0, 86.0, 72.0], options))


# ---------- "Match the shapes with the pictures" (page 103, printed 104) ----------
SHAPE_Y = (21.2, 42.4, 62.9, 84.5)
SHAPE_PAIRS = (('pyramid', 0, 2), ('sphere', 1, 3), ('cube', 2, 0), ('cuboid', 3, 1))   # shape row, picture row
dots = []
for name, left, right in SHAPE_PAIRS:
    dots.append({'id': name, 'x': 31.5, 'y': SHAPE_Y[left]})
    dots.append({'id': name, 'x': 68.1, 'y': SHAPE_Y[right]})
QUESTIONS.setdefault(103, []).append(match(
    'Match the shapes with the pictures.',
    'Draw a line from each shape to the thing that is made like it.',
    dots, [10.0, 12.0, 85.0, 80.0]))


# ---------- "Tick the greater number and cross the smaller number" (page 104, printed 105) ----------
REVISION_X = (17.3, 37.3, 63.0, 81.9)
REVISION_Y = (28.6, 44.4, 60.1, 76.0, 91.7)
REVISION = (   # (the five apple sets, the five leaf sets), left number then right number
    ((2, 12), (20, 8), (14, 10), (1, 4), (9, 6)),
    ((20, 3), (6, 16), (11, 10), (15, 7), (19, 20)),
)
for wanted, title, say, mark in (
        (max, 'Tick (✓) the greater number in each set.', 'Tap the circle under the greater number of each pair.', 'tick'),
        (min, 'Cross (✗) the smaller number in each set.', 'Tap the circle under the smaller number of each pair.', 'cross')):
    options = []
    for side, sets in enumerate(REVISION):
        for row, (left, right) in enumerate(sets):
            pick = wanted(left, right)
            for column, number in ((side * 2, left), (side * 2 + 1, right)):
                # the mark goes in the small circle under the picture, as it is printed, not over the number
                options.append((REVISION_X[column], REVISION_Y[row], 5.6, 4.6, number == pick, str(number)))
    QUESTIONS.setdefault(104, []).append(choose(title, say, [8.0, 12.0, 86.0, 82.0], options, mark=mark))


# ---------- "Circle the correct option" on the Money page 111 (printed 112) ----------
QUESTIONS.setdefault(111, []).append(choose(
    'Circle the correct option.', 'Look at the money in each box, then tap what it is worth.',
    [8.0, 26.5, 85.0, 22.0], [
        (17.5, 45.1, 8.5, 4.0, True, 'Rs. 1'), (27.3, 45.1, 8.5, 4.0, False, 'Rs. 2'),
        (46.2, 45.1, 8.5, 4.0, True, 'Rs. 5'), (55.8, 45.1, 8.5, 4.0, False, 'Rs. 2'),
        (73.8, 45.1, 9.0, 4.0, True, 'Rs. 10'), (84.9, 45.1, 9.0, 4.0, False, 'Rs. 20')]))


# ---------------------------------------------------------------------------
# The writing worksheets that questions-maxford-maths4.js does not hold: each asks the child to write in
# printed boxes, so the whole exercise is given to the pencil. The cover and the contents (1-4) print
# nothing to write and are left out.
W_FULL = (5.0, 13.0, 90.0, 77.0)
W_LOWER = (5.0, 42.0, 90.0, 48.0)
COUNT_SAY = 'Count the beads, then write the number of tens and ones.'
ORDER_SAY = 'Look at the numbers given and write the one that is missing.'
NAME_SAY = 'Read each number and write its name on the line beside it.'
ADD_SAY = 'Count both groups, then write the numbers and the total.'
TAKE_SAY = 'Count what is left after the crossed-out ones, then write the answer.'
SOLID_SAY = 'Say the name of the shape, look at the things shaped like it, then trace and colour it.'
WRITE_PAGES = {
    33: ('Count the beads in ones and tens, then trace the numbers.', COUNT_SAY),
    34: ('How many tens and ones are there? Write the number.', COUNT_SAY),
    37: ('What comes before, after and between?', ORDER_SAY),
    38: ('Write the missing numbers in the counting sequence.', ORDER_SAY),
    40: ('Write the numbers in words.', NAME_SAY),
    42: ('Write the numbers in words.', NAME_SAY),
    44: ('Write the number names for the following numbers.', NAME_SAY),
    58: ('Learn, trace and colour the sphere.', SOLID_SAY),
    73: ('What comes before, after and between?', ORDER_SAY),
    80: ('Trace and write numbers in words.', NAME_SAY),
    82: ('Write the number names for the following numbers.', NAME_SAY),
    88: ('Learn, trace and colour the cube.', SOLID_SAY),
    91: ("Count aloud the beads, learn and write 'ty' numbers.", COUNT_SAY),
    92: ("Count aloud the beads and write 'ty' numbers.", COUNT_SAY),
    94: ('Learn, trace and colour the pyramid.', SOLID_SAY),
    95: ('Count, add and write.', ADD_SAY, W_LOWER),
    96: ('Count, add and write.', ADD_SAY),
    97: ('Count the objects, add the numbers and find the total.', ADD_SAY),
    98: ('Count, add and draw circles.', 'Count both groups, draw that many circles and write the total.'),
    99: ('Count, subtract and write.', TAKE_SAY, W_LOWER),
    100: ('Subtract and write in each box.', TAKE_SAY),
    101: ('Look at the caterpillar and write the numbers.',
          'Write how many parts there are, how many are crossed out and how many are left.'),
    102: ('Learn, trace and colour the cuboid.', SOLID_SAY),
    107: ('Write the missing numbers from 1 to 50.', ORDER_SAY),
    108: ('Write forward counting from 1 to 50.', 'Write the numbers in order, from 1 up to 50.'),
    109: ('Colour the picture.', 'Find the hour hand and the minute hand, then colour the clock.'),
    110: ('Draw the hands on each clock to show the time.',
          'Read the time under each clock, then draw its hour hand and minute hand.'),
}
for page, entry in WRITE_PAGES.items():
    crop = entry[2] if len(entry) > 2 else W_FULL
    QUESTIONS.setdefault(page, []).append({
        'type': 'question', 'kind': 'write', 'title': entry[0], 'say': entry[1],
        'button': {'x': 50.0, 'y': round(crop[1] - 2.6, 2)},
        'crop': {'x': crop[0], 'y': crop[1], 'w': crop[2], 'h': crop[3]}
    })



def build():
    body = json.dumps({str(p): qs for p, qs in sorted(QUESTIONS.items())}, indent=1, ensure_ascii=False)
    OUT.write_text('// Generated by tools/make_maxford_maths4.py: the colour, match, choose and writing exercises\n'
                   '// of Maxford Global Qaida 4+ Maths that questions-maxford-maths4.js does not hold itself.\n'
                   'export default ' + body + ';\n', encoding='utf-8')
    print('wrote', OUT.name, len(QUESTIONS), 'pages')


if __name__ == '__main__':
    build()

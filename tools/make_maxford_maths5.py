"""The printed exercises of Maxford Global Qaida 5+ Maths (Prep) that are not writing or tracing: the
match, choose and colour pages. The writing and shape-tracing exercises stay in
books/questions-maxford-maths5.js, which loads what this writes; the end-of-book checklist comes from
books/checklists.js.

Boxes are in % of the page, read off the printed page itself. Writes books/questions-maxford-maths5-extra.js.

    py tools/make_maxford_maths5.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'books/questions-maxford-maths5-extra.js'

RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, PINK = (
    '#e63946', '#f4a261', '#f9c74f', '#43aa8b', '#4aa3df', '#7b5ea7', '#ff8fab')
MANY = [RED, ORANGE, YELLOW, GREEN, BLUE, PURPLE, PINK]


def box(b):
    return {'x': b[0], 'y': b[1], 'w': b[2], 'h': b[3]}


def pad(b, m=0.6):
    """A colour part needs a little of the page around the drawing, so that the fill has somewhere
    outside the outline to start from."""
    return [round(b[0] - m, 2), round(b[1] - m, 2), round(b[2] + 2 * m, 2), round(b[3] + 2 * m, 2)]


def choose(title, say, crop, options, button=None, mark=None):
    q = {
        'type': 'question', 'kind': 'choose', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'options': [{'x': o[0], 'y': o[1], 'w': o[2], 'h': o[3], 'correct': o[4], 'label': o[5]}
                    for o in options]
    }
    if mark:
        q['mark'] = mark
    return q


def match(title, say, dots, crop, button=None):
    return {
        'type': 'question', 'kind': 'match', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]} if button else
                  {'x': round(crop[0] + crop[2] / 2, 2), 'y': round(max(crop[1] - 2.2, 2), 2)},
        'crop': box(crop),
        'dots': dots
    }


def part(name, b, colours, outline=None):
    """A thin printed outline is not always a wall the fill can stop at, so a plain shape (a balloon, a
    square, a triangle) names its outline and keeps the ink inside that shape instead."""
    p = {'part': name, 'box': box(b if outline else pad(b)), 'colours': colours}
    if outline:
        p['outline'] = outline
    return p


def colour(title, say, parts, crop, button):
    return {
        'type': 'question', 'kind': 'colour', 'title': title, 'say': say,
        'button': {'x': button[0], 'y': button[1]},
        'crop': box(crop),
        'parts': [part(*p) for p in parts]
    }


questions = {}

# ---------------------------------------------------------------------------
# Page 9: "Match the numerals with the number words." Four numerals down each side and eight word cards
# in the middle, each card with a tab on both of its ends: the numerals on the left use the left tab and
# the ones on the right use the right tab.
WORDS_8 = {'three': 55.2, 'five': 60.0, 'eight': 64.4, 'one': 69.2,
           'six': 73.9, 'nine': 78.6, 'two': 83.2, 'seven': 87.9}
LEFT_8 = [('7', 'seven', 57.5), ('6', 'six', 67.1), ('8', 'eight', 76.4), ('9', 'nine', 85.6)]
RIGHT_8 = [('5', 'five', 57.5), ('1', 'one', 67.1), ('2', 'two', 76.4), ('3', 'three', 85.6)]
questions[8] = [match(
    'Match the numerals with the number words.',
    'Join each numeral to the word that says it.',
    [d for numeral, word, y in LEFT_8
     for d in ({'id': numeral, 'x': 17.3, 'y': y}, {'id': numeral, 'x': 43.0, 'y': WORDS_8[word]})]
    + [d for numeral, word, y in RIGHT_8
       for d in ({'id': numeral, 'x': 83.8, 'y': y}, {'id': numeral, 'x': 56.9, 'y': WORDS_8[word]})],
    [5.0, 52.5, 92.0, 37.0], (70.0, 50.8))]

# Page 51: "Colour the balloon with the greater number 'red' and the smaller one 'blue'."
BALLOONS = [
    ('68', [10.23, 76.53, 8.23, 6.3], BLUE), ('69', [18.85, 74.53, 8.23, 6.3], RED),
    ('67', [31.85, 79.68, 8.31, 6.3], RED), ('66', [40.46, 77.68, 8.31, 6.3], BLUE),
    ('63', [53.54, 76.53, 8.23, 6.3], BLUE), ('64', [62.08, 74.53, 8.31, 6.3], RED),
    ('61', [75.15, 79.68, 8.31, 6.3], RED), ('60', [83.77, 77.68, 8.23, 6.3], BLUE),
]
questions[50] = [colour(
    "Colour the balloon with the greater number 'red' and the smaller one 'blue'.",
    'In each pair, the bigger number is red and the smaller one is blue.',
    [(f'balloon {name}', b, [c], 'ellipse') for name, b, c in BALLOONS],
    [7.0, 72.0, 88.0, 18.0], (55.0, 70.0))]

# Page 72: "Match the ordinal numbers." 1st to 10th down the left, the words in a jumble down the right.
ROWS_71 = [17.6, 25.0, 32.5, 39.9, 47.4, 54.8, 62.4, 69.8, 77.2, 84.7]
WORDS_71 = ['seventh', 'third', 'ninth', 'tenth', 'eighth', 'second', 'fourth', 'first', 'sixth', 'fifth']
ORDER_71 = [7, 5, 1, 6, 9, 8, 0, 4, 2, 3]   # the row each of 1st…10th goes with
questions[71] = [match(
    'Match the ordinal numbers.',
    'Join each ordinal numeral to its word.',
    [d for i, right in enumerate(ORDER_71)
     for d in ({'id': WORDS_71[right], 'x': 20.1, 'y': ROWS_71[i]},
               {'id': WORDS_71[right], 'x': 68.8, 'y': ROWS_71[right]})],
    [5.0, 14.0, 92.0, 75.0], (55.0, 12.0))]

# Page 70: "Colour the picture according to the positions indicated." Ten leaves in a row, of which the
# fifth and the ninth are the ones to colour; a stroke on any other leaf is not taken.
questions[69] = [colour(
    'Colour the picture according to the positions indicated: fifth, ninth.',
    'Count the leaves and colour the fifth one and the ninth one.',
    [('the fifth leaf', [41.92, 79.56, 7.77, 8.31], MANY),
     ('the ninth leaf', [75.31, 79.56, 7.77, 8.31], MANY)],
    [5.0, 75.0, 92.0, 15.0], (12.0, 73.5))]

# Page 83: "Match each object to its relevant shape."
ROWS_82 = [20.8, 32.9, 45.7, 58.2, 70.8, 83.2]
SHAPES_82 = ['sphere', 'cube', 'cuboid', 'cone', 'cylinder', 'pyramid']
ORDER_82 = [2, 4, 0, 1, 5, 3]   # ball, dice, book, ice cream, tin, tent
questions[82] = [match(
    'Match each object to its relevant shape.',
    'Join each solid shape to the thing that is shaped like it.',
    [d for i, right in enumerate(ORDER_82)
     for d in ({'id': SHAPES_82[i], 'x': 41.0, 'y': ROWS_82[i]},
               {'id': SHAPES_82[i], 'x': 73.5, 'y': ROWS_82[right]})],
    [5.0, 13.0, 92.0, 77.0], (60.0, 11.2))]

# Page 117: "Order the months from January to December by drawing a line to connect the red dots in the
# correct order." One printed red dot for each month, so every dot but January's and December's is the
# end of one line and the start of the next, and carries both of their names.
MONTH_DOTS = {
    'September': (33.8, 52.9), 'January': (30.1, 59.4), 'February': (28.2, 65.9),
    'June': (29.5, 72.4), 'May': (31.0, 78.8), 'April': (33.1, 85.2),
    'August': (67.9, 52.9), 'July': (71.6, 59.4), 'October': (73.3, 65.9),
    'November': (72.0, 72.4), 'December': (70.7, 78.8), 'March': (68.6, 85.2),
}
MONTHS = ['January', 'February', 'March', 'April', 'May', 'June',
          'July', 'August', 'September', 'October', 'November', 'December']
questions[116] = [match(
    'Order the months from January to December.',
    'Join the red dots from January all the way to December.',
    [{'ids': [f'{a}-{b}' for a, b in zip(MONTHS, MONTHS[1:]) if month in (a, b)],
      'x': MONTH_DOTS[month][0], 'y': MONTH_DOTS[month][1]} for month in MONTHS],
    [5.0, 48.0, 92.0, 42.0], (50.0, 46.0))]

# ---------------------------------------------------------------------------
# Page 36: "Look at the objects in the cupboard and colour the option that describes the position of
# each object." Three questions, the same three word cards under each.
PLACES = (('top', 13.0, 10.5), ('middle', 25.0, 10.9), ('bottom', 37.3, 10.8))
CUPBOARD = [('apple', 68.7, 'top', 69.5), ('butterfly', 76.8, 'middle', 77.6),
            ('pear', 84.8, 'bottom', 85.6)]
questions[35] = [
    choose('Look at the objects in the cupboard and colour the option that describes the position.',
           f'Where is the {thing}? Choose the word that says it.',
           [8.0, 64.5, 88.0, 25.0],
           [(x, y, w, 3.1, place == right, place) for place, x, w in PLACES],
           (54.0, button))
    for thing, y, right, button in CUPBOARD
]

# Page 37: "Tick (✓) the correct picture." Three questions, each with two pictures and a box beside each.
BEFORE_AFTER = [
    ('Who is before Asad?', 78.0, 0, 79.0),
    ('Who is after Asad?', 82.0, 1, 83.0),
    ('Who is between Amna and Hamza?', 86.1, 0, 87.1),
]
WHO = [('Amna', 71.2), ('Hamza', 81.7)]
questions[36] = [
    choose('Tick (✓) the correct picture.', question,
           [5.0, 50.0, 92.0, 40.0],
           [(x, y, 3.8, 2.6, side == right, name) for side, (name, x) in enumerate(WHO)],
           (62.0, button), 'tick')
    for question, y, right, button in BEFORE_AFTER
]

# Page 94: "Count and write the numbers. Then tick (✓) whether each number is even or odd."
# Ten groups in two columns; every group on the left is an even number and every one on the right is odd.
EVEN_ODD_ROWS = [(22.9, 26.5), (37.8, 41.4), (52.6, 56.2), (67.5, 71.1), (82.3, 85.9)]
EVEN_ODD_COLUMNS = ((39.2, True), (81.9, False))   # x of the printed rings, and whether that side is even
questions[93] = [choose(
    'Count and write the numbers. Then tick (✓) whether each number is even or odd.',
    'Count each group, then tick Even or Odd for it.',
    [8.0, 15.0, 88.0, 75.0],
    [(x, y, 2.4, 1.8, even == is_even, f'{"left" if even else "right"} {row + 1} '
      f'{"Even" if is_even else "Odd"}')
     for row, (top, bottom) in enumerate(EVEN_ODD_ROWS)
     for x, even in EVEN_ODD_COLUMNS
     for y, is_even in ((top, True), (bottom, False))],
    (62.0, 12.5), 'tick')]

# Page 95: "Colour the flowers with even numbers 'red' and odd numbers 'yellow'."
FLOWERS = [
    ('1', [12.2, 20.7, 14.8, 13.5]), ('6', [33.5, 20.7, 14.1, 13.5]),
    ('3', [52.4, 20.5, 14.3, 13.4]), ('7', [72.6, 20.5, 14.3, 13.4]),
    ('5', [22.1, 44.2, 14.9, 13.7]), ('8', [41.7, 44.2, 15.0, 13.5]),
    ('4', [65.7, 43.8, 15.0, 13.7]), ('2', [17.6, 67.6, 15.0, 13.9]),
    ('9', [43.3, 67.5, 15.0, 13.7]), ('10', [67.6, 67.5, 15.0, 13.7]),
]
questions[94] = [colour(
    "Colour the flowers with even numbers 'red' and odd numbers 'yellow'.",
    'An even number is red and an odd number is yellow.',
    [(f'flower {name}', b, [RED if int(name) % 2 == 0 else YELLOW]) for name, b in FLOWERS],
    [0.0, 14.0, 100.0, 76.0], (60.0, 12.0))]

# Page 109: "Circle the spoon which has more capacity" and "Circle the bowl which has less capacity".
# The "Circle the correct option" sentence under them is left out: its choices are words inside a line of
# running text ("same/less/more"), too small and too close together to circle one of on a tablet.
questions[108] = [
    choose('Circle the spoon which has more capacity.',
           'Which spoon holds more? Circle it.',
           [10.5, 47.5, 38.5, 25.0],
           [(14.1, 59.0, 7.3, 10.9, False, 'the small spoon'),
            (25.7, 58.2, 8.6, 12.4, True, 'the big spoon')],
           (30.0, 45.5)),
    choose('Circle the bowl which has less capacity.',
           'Which bowl holds less? Circle it.',
           [51.5, 47.5, 39.0, 25.0],
           [(53.8, 57.9, 20.5, 10.8, False, 'the big bowl'),
            (75.2, 62.7, 10.0, 5.7, True, 'the small bowl')],
           (70.0, 45.5)),
]

# Page 110: "Observe and colour the shapes to complete the patterns." Only the blank shapes at the end of
# each row are coloured; the ones the book has already filled in stay as they are printed.
PATTERNS = [
    ('square', [61.62, 37.11, 8.08, 6.37], RED, 'rectangle'),
    ('circle', [73.31, 37.11, 7.92, 6.19], YELLOW, 'ellipse'),
    ('triangle', [52.31, 48.21, 8.15, 6.37], GREEN, 'triangle'),
    ('rectangle', [62.31, 48.27, 15.54, 6.25], BLUE, 'rectangle'),
    ('star', [79.92, 48.45, 7.54, 5.94], RED, None),
    ('first triangle', [61.92, 59.43, 8.0, 6.25], YELLOW, 'triangle'),
    ('second triangle', [73.62, 59.43, 7.92, 6.25], YELLOW, 'triangle'),
    ('first circle', [55.0, 70.59, 7.92, 6.25], BLUE, 'ellipse'),
    ('long rectangle', [65.62, 70.59, 11.77, 6.25], GREEN, 'rectangle'),
    ('second circle', [80.15, 70.59, 7.85, 6.25], BLUE, 'ellipse'),
    ('left triangle', [50.23, 81.69, 8.0, 6.25], GREEN, 'triangle'),
    ('right triangle', [61.92, 81.69, 7.92, 6.25], GREEN, 'triangle'),
    ('last square', [73.54, 81.75, 7.85, 6.19], RED, 'rectangle'),
]
questions[109] = [colour(
    'Observe and colour the shapes to complete the patterns.',
    'Carry each pattern on: colour the empty shapes the colour that comes next.',
    [(name, b, [c], shape) for name, b, c, shape in PATTERNS],
    [0.0, 33.0, 100.0, 57.0], (60.0, 31.0))]

OUT.write_text(
    '// Generated by tools/make_maxford_maths5.py: the match, choose and colour exercises of\n'
    '// Maxford Global Qaida 5+ Maths. The writing exercises are in questions-maxford-maths5.js.\n'
    'export default ' + json.dumps({str(k): v for k, v in sorted(questions.items())},
                                   ensure_ascii=False, indent=1) + ';\n',
    encoding='utf-8')
print(f'{OUT.name}: {len(questions)} pages')

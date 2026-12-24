"""The printed exercises of Maxford Global Qaida 4+ English (Simply Phonics Step B) that are not writing:
match and choose. The tracing exercises stay in books/questions-maxford-english4.js, which loads what this writes.

Boxes are in % of the page, read off the printed page itself. Writes books/questions-maxford-english4-extra.js.

    py tools/make_maxford_english4.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'books/questions-maxford-english4-extra.js'

# Where the dot beside a word goes: clear of the longest word printed on any of these pages
# ("water bottle" reaches 38.6) and well short of the printed dot column (66.9 at the nearest).
WORD_X = 42.0


def box(b):
    return {'x': b[0], 'y': b[1], 'w': b[2], 'h': b[3]}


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


questions = {}

# ---------------------------------------------------------------------------
# "Read aloud the names of … and match them with the pictures."
#
# Every one of these pages is printed the same way: five words down the left, five pictures down the right,
# and one printed dot beside each picture. The child joins a word to its picture, so a dot goes beside each
# word as well. ROWS holds the printed dot of each row as (y, x) — on most pages the column is straight, but
# on page 17 the five dots were set at slightly different x, so each row keeps its own.
#
# PAIRS gives, for each word in printed order, the row its picture is in (counting from the top, from 0).
NAME_MATCH = {
    9: ('animals', [(22.6, 68.9), (38.4, 68.9), (55.3, 68.9), (69.4, 68.9), (85.5, 68.9)],
        ['cow', 'cat', 'dog', 'goat', 'horse'], [3, 0, 4, 2, 1]),
    17: ('animals', [(22.6, 75.3), (38.4, 78.1), (55.2, 76.7), (69.4, 76.7), (85.4, 73.9)],
         ['monkey', 'giraffe', 'lion', 'elephant', 'tiger'], [2, 0, 3, 4, 1]),
    27: ('birds', [(22.6, 78.3), (38.3, 78.3), (54.0, 78.3), (69.7, 78.3), (85.9, 78.3)],
         ['crow', 'parrot', 'pigeon', 'hen', 'sparrow'], [2, 0, 3, 4, 1]),
    35: ('birds', [(22.6, 78.3), (38.3, 78.3), (54.0, 78.3), (69.7, 78.3), (85.4, 78.3)],
         ['duck', 'peacock', 'eagle', 'owl', 'ostrich'], [1, 3, 4, 0, 2]),
    45: ('vegetables', [(22.6, 76.3), (38.3, 76.3), (54.0, 76.3), (69.7, 76.3), (85.5, 76.3)],
         ['onion', 'carrot', 'tomato', 'peas', 'potato'], [3, 4, 1, 2, 0]),
    53: ('vegetables', [(22.6, 76.3), (38.3, 76.3), (54.0, 76.3), (69.7, 76.3), (85.4, 76.3)],
         ['spinach', 'cucumber', 'cauliflower', 'turnip', "lady's finger"], [1, 2, 0, 4, 3]),
    63: ('fruits', [(22.6, 76.3), (38.3, 76.3), (54.0, 76.3), (69.7, 76.3), (85.4, 76.3)],
         ['grapes', 'bananas', 'orange', 'apple', 'mango'], [4, 3, 1, 0, 2]),
    71: ('fruits', [(22.6, 75.0), (38.3, 75.0), (54.0, 75.0), (69.7, 75.0), (85.4, 75.0)],
         ['cherry', 'guava', 'pear', 'strawberry', 'watermelon'], [4, 0, 3, 1, 2]),
    81: ('body parts', [(22.6, 68.9), (38.4, 68.9), (54.5, 68.9), (69.4, 68.9), (85.5, 68.9)],
         ['eye', 'ear', 'nose', 'mouth', 'hair'], [2, 0, 3, 4, 1]),
    89: ('body parts', [(21.0, 70.5), (36.8, 70.5), (53.6, 70.5), (67.8, 70.5), (84.6, 70.5)],
         ['hand', 'leg', 'knee', 'arm', 'foot'], [2, 0, 3, 4, 1]),
    99: ('transport', [(21.0, 66.9), (36.8, 66.9), (53.7, 66.9), (67.8, 66.9), (83.8, 66.9)],
         ['car', 'bus', 'bicycle', 'motorbike', 'van'], [1, 2, 0, 4, 3]),
    103: ('transport', [(21.0, 68.9), (36.8, 68.9), (52.4, 68.9), (67.8, 68.9), (83.8, 68.9)],
          ['truck', 'train', 'boat', 'ship', 'aeroplane'], [1, 3, 4, 2, 0]),
    115: ('school belongings', [(23.8, 68.9), (39.3, 68.9), (54.6, 68.9), (69.5, 68.9), (83.8, 68.9)],
          ['bag', 'book', 'pencil', 'eraser', 'water bottle'], [1, 3, 0, 4, 2]),
    121: ('personal belongings', [(23.8, 68.9), (39.3, 68.9), (54.6, 68.9), (69.5, 68.9), (83.8, 68.9)],
          ['tooth brush', 'comb', 'shoes', 'towel', 'nail cutter'], [2, 3, 4, 0, 1]),
}
# The two pages whose printed line is shorter keep their own wording.
NAME_TITLE = {
    81: 'Read aloud names of body parts and match with pictures.',
    89: 'Read aloud names of body parts and match with pictures.',
    99: 'Read aloud transport names and match with pictures.',
    103: 'Read aloud transport names and match with pictures.',
    115: 'Read aloud the names of school belongings and match with pictures.',
    121: 'Read aloud the names of personal belongings and match with pictures.',
}

for page, (subject, rows, words, picture_of) in NAME_MATCH.items():
    dots = []
    for word, row, picture in zip(words, rows, picture_of):
        dots.append({'id': word, 'x': WORD_X, 'y': row[0]})
        dots.append({'id': word, 'x': rows[picture][1], 'y': rows[picture][0]})
    top = round(rows[0][0] - 8, 2)
    questions[page] = [match(
        NAME_TITLE.get(page, f'Read aloud the names of the {subject} and match them with the pictures.'),
        f'Say each word out loud, then join it to its picture.',
        dots,
        [8.0, top, 88.0, round(min(94.0, rows[-1][0] + 8) - top, 2)])]

# ---------------------------------------------------------------------------
# The Opposite Words and Action Words pages, all six printed to the same plan.
#
# Top half: four picture cards in two columns with a printed red dot between them — the top left word goes with
# the bottom right one, and the bottom left with the top right, on every page. Bottom half: three picture cards,
# of which the ones that show someone doing something are circled.
OPPOSITE_DOTS = {'tl': (37.42, 27.47), 'tr': (63.08, 27.47), 'bl': (37.42, 49.51), 'br': (63.12, 49.51)}
# (top left, bottom left, top right, bottom right), then the three action cards with the two to circle marked.
OPPOSITES = {
    23: (('hot', 'open', 'close', 'cold'), ('jumping', True), ('playground', False), ('clapping', True)),
    41: (('sit', 'happy', 'sad', 'stand'), ('eating', True), ('drinking', True), ('food', False)),
    59: (('old', 'wet', 'dry', 'young'), ('smiling', True), ('toys', False), ('crying', True)),
    77: (('on', 'day', 'night', 'off'), ('sleeping', True), ('soap', False), ('washing hands', True)),
    93: (('push', 'go', 'stop', 'pull'), ('running', True), ('footpath', False), ('walking', True)),
    111: (('front', 'full', 'empty', 'back'), ('reading', True), ('colour pencils', False), ('writing', True)),
}
# The three action cards, measured off the printed pages; the label under each is taken in with it.
ACTION_CARDS = {
    23: [(9.8, 69.9, 23.5, 19.0), (38.8, 69.9, 23.9, 19.0), (67.8, 70.0, 23.8, 19.0)],
    41: [(9.8, 70.0, 23.3, 19.0), (38.8, 69.9, 23.7, 19.0), (67.8, 69.9, 23.7, 19.0)],
    59: [(10.0, 70.0, 23.2, 19.0), (38.8, 70.0, 23.5, 19.0), (68.0, 70.0, 23.3, 19.0)],
    77: [(9.9, 70.0, 23.2, 19.0), (39.0, 70.0, 23.2, 19.0), (68.1, 70.0, 23.2, 19.0)],
    93: [(9.8, 70.0, 23.3, 19.0), (39.0, 69.9, 23.2, 19.0), (68.2, 70.0, 23.1, 19.0)],
    111: [(10.0, 70.1, 23.0, 19.0), (39.0, 70.0, 23.2, 19.0), (68.2, 70.1, 23.0, 19.0)],
}

for page, (words, *cards) in OPPOSITES.items():
    top_left, bottom_left, top_right, bottom_right = words
    questions[page] = [
        match('Read aloud the opposite words and match with the correct ones.',
              'Say the two words that are opposites, then join them.',
              [{'id': top_left, 'x': OPPOSITE_DOTS['tl'][0], 'y': OPPOSITE_DOTS['tl'][1]},
               {'id': top_left, 'x': OPPOSITE_DOTS['br'][0], 'y': OPPOSITE_DOTS['br'][1]},
               {'id': bottom_left, 'x': OPPOSITE_DOTS['bl'][0], 'y': OPPOSITE_DOTS['bl'][1]},
               {'id': bottom_left, 'x': OPPOSITE_DOTS['tr'][0], 'y': OPPOSITE_DOTS['tr'][1]}],
              [8.0, 14.0, 87.0, 48.0]),
        choose('Identify and circle only the pictures that show action words.',
               'Circle the pictures that show somebody doing something.',
               [7.0, 64.0, 88.0, 26.0],
               [(c[0], c[1], c[2], c[3], correct, label)
                for c, (label, correct) in zip(ACTION_CARDS[page], cards)]),
    ]

# ---------------------------------------------------------------------------
# The Phonics pages: "Circle the pictures that begin with the sound /x/" and the two that ask for a tick.
# Each box is the printed picture itself, measured off the page and listed left to right.
# The pages' other exercises are writing ones, and stay out of here.
#
# Page 57's "Match each letter with the correct picture" is left out: it prints two k's and two l's over
# lemon, kiwi, lamp and leaf, so the second k has no picture of its own to go to.
SOUNDS = {
    13: [('Circle the pictures that begin with the sound /a/.', [7.0, 12.5, 88.0, 26.0], None, [
        (9.9, 14.7, 18.1, 14.9, True, 'alligator'), (26.2, 25.3, 14.6, 11.2, False, 'star'),
        (41.5, 14.7, 18.2, 16.3, False, 'tree'), (63.1, 25.2, 11.1, 11.2, True, 'arrow'),
        (77.8, 17.3, 13.1, 11.8, True, 'apple')])],
    21: [('Circle the pictures that begin with the sound /c/.', [7.0, 11.5, 88.0, 26.0], None, [
        (10.0, 13.6, 16.8, 16.6, True, 'cow'), (26.5, 27.2, 11.9, 8.1, False, 'almond'),
        (43.4, 17.7, 13.3, 16.1, False, 'balloon'), (63.7, 14.7, 11.6, 13.0, True, 'cat'),
        (81.8, 20.3, 8.0, 15.3, True, 'candle')]),
         ("Tick (\u2713) the pictures that begin with the letter 'D'.", [7.0, 38.0, 88.0, 34.0], 'tick', [
             (9.6, 42.6, 19.8, 12.8, True, 'deer'), (21.1, 57.1, 19.8, 12.8, True, 'donkey'),
             (40.3, 43.8, 19.8, 12.8, False, 'butterfly'), (60.2, 56.9, 19.8, 12.8, True, 'doll'),
             (71.0, 42.6, 19.8, 12.8, False, 'cake')])],
    39: [('Circle the pictures that begin with the sound /h/.', [5.0, 44.0, 90.0, 29.0], None, [
        (7.3, 49.4, 17.9, 8.9, True, 'hat'), (25.3, 58.5, 15.0, 10.4, False, 'butterfly'),
        (43.1, 47.1, 16.3, 13.2, True, 'house'), (63.2, 56.6, 13.8, 13.3, True, 'hand'),
        (79.5, 47.5, 11.5, 13.6, False, 'watch')])],
    49: [('Circle the pictures that begin with the sound /j/.', [8.0, 42.0, 87.0, 31.0], None, [
        (11.2, 45.7, 9.2, 11.0, True, 'juice'), (19.9, 52.8, 16.8, 17.2, False, 'lion'),
        (40.7, 45.0, 22.7, 14.2, True, 'jeep'), (64.7, 58.9, 11.0, 11.0, False, 'ink'),
        (73.2, 45.8, 17.0, 11.9, True, 'jacket')])],
    57: [('Circle the pictures that begin with the sound /l/.', [7.0, 43.0, 89.0, 30.0], None, [
        (9.2, 46.0, 15.8, 10.2, True, 'log'), (29.4, 52.8, 11.9, 14.1, False, 'axe'),
        (46.2, 46.3, 14.4, 11.0, True, 'lemon'), (65.3, 58.0, 11.2, 8.6, False, 'star'),
        (81.4, 46.0, 11.3, 13.5, True, 'lamp')])],
    67: [('Circle the pictures that begin with the sound /m/.', [7.0, 11.5, 88.0, 29.0], None, [
        (9.2, 15.3, 16.2, 8.6, True, 'mat'), (26.6, 23.5, 15.7, 14.3, False, 'tree'),
        (47.5, 14.2, 11.6, 13.5, True, 'monkey'), (63.8, 23.1, 9.5, 14.1, False, 'rabbit'),
        (77.6, 13.8, 12.8, 11.9, True, 'moon')])],
    75: [('Circle the pictures that begin with the sound /o/.', [7.0, 11.5, 88.0, 24.0], None, [
        (10.5, 15.4, 12.1, 10.1, True, 'orange'), (24.5, 27.2, 11.8, 10.8, False, 'apple'),
        (38.3, 13.4, 14.7, 18.0, True, 'ox'), (54.9, 26.3, 15.9, 11.7, True, 'octopus'),
        (72.8, 14.3, 15.4, 12.9, False, 'melon')]),
         ('Circle the pictures that begin with the sound /p/.', [7.0, 40.0, 88.0, 33.0], None, [
             (9.3, 45.5, 14.8, 11.9, True, 'pumpkin'), (25.8, 56.5, 14.4, 13.3, True, 'panda'),
             (41.4, 45.0, 15.3, 11.7, False, 'tortoise'), (59.1, 59.1, 14.4, 10.9, True, 'peach'),
             (78.2, 42.8, 11.9, 14.7, False, 'ostrich')])],
    85: [('Tick (\u2713) the pictures that begin with the sound /q/.', [7.0, 11.0, 88.0, 34.0], 'tick', [
        (9.6, 14.3, 19.8, 12.7, True, 'quilt'), (21.2, 28.8, 19.8, 12.7, False, 'deer'),
        (40.4, 15.5, 19.8, 12.7, False, 'apple'), (60.2, 28.8, 19.8, 12.7, True, 'quail'),
        (71.0, 14.3, 19.8, 12.7, False, 'doll')])],
    97: [('Circle the pictures that begin with the sound /s/.', [7.0, 11.5, 88.0, 25.0], None, [
        (9.3, 13.8, 13.5, 11.1, True, 'sun'), (24.9, 16.8, 18.2, 16.2, False, 'tree'),
        (46.1, 15.2, 13.9, 8.4, True, 'spider'), (65.2, 19.5, 7.3, 12.5, False, 'pen'),
        (78.3, 14.1, 12.0, 11.2, True, 'snail')]),
         ("Circle the pictures that begin with the letter 'Uu'.", [7.0, 48.5, 88.0, 25.0], None, [
             (10.5, 52.8, 13.7, 11.2, True, 'umbrella'), (25.8, 60.0, 10.9, 10.0, False, 'soap'),
             (41.3, 52.6, 20.8, 12.4, True, 'utensils'), (64.4, 60.0, 13.3, 9.9, False, 'octopus'),
             (80.1, 52.2, 9.7, 11.0, True, 'urn')])],
    107: [('Circle the pictures that begin with the sound /v/.', [7.0, 11.5, 88.0, 29.0], None, [
        (10.4, 16.8, 8.2, 12.6, True, 'vase'), (24.2, 27.0, 15.4, 10.9, True, 'van'),
        (48.2, 14.6, 8.5, 17.8, False, 'zebra'), (65.3, 21.4, 7.8, 16.1, True, 'violin'),
        (77.0, 16.6, 12.4, 12.8, True, 'vest')])],
    119: [('Circle the pictures that begin with the sound /x/.', [7.0, 11.0, 88.0, 17.0], None, [
        (9.5, 13.5, 10.0, 11.5, True, 'x-ray'), (26.0, 18.4, 9.0, 9.0, False, 'arrow'),
        (42.8, 14.4, 15.3, 9.3, True, 'xylophone'), (63.5, 20.1, 8.9, 6.9, False, 'star'),
        (76.4, 13.0, 13.8, 11.7, False, 'ship')]),
          ('Circle the pictures that begin with the sound /y/.', [6.0, 29.5, 88.0, 18.0], None, [
              (8.8, 32.0, 18.2, 11.9, True, 'yak'), (29.5, 36.9, 11.0, 8.1, False, 'doll'),
              (44.6, 32.4, 12.9, 9.0, True, 'yo-yo'), (61.3, 37.3, 12.7, 7.7, False, 'bird'),
              (79.2, 32.6, 11.2, 9.2, True, 'ball of yarn')]),
          ("Circle the pictures that begin with the letter 'z'.", [7.0, 50.5, 88.0, 21.0], None, [
              (9.3, 54.1, 15.4, 12.9, True, 'zebra'), (27.2, 61.4, 10.3, 7.0, False, 'almond'),
              (45.5, 54.3, 9.0, 10.4, True, 'zip'), (63.1, 58.4, 9.2, 11.0, False, 'juice'),
              (80.4, 55.1, 8.9, 9.5, True, 'zero')])],
}

for page, exercises in SOUNDS.items():
    for title, crop, mark, options in exercises:
        say = ('Tap each picture whose name starts with that sound.' if mark is None
               else 'Tap each picture whose name starts with that sound to tick it.')
        questions.setdefault(page, []).append(choose(title, say, crop, options, mark=mark))

# Page 39's first exercise is printed as a colouring one: four outlined gift bags, each holding a picture.
questions.setdefault(39, []).insert(0, {
    'type': 'question', 'kind': 'colour',
    'title': 'Colour the gifts with pictures that begin with the sound /g/.',
    'say': 'Pick a colour, then colour only the gifts whose picture begins with the sound /g/.',
    'button': {'x': 88.0, 'y': 10.0},
    'crop': box([7.0, 14.6, 88.0, 27.4]),
    'parts': [
        {'part': 'guava gift', 'box': box([9.2, 15.8, 19.5, 17.6]),
         'colours': ['#e63946', '#f4a261', '#f9c74f', '#43aa8b', '#4aa3df', '#7b5ea7', '#ff8fab']},
        {'part': 'grapes gift', 'box': box([51.1, 15.0, 19.5, 17.6]),
         'colours': ['#e63946', '#f4a261', '#f9c74f', '#43aa8b', '#4aa3df', '#7b5ea7', '#ff8fab']},
    ],
})

# ---------------------------------------------------------------------------
# The Review pages, first exercise: four pictures, each over the same four letter pairs, of which one is right.
# LETTER_X holds the left edge and width of every printed pair, read off the page, four to a picture.
REVIEW_LETTERS = {
    22: (25.0, ['Aa', 'Bb', 'Cc', 'Dd'], [0, 6, 11, 13],
         [(12.2, 2.8), (16.9, 2.5), (21.2, 2.7), (25.6, 2.8), (32.5, 2.8), (37.2, 2.5), (41.4, 2.7), (45.8, 2.8),
          (52.7, 2.8), (57.4, 2.5), (61.6, 2.7), (66.1, 2.8), (73.0, 2.8), (77.6, 2.5), (81.8, 2.8), (86.4, 2.8)]),
    40: (25.1, ['Ee', 'Ff', 'Gg', 'Hh'], [3, 6, 8, 13],
         [(12.8, 2.3), (16.9, 1.9), (20.3, 3.1), (25.2, 2.5), (33.1, 2.3), (37.2, 1.8), (40.5, 3.1), (45.5, 2.5),
          (53.3, 2.2), (57.4, 1.8), (60.8, 3.0), (65.7, 2.5), (73.6, 2.2), (77.6, 1.9), (81.0, 3.1), (85.9, 2.5)]),
    58: (25.1, ['Ii', 'Jj', 'Kk', 'Ll'], [2, 7, 9, 12],
         [(13.6, 1.7), (17.2, 2.0), (21.3, 2.5), (25.7, 1.4), (33.8, 1.6), (37.5, 2.0), (41.5, 2.4), (45.9, 1.4),
          (54.0, 1.7), (57.7, 2.0), (61.8, 2.4), (66.2, 1.4), (74.3, 1.7), (77.9, 2.1), (82.1, 2.4), (86.4, 1.4)]),
    76: (25.1, ['Mm', 'Nn', 'Oo', 'Pp'], [0, 7, 10, 13],
         [(10.7, 3.8), (16.2, 2.7), (20.5, 3.2), (25.4, 2.5), (31.8, 3.8), (37.3, 2.8), (41.7, 3.2), (46.5, 2.5),
          (52.9, 3.8), (58.5, 2.7), (62.8, 3.2), (67.6, 2.5), (74.1, 3.8), (79.6, 2.7), (83.9, 3.2), (88.8, 2.5)]),
}
REVIEW_TITLE = {22: 'Look at each picture and circle the letter it begins with.',
                40: 'Look at each picture and encircle the correct letter it starts with.',
                58: 'Look at each picture and circle the letter it begins with.',
                76: 'Look at each picture and encircle the correct letter it starts with.'}

for page, (y, letters, right, groups) in REVIEW_LETTERS.items():
    options = [(round(x - 1.2, 2), round(y - 1.5, 2), round(w + 2.4, 2), 4.2, i in right, letters[i % 4])
               for i, (x, w) in enumerate(groups)]
    questions.setdefault(page, []).append(choose(
        REVIEW_TITLE[page], 'Say the name of each picture, then tap the letter it starts with.',
        [7.0, 12.5, 88.0, 16.0], options, button=(88.0, 10.6)))

# The Review pages' second exercise on the first three of them: four columns of four pictures on a white card,
# of which the ones that start with the column's letter are circled. Each picture sits in its own quarter of
# the card, so the quarters are the places to tap: they cover the card with nothing in between.
COLUMN_CARDS = [5.5, 28.1, 50.8, 73.4]
COLUMNS = {
    22: [[('apple', True), ('football', False), ('aeroplane', True), ('ant', True)],
         [('bus', True), ('ball', True), ('carrot', False), ('bear', True)],
         [('cat', True), ('bananas', False), ('cow', True), ('car', True)],
         [('dog', True), ('duck', True), ('drum', True), ('doll', True)]],
    40: [[('egg', True), ('elephant', True), ('envelope', True), ('ball', False)],
         [('frog', True), ('fan', True), ('flower', True), ('car', False)],
         [('grapes', True), ('giraffe', True), ('guitar', True), ('hat', False)],
         [('apple', False), ('house', True), ('helicopter', True), ('horse', True)]],
    58: [[('ice cream', True), ('igloo', True), ('iguana', True), ('apple', False)],
         [('jeep', True), ('jelly', True), ('jug', True), ('ball', False)],
         [('kite', True), ('key', True), ('kangaroo', True), ('pear', False)],
         [('lion', True), ('leaf', True), ('ladder', True), ('fish', False)]],
}

for page, columns in COLUMNS.items():
    options = []
    for left, column in zip(COLUMN_CARDS, columns):
        for i, (label, correct) in enumerate(column):
            options.append((round(left + 1.0 + (i % 2) * 9.95, 2), 40.6 + (i // 2) * 10.8,
                            9.95, 10.8, correct, label))
    questions.setdefault(page, []).append(choose(
        'Look at the pictures in each column. Circle the pictures that begin with the same letter.',
        'In each column, tap the pictures whose names start with the letter at the top.',
        [4.0, 36.0, 92.0, 36.0], options, button=(50.0, 33.6)))

# Page 76's second exercise and page 98's: a printed dot under each picture of the top row and over each of the
# bottom row, and a line from a picture to the one that starts with the same sound.
SOUND_PAIRS = {
    76: ('Match the letters with the pictures.', (41.75, 62.98), [7.0, 31.0, 88.0, 42.0], (88.0, 29.6),
         [('peacock', 19.73, 'pigeon', 19.73), ('melon', 37.88, 'moon', 36.54),
          ('octopus', 59.31, 'orange', 58.31), ('newspaper', 80.81, 'nuts', 80.85)]),
    98: ('Match the pictures that begin with the same sound.', (50.76, 59.79), [5.0, 38.5, 90.0, 34.0], (88.0, 36.4),
         [('racket', 15.46, 'ring', 67.04), ('snail', 32.65, 'sun', 84.54), ('tub', 49.85, 'tower', 32.65),
          ('umbrella', 67.04, 'urn', 15.46), ('quail', 84.54, 'quilt', 49.85)]),
}
for page, (title, (top_y, bottom_y), crop, button, pairs) in SOUND_PAIRS.items():
    dots = []
    for name, top_x, _, bottom_x in pairs:
        dots.append({'id': name, 'x': top_x, 'y': top_y})
        dots.append({'id': name, 'x': bottom_x, 'y': bottom_y})
    questions.setdefault(page, []).append(match(
        title, 'Say the two names that start with the same sound, then join them.', dots, crop, button))

# Page 98's first exercise: five pictures, each over two letter pairs.
questions.setdefault(98, []).insert(0, choose(
    'Encircle the correct letter that matches the beginning sound of each picture.',
    'Say the name of each picture, then tap the letter it starts with.',
    [8.0, 15.0, 85.0, 20.0],
    [(13.6, 29.1, 7.2, 4.2, True, 'Qq'), (20.9, 29.1, 5.1, 4.2, False, 'Rr'),
     (31.0, 29.1, 5.1, 4.2, False, 'Ss'), (36.6, 29.1, 5.1, 4.2, True, 'Tt'),
     (47.1, 29.1, 5.1, 4.2, True, 'Rr'), (52.7, 29.1, 5.1, 4.2, False, 'Ss'),
     (63.5, 29.1, 5.1, 4.2, True, 'Ss'), (69.2, 29.1, 5.1, 4.2, False, 'Tt'),
     (79.5, 29.1, 5.1, 4.2, False, 'Tt'), (85.2, 29.1, 5.7, 4.2, True, 'Uu')],
    button=(88.0, 12.8)))

# ---------------------------------------------------------------------------
# Page 120: nine pictures in a grid of three, each over four letters in printed boxes.
# The ship (over w x y z) and the blue nought (over v w x y) are left out: neither has its own letter there.
P120_X = {'col1': [(13.3, 'v'), (19.9, 'w'), (26.2, 'x'), (32.3, 'y')],
          'col2': [(42.2, 'w'), (48.4, 'x'), (54.4, 'y'), (61.2, 'z')],
          'col3': [(70.9, 'w'), (77.1, 'x'), (83.3, 'y'), (89.8, 'z')]}
P120 = [((0, 'col1'), 'v'), ((0, 'col3'), 'y'),
        ((1, 'col2'), 'y'), ((1, 'col3'), 'z'),
        ((2, 'col1'), 'v'), ((2, 'col2'), 'x'), ((2, 'col3'), 'z')]
P120_Y = (28.5, 48.7, 68.6)
options = []
for (row, col), right in P120:
    for x, letter in P120_X[col]:
        options.append((round(x - 2.6, 2), round(P120_Y[row] - 2.2, 2), 5.2, 4.4, letter == right, letter))
questions[120] = [choose('Circle the correct first letter for each picture.',
                         'Say the name of each picture, then tap the letter it starts with.',
                         [7.0, 13.0, 88.0, 58.0], options, button=(88.0, 10.6))] + questions.get(120, [])

# ---------------------------------------------------------------------------
# Page 124: nine pictures, each over the five vowels. Page 125: six pictures, each under two consonants.
# Page 134: six pictures, each over two names.
VOWEL_X = [[(13.55, 'a'), (17.95, 'e'), (21.9, 'i'), (25.75, 'o'), (30.1, 'u')],
           [(42.95, 'a'), (47.45, 'e'), (51.35, 'i'), (55.25, 'o'), (59.5, 'u')],
           [(72.3, 'a'), (76.85, 'e'), (80.7, 'i'), (84.55, 'o'), (88.9, 'u')]]
VOWEL_Y = (52.6, 70.4, 87.5)
VOWELS = [['a', 'i', 'e'], ['e', 'u', 'o'], ['i', 'a', 'o']]   # apple igloo egg / elephant umbrella orange / ink ant owl
options = []
for row, (y, right_row) in enumerate(zip(VOWEL_Y, VOWELS)):
    for col, right in enumerate(right_row):
        for x, letter in VOWEL_X[col]:
            options.append((round(x - 2.0, 2), round(y - 2.0, 2), 4.0, 4.0, letter == right, letter))
questions[124] = [choose('Choose the beginning vowel sound for each picture.',
                         'Say the name of each picture, then tap the vowel it starts with.',
                         [7.0, 39.0, 88.0, 51.0], options, button=(88.0, 36.4))]

questions[125] = [choose('Choose the correct beginning consonant letter and fill in the blanks.',
                         'Say the word, then tap the letter it starts with.',
                         [7.0, 59.5, 88.0, 32.5],
                         [(16.2, 60.0, 4.7, 4.5, True, 'C'), (23.0, 60.0, 3.9, 4.5, False, 'B'),
                          (43.7, 60.0, 4.4, 4.5, False, 'D'), (50.5, 60.0, 3.8, 4.5, True, 'F'),
                          (71.2, 60.0, 4.2, 4.5, True, 'H'), (77.6, 60.0, 4.2, 4.5, False, 'K'),
                          (16.1, 75.3, 4.9, 4.5, True, 'J'), (23.1, 75.3, 3.8, 4.5, False, 'L'),
                          (43.6, 75.3, 4.6, 4.5, False, 'N'), (50.5, 75.3, 3.8, 4.5, True, 'L'),
                          (70.6, 75.3, 5.3, 4.5, False, 'M'), (77.8, 75.3, 3.9, 4.5, True, 'P')],
                         button=(50.0, 54.5))]

questions[134] = [choose('Encircle the correct name for each picture.',
                         'Say what is in the picture, then tap its name.',
                         [7.0, 40.0, 88.0, 54.0],
                         [(16.5, 55.5, 9.0, 4.9, False, 'boy'), (16.3, 59.6, 9.2, 4.2, True, 'doll'),
                          (40.7, 55.5, 18.5, 5.0, True, 'elephant'), (42.4, 59.6, 14.8, 4.9, False, 'giraffe'),
                          (73.6, 55.5, 10.9, 4.2, False, 'bear'), (74.7, 59.6, 8.7, 4.2, True, 'fish'),
                          (14.7, 85.1, 14.8, 4.2, True, 'grapes'), (16.0, 88.4, 12.5, 4.2, False, 'olives'),
                          (46.1, 84.3, 10.2, 4.2, False, 'foot'), (45.5, 88.4, 11.2, 4.2, True, 'hand'),
                          (72.6, 84.3, 13.8, 5.0, True, 'inkpot'), (74.1, 89.2, 10.5, 3.4, False, 'vase')],
                         button=(88.0, 37.6))]

# ---------------------------------------------------------------------------
# The writing worksheets that questions-maxford-english4.js does not hold. The cover and contents (1-4)
# and the letter-name chart to read aloud (122) print nothing to write and are left out.
W_FULL = [5.0, 13.0, 90.0, 77.0]
BLEND = 'Say each letter sound, blend them together, then write the word on its lines.'
WRITE_PAGES = {
    5: ('Trace the letters and say the sounds.', 'Say the sound of each letter while you trace it.'),
    31: ('Write the beginning sound for each picture.',
         "Say each picture name, write its first letter, then write 'F' to finish the words."),
    123: ('Say the sound and write the uppercase and lowercase letters.',
          'Say each letter sound, then write the letter capital and small.'),
    126: ('Sound out the letters and write the words.', BLEND),
    127: ('Sound out the letters and write the words.', BLEND),
    128: ('Sound out the letters and write the words.', BLEND),
    129: ('Sound out the letters and write the words.', BLEND),
    130: ('Sound out the letters and write the words.', BLEND),
    131: ('Write the correct beginning, middle or ending sound.',
          'Say each picture name, then write the letter that is missing.'),
    132: ('Choose the correct word from the box and write it under its picture.',
          'Say each picture name, find its word in the box, then write it on the lines.'),
    133: ('Choose the correct word from the box and write it under its picture.',
          'Say each picture name, find its word in the box, then write it on the lines.'),
    135: ('Look at each picture and write its name.', 'Say the name of each picture, then write it on its lines.'),
    136: ('Write the capital (uppercase) and small (lowercase) letters.',
          'Write every letter from Aa to Zz on the lines.'),
}
for page, (title, say) in WRITE_PAGES.items():
    questions.setdefault(page, []).append({
        'type': 'question', 'kind': 'write', 'title': title, 'say': say,
        'button': {'x': 50.0, 'y': 10.4}, 'crop': box(W_FULL)
    })


OUT.write_text(
    '// Generated by tools/make_maxford_english4.py: the match, choose and writing exercises of\n'
    '// Maxford Global Qaida 4+ English that questions-maxford-english4.js does not hold itself.\n'
    'export default ' + json.dumps({str(k): v for k, v in sorted(questions.items())}, indent=1) + ';\n',
    encoding='utf-8')
print(f'{OUT.name}: {len(questions)} pages')

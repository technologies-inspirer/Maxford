"""The printed exercises of Maxford Global Qaida 5+ English (Prep) that are not writing: the match and
choose pages. The writing exercises stay in books/questions-maxford-english5.js, which loads what this
writes.

Boxes are in % of the page, read off the printed page itself. Writes books/questions-maxford-english5-extra.js.

    py tools/make_maxford_english5.py
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / 'books/questions-maxford-english5-extra.js'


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


def pairs(left_x, right_x, rows_y, pairing, names):
    """Two printed columns of dots, one row each. pairing[i] is the row on the right that the left-hand
    row i goes with, counting from the top, from 0."""
    dots = []
    for i, right in enumerate(pairing):
        dots.append({'id': names[i], 'x': left_x, 'y': rows_y[i]})
        dots.append({'id': names[i], 'x': right_x, 'y': rows_y[right]})
    return dots


questions = {}

# ---------------------------------------------------------------------------
# Page 19 (reader page 18): "Write the names of the animals and match them with their babies."
# Five animals down the left with a printed purple dot each, five babies down the right with a green one.
# The names stay written on the printed lines; only the joining is done here.
ROWS_18 = [20.8, 35.7, 50.6, 65.4, 80.3]
questions[18] = [match(
    'Write the names of the animals and match them with their babies.',
    'Join each animal to its baby.',
    pairs(42.9, 64.0, ROWS_18, [1, 0, 3, 4, 2], ['cat', 'dog', 'hen', 'cow', 'goat']),
    [5.0, 13.0, 90.0, 76.0], (62.0, 11.2))]

# Page 45: "Match the birds with their names." Six pictures down the left, six names down the right.
ROWS_44 = [19.2, 31.8, 44.3, 56.9, 69.5, 82.0]
questions[44] = [match(
    'Match the birds with their names.',
    'Join each bird to its name.',
    pairs(27.1, 73.0, ROWS_44, [3, 4, 0, 5, 2, 1],
          ['pigeon', 'duck', 'crow', 'eagle', 'hen', 'parrot']),
    [5.0, 12.0, 92.0, 78.0], (62.0, 10.2))]

# Page 69: "Match the fruits with the correct number of seeds."
ROWS_68 = [22.6, 49.6, 76.6]
questions[68] = [match(
    'Match the fruits with the correct number of seeds.',
    'Join each fruit to the number of seeds it has.',
    pairs(32.7, 67.5, ROWS_68, [2, 0, 1], ['orange', 'watermelon', 'mango']),
    [1.0, 12.0, 98.0, 78.0], (62.0, 10.2))]

# Page 75: "Draw a line to match the masculine to feminine and trace the words."
# The tracing stays printed; the joining is done here.
ROWS_73 = [28.6, 42.8, 57.0, 71.2, 85.4]
questions[73] = [match(
    'Draw a line to match the masculine to feminine.',
    'Join each word to the one for a girl or a woman.',
    pairs(33.0, 63.9, ROWS_73, [1, 0, 4, 2, 3],
          ['grandfather', 'cock', 'uncle', 'brother', 'bull']),
    [5.0, 17.0, 92.0, 73.0], (62.0, 15.2))]

# Page 109: "Match each animal with its home and write the names."
ROWS_106 = [29.4, 48.5, 67.6, 86.8]
questions[106] = [match(
    'Match each animal with its home.',
    'Join each animal to the place it lives in.',
    pairs(33.0, 66.9, ROWS_106, [2, 3, 1, 0], ['spider', 'lion', 'fish', 'cow']),
    [1.0, 13.0, 98.0, 77.0], (62.0, 11.2))]

# ---------------------------------------------------------------------------
# Page 81: "Tick the correct position word." Six sentences, each with two words stacked in a printed
# table; the child ticks the empty box beside the right one. Each sentence is its own question, so that
# the picture that answers it is the one on screen.
#   (sentence, empty box x, box width, top row y, bottom row y, row height, which is right, crop)
POSITION = [
    ('The bird is … the nest.', 21.3, 3.4, 14.5, 16.6, 2.2, 'in', ('in', 'under'),
     [5.0, 13.0, 44.0, 25.0]),
    ('The shoes are … the bed.', 24.4, 3.4, 39.4, 41.6, 2.3, 'under', ('on', 'under'),
     [5.0, 38.0, 44.0, 24.0]),
    ('The clock is … the wall.', 22.8, 3.4, 64.1, 66.2, 2.2, 'on', ('in', 'on'),
     [5.0, 62.5, 44.0, 24.5]),
    ('The book is … the table.', 69.2, 3.4, 14.5, 16.6, 2.2, 'on', ('in', 'on'),
     [52.0, 13.0, 45.0, 25.0]),
    ('The toys are … the box.', 71.4, 3.4, 39.4, 41.6, 2.3, 'in', ('on', 'in'),
     [52.0, 38.0, 45.0, 24.0]),
    ('I am … the blanket.', 60.4, 3.4, 64.1, 66.2, 2.2, 'under', ('under', 'in'),
     [52.0, 62.5, 45.0, 24.5]),
]
questions[79] = [
    choose('Tick the correct position word.',
           'Look at the picture, then tick the box beside the right word.',
           crop,
           [(x, top, w, h, words[0] == right, words[0]),
            (x, bottom, w, h, words[1] == right, words[1])],
           (round(crop[0] + crop[2] - 3.0, 2), round(crop[1] - 1.8, 2)), 'tick')
    for sentence, x, w, top, bottom, h, right, words, crop in POSITION
]

# ---------------------------------------------------------------------------
# Page 127: "Tick the correct picture." Five questions about the Occupations paragraph, each with two
# pictures and an empty box in front of each.
OCCUPATIONS = [
    ('Who teaches us?', 49.3, 0),
    ('Who sells things?', 57.9, 1),
    ('Who cuts hair?', 66.5, 0),
    ('Who fixes taps?', 75.1, 1),
    ('Who treats illness?', 83.6, 0),
]
OCC_X = (46.2, 70.6)
questions[124] = [choose(
    'Tick the correct picture.',
    'Read each question, then tick the box beside the picture that answers it.',
    [5.0, 46.0, 92.0, 44.0],
    [(OCC_X[side], y, 4.6, 3.7, side == right, f'{question} {side + 1}')
     for question, y, right in OCCUPATIONS for side in (0, 1)],
    (75.0, 44.3), 'tick')]

# ---------------------------------------------------------------------------
# Page 128: "Choose the correct option." Three sentences with a blank, and the words printed on cards in
# two columns beside them. The word is still written on the printed line; here the right card is circled.
OPTION_X = ((67.6, 10.7), (80.0, 10.8))
OPTION_ROWS = [
    ('My school is … my house.', 65.2, ('near', 'far'), 0, [6.0, 64.0, 86.0, 8.0], (58.0, 62.0)),
    ('The building of my school is … .', 73.4, ('little', 'big'), 1, [6.0, 72.4, 86.0, 8.0], None),
    ('My school has … classrooms.', 81.6, ('many', 'few'), 0, [6.0, 80.6, 86.0, 8.0], None),
]
questions[125] = [
    choose('Choose the correct option.', f'Read “{sentence}” and choose the word that finishes it.',
           crop,
           [(OPTION_X[side][0], y, OPTION_X[side][1], 5.7, side == right, words[side])
            for side in (0, 1)],
           button)
    for sentence, y, words, right, crop, button in OPTION_ROWS
]

# Page 112's "Tick (✓) if it is a sentence and cross (✗) if it is not" is left out: it prints one box for
# each of its eighteen lines, and the child puts a tick in some and a cross in others. A choose question
# makes one mark, so there is no honest way to set that page.

# ---------------------------------------------------------------------------
# The writing worksheets. Each of these pages asks the child to write in printed boxes or on printed
# lines, so the whole exercise is given to the pencil, as the Prep Urdu book does. The pages left out
# print nothing to write: the cover and contents (1, 2), the charts to read aloud (3, 5, 6, 19, 21, 23,
# 25, 27, 29, 32, 33, 35, 37, 39, 41, 65, 89, 99), the phoneme and grapheme lesson (11), the vowels to
# colour (7) and the two pages that want a tick on some lines and a cross on others (109, and the ticking
# half of 126).
FULL = [5.0, 13.0, 90.0, 77.0]
LOWER = [5.0, 42.0, 90.0, 48.0]
BOTTOM = [5.0, 60.0, 90.0, 30.0]
READ_WRITE = 'Read each one aloud, then write it on the line beside it.'
NAMES = 'Say the name of each picture, then write it on its line.'
SOUND_WORDS = 'Say each picture name aloud, then write the missing letters of the word.'
SENTENCES = 'Read the sentence, then write it again on the line below it.'
WRITE_PAGES = {
    4: ('Say the sound of each letter and write the letter name in lowercase and uppercase.',
        'Say each sound, then write the letter small and capital.'),
    8: ('Write down the vowels and consonants in small letters.', 'Write each vowel and each consonant in its own box.'),
    10: ('Write down the sky letters, grass letters and root letters.', 'Write each letter under the heading it belongs to.'),
    17: ('Read and write the names of the animals and their babies.', READ_WRITE),
    20: ('Write the CVC words in the boxes.', 'Say each picture name, then write its three letters in the boxes.'),
    22: ('Read and circle, then read, tick and write.', 'Circle or tick the right word, then write it on the line.'),
    24: ('Read and circle, then sort out the words according to the given sounds.',
         'Circle the words that have the sound, then write each word under its ending.'),
    26: ('Look at the pictures and write the words.', NAMES),
    28: ('Circle the letters to make words and write them.', 'Circle the letters that make the word, then write the word.'),
    30: ('Read, match and write. Read and tick.', 'Write each word on its line, then tick the sentence that is true.'),
    31: ('Fill in the blanks with the correct vowels.', SOUND_WORDS),
    34: ('Encircle the word that matches the picture, then write four words for each sound.',
         'Circle the right word, then write your own words for ai, ay and a_e.'),
    36: ('Encircle the words that have the long /e/ sound, then find them in the word search.',
         'Circle each long /e/ word, then look for it in the letter square.'),
    38: ('Colour the correct letters, then write the words.', 'Colour the letters that make the word, then write the word.'),
    40: ('Read the poem, underline the "oa" words and choose the correct words to fill in the blanks.',
         'Underline every oa word, then write the right word in each blank.'),
    42: ('Read, encircle and write, then sort the words according to the given sounds.',
         'Circle the right word, write it, then write each word under its sound.'),
    43: ('Read and write the names of the birds.', READ_WRITE),
    45: ('Read and write the "sh" words having /sh/ as the beginning sound.', SOUND_WORDS),
    46: ('Read and write the "sh" words having /sh/ as the ending sound.', SOUND_WORDS),
    47: ('Read and write the "ch" words having /ch/ as the beginning sound.', SOUND_WORDS),
    48: ('Read and write the "ch" words having /ch/ as the ending sound.', SOUND_WORDS),
    49: ('Read and write the "th" words having /th/ as the beginning sound.', SOUND_WORDS),
    50: ('Read and write the "th" words having /th/ as the ending sound.', SOUND_WORDS),
    51: ('Read and write the "wh" words having /wh/ as the beginning sound.', SOUND_WORDS),
    52: ('Read and write the digraph /ph/ to complete the words.', SOUND_WORDS),
    53: ('Write the names of the objects that begin with "sh" or end with "sh".', NAMES),
    54: ('Write the names of the objects that begin with "ch" or end with "ch".', NAMES),
    55: ('Write the names of the objects that begin with "th" or end with "th".', NAMES),
    56: ('Write "wh" words and "ph" words.', NAMES),
    57: ('Read and write the names of the vegetables.', READ_WRITE),
    58: ('Read and write the names of the green vegetables.', READ_WRITE),
    59: ('Read and write the double-consonant words.', READ_WRITE),
    60: ('Write the names of the pictures having double consonants.', NAMES),
    61: ('Read and write the double-vowel words.', READ_WRITE),
    62: ('Write the names of the pictures having double vowels.', NAMES),
    63: ('Read and write the words having silent letters.', READ_WRITE),
    64: ('Write the missing silent letters to complete the words.', SOUND_WORDS),
    66: ('Write "a" or "an" according to each picture.', 'Say each picture name, then write a or an in front of it.'),
    67: ('Read and write the names of the fruits.', READ_WRITE),
    69: ('Sort the naming words and write them in the correct columns.',
         'Read each word, then write it under Person, Animal, Thing or Place.'),
    70: ('Read and write some more examples of singular and plural.', READ_WRITE, LOWER),
    71: ('Make the plural.', 'Count the things in the picture, then write the plural word.'),
    72: ('Read the masculine and feminine words.', 'Read each word aloud, then join the ones that go together.', LOWER),
    74: ('Trace the opposite of each word in the circle.', 'Trace the word in the circle that means the opposite.', LOWER),
    75: ('Read and write the opposite words.', READ_WRITE),
    76: ('Write some action words.', 'Look at the picture and write the action words you can see.', BOTTOM),
    77: ('Read and write the verbs and perform the given actions.', READ_WRITE),
    78: ('Fill in the blanks with "in", "on" or "under".',
         'Look at each picture, then write in, on or under in the blank.', LOWER),
    80: ('Look and write the correct describing word.',
         'Choose the word that describes the picture and write it in the blank.', LOWER),
    81: ('Write the correct describing words.', 'Choose a word from the top and write it beside its picture.'),
    82: ('Join these words to make compound words.', 'Add the two words together and write the new word.', LOWER),
    83: ('Join these words to make compound words.', 'Add the two words together and write the new word.'),
    84: ('Read and write the names of land transport.', READ_WRITE),
    85: ('Read and write the names of air and water transport.', READ_WRITE),
    88: ('Write "This is a/an" or "That is a/an" for each picture.',
         'Look at how near the thing is, then write the sentence under it.'),
    92: ('Write "These are" or "Those are" for each picture.',
         'Look at how near the things are, then write the sentence under them.'),
    93: ('Fill in the blanks with "It" and "Its".', 'Write It or Its in each blank.', BOTTOM),
    94: ('Read and write the sentences with "It" and "Its".', SENTENCES),
    95: ('Write "I" or "My" correctly.', 'Write I or My in each blank.', LOWER),
    96: ('Read and write the sentences with "I" and "My".', SENTENCES),
    97: ('Write "You" or "Your" correctly.', 'Write You or Your in each blank.', LOWER),
    98: ('Read and write the sentences with "You" and "Your".', SENTENCES),
    100: ('Write "He/his" or "She/her" correctly.', 'Write He, his, She or her in each blank.'),
    101: ('Write "they/their" and "we/our" to complete the sentences.',
          'Write they, their, we or our in each blank.', LOWER),
    102: ('Read and write the sentences with "They/their" and "We/our".', SENTENCES),
    103: ('Write "is", "are" or "am" to complete the sentences.', 'Write is, are or am in each blank.', LOWER),
    104: ('Write "is", "am" or "are" to complete the sentences.', 'Write is, am or are in each blank.'),
    105: ('Read and write sentences about animals and their homes.', SENTENCES),
    107: ('Answer the following questions.', 'Read each question, then write your answer on the line.', LOWER),
    108: ('Answer the following questions.', 'Read each question, then write your answer on the line.', LOWER),
    110: ('Put a full stop or a question mark at the end of each sentence.',
          'Read the sentence, then write . or ? in the box at its end.', LOWER),
    114: ('Read and write the sentences about your family.', SENTENCES),
    115: ('Read and write the sentences about yourself.', 'Read each sentence and fill in the blank about you.'),
    116: ('Read and write the names of the seasons.', NAMES),
    117: ('Read and write the sentences about seasons.', SENTENCES),
    118: ('Read and write the names of the days of the week.', READ_WRITE, LOWER),
    123: ('Fill in the blanks about the five senses.',
          'Read the paragraph, then write the body part in each blank.', LOWER),
    126: ('Write the names of your family members.',
          'Read the paragraph, then write who each one is in your family.', LOWER),
    127: ('Look at the picture and complete the sentences using the word bank.',
          'Choose a word from the bank and write it in each blank.'),
    128: ('Complete the sentences using your creativity.', 'Look at the picture and finish each sentence yourself.'),
    129: ('Look at the picture and complete the sentences using the word bank.',
          'Choose a word from the bank and write it in each blank.'),
    130: ('Complete the sentences using your creativity.', 'Look at the picture and finish each sentence yourself.'),
    131: ('Write about your father.', 'Answer each question about your father on the lines.'),
    132: ('Write about your mother.', 'Answer each question about your mother on the lines.'),
    133: ('Write about your friend.', 'Answer each question about your friend on the lines.'),
}
for page, entry in WRITE_PAGES.items():
    title, say = entry[0], entry[1]
    crop = entry[2] if len(entry) > 2 else FULL
    questions.setdefault(page, []).append({
        'type': 'question', 'kind': 'write', 'title': title, 'say': say,
        'button': {'x': 50.0, 'y': round(crop[1] - 2.6, 2)},
        'crop': box(crop)
    })


OUT.write_text(
    '// Generated by tools/make_maxford_english5.py: the match, choose and writing exercises of\n'
    '// Maxford Global Qaida 5+ English that questions-maxford-english5.js does not hold itself.\n'
    'export default ' + json.dumps({str(k): v for k, v in sorted(questions.items())},
                                   ensure_ascii=False, indent=1) + ';\n',
    encoding='utf-8')
print(f'{OUT.name}: {len(questions)} pages')

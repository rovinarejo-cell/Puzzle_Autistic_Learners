import { choices } from './authoring.ts'

const circle = ['Circle', '●', '#ad7800'] as const
const square = ['Square', '■', '#aa4f89'] as const
const triangle = ['Triangle', '▲', '#6265bd'] as const
const diamond = ['Diamond', '◆', '#366aa6'] as const
const blue = ['Blue', '●', '#315c9c'] as const
const orange = ['Orange', '●', '#a34a16'] as const
const green = ['Green', '●', '#307457'] as const
const leaf = ['Leaf', '🌿'] as const
const stone = ['Stone', '🪨'] as const
const shell = ['Shell', '🐚'] as const

export const patternPuzzles = [
  ...choices('pattern', 1, [
    ['pat-01', 'Shape partners', 'Two shapes take turns. Which shape comes next?',
      [circle, square, circle, square, '?'], [square, triangle, circle], 'Circle',
      'Circle and square take turns. After a square comes a circle.', 'Look at the first two shapes.'],
    ['pat-02', 'A colour gap', 'The same colour fills every spot. Which colour is missing?',
      [blue, blue, '?', blue], [green, blue, orange], 'Blue',
      'All the filled spots are blue.', 'Compare the spots on both sides of the gap.'],
    ['pat-03', 'Things on the trail', 'Repeat the three-object group. What comes next?',
      [leaf, stone, shell, leaf, stone, '?'], [shell, leaf, stone], 'Shell',
      'The group is leaf, stone, shell. Its third spot is missing the second time.', 'Read the first three objects as a group.'],
    ['pat-04', 'One more dot', 'Each card gets one more dot. Which card comes next?',
      [['1 dot', '●'], ['2 dots', '●●'], ['3 dots', '●●●'], '?'],
      [['5 dots', '●●●●●'], ['4 dots', '●●●●'], ['2 dots', '●●']], '4 dots',
      'The dot counts go 1, 2, 3, and then 4.', 'Count the dots on the last card and add one.'],
    ['pat-05', 'Match the pair pattern', 'Find another group with the same pattern: two alike, then one different.',
      [circle, circle, square], ['Leaf, stone, leaf', 'Shell, shell, leaf', 'Stone, shell, shell'], 'Shell, shell, leaf',
      'The first two shells match and the leaf is different.', 'Check which two positions match.'],
  ]),
  ...choices('pattern', 2, [
    ['pat-06', 'Pairs of colour', 'Repeat each colour twice before switching. Fill the gap.',
      [orange, orange, blue, '?', orange, orange], [orange, green, blue], 'Blue',
      'The blue pair needs a second blue spot.', 'Which colour has only one spot in its pair?'],
    ['pat-07', 'Every other number', 'The numbers grow by the same amount each time. Fill the gap.',
      ['3', '5', '?', '9', '11'], ['6', '7', '8'], '7',
      'Each step adds two. The number after 5 is 7.', 'Compare 3 with 5 to find the step size.'],
    ['pat-08', 'A shrinking row', 'Each step removes the same number of dots. What comes next?',
      ['8 dots', '6 dots', '4 dots', '?'], ['2 dots', '3 dots', '6 dots'], '2 dots',
      'Each step removes two dots, leaving two after four.', 'Count how many dots were removed between the first two cards.'],
    ['pat-09', 'Turning arrows', 'Move an arrow one quarter turn clockwise each time. Which arrow fills the gap?',
      [['Up', '↑'], ['Right', '→'], '?', ['Left', '←'], ['Up', '↑']],
      [['Left', '←'], ['Up', '↑'], ['Down', '↓']], 'Down',
      'Clockwise from right is down, then left.', 'Think of the order around the edge of a clock.'],
    ['pat-10', 'A shared middle shape', 'Repeat the four-shape group in the same order. Fill the gap.',
      [triangle, circle, diamond, circle, triangle, '?', diamond, circle], [diamond, circle, triangle], 'Circle',
      'The second place in each four-shape group is a circle.', 'Compare the gap with the second shape in the first group.'],
  ]),
  ...choices('pattern', 3, [
    ['pat-11', 'Two changes at once', 'The colours alternate and the shapes cycle through circle, square, triangle. What comes next?',
      ['Blue circle', 'Orange square', 'Blue triangle', 'Orange circle', 'Blue square', '?'],
      ['Orange triangle', 'Blue triangle', 'Orange circle'], 'Orange triangle',
      'Both rules apply: orange follows blue and triangle follows square.', 'Work out colour and shape separately.'],
    ['pat-12', 'Bigger jumps', 'The first jump is +1. Each jump is one bigger than the last. What comes next?',
      ['2', '3', '5', '8', '12', '?'], ['16', '17', '18'], '17',
      'The jumps are +1, +2, +3, +4, then +5, so 12 becomes 17.', 'Find the size of the jump from 8 to 12.'],
    ['pat-13', 'Two rows in turn', 'Read the odd spots as one pattern and the even spots as another. Each adds the same amount within its row. What comes next?',
      ['2', '20', '4', '18', '6', '16', '?'], ['14', '7', '8'], '8',
      'The seventh spot belongs to the odd row, which goes 2, 4, 6, 8.', 'Look at spots 1, 3, and 5 first.'],
    ['pat-14', 'Spot the broken repeat', 'The first three objects make the repeating group. Which numbered spot breaks the rule?',
      ['1: Leaf', '2: Shell', '3: Stone', '4: Leaf', '5: Stone', '6: Stone'],
      ['Spot 4', 'Spot 5', 'Spot 6'], 'Spot 5',
      'Spot 5 should match spot 2, which is a shell.', 'Compare spots 1–3 with spots 4–6, one at a time.'],
    ['pat-15', 'Mirror the shapes', 'The shapes read the same in either direction. Which shape belongs in the gap?',
      [circle, diamond, triangle, square, '?', diamond, circle], [circle, square, triangle], 'Triangle',
      'The third and fifth shapes are the same distance from the middle square.', 'Find the shape opposite the gap across the middle.'],
  ]),
]

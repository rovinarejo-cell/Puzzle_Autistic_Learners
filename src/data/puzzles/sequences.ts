import { choices, ordering } from './authoring.ts'

const seed = ['Seed', '🌰'] as const
const sprout = ['Seedling', '🌱'] as const
const plant = ['Flowering plant', '🌼'] as const
const egg = ['Egg', '🥚'] as const
const chick = ['Chick', '🐤'] as const
const hen = ['Adult chicken', '🐔'] as const

export const sequencePuzzles = [
  ...ordering(1, [
    ['seq-02', 'A plant grows', 'Order the stages of one plant from seed to flower.',
      [plant, seed, sprout], ['Seed', 'Seedling', 'Flowering plant'],
      'The seed sprouts into a seedling before the plant flowers.', 'Which stage can start growing roots first?'],
    ['seq-01', 'Number steps', 'Put the numbers in order from smallest to largest.',
      ['5', '1', '3'], ['1', '3', '5'], '1 is the smallest and 5 is the largest.', 'Start with the smallest number.'],
    ['seq-03', 'A dry pair of hands', 'Order the steps: wash with soap, then rinse, then dry.',
      [['Dry with a towel', '🧻'], ['Rinse off the soap', '🚿'], ['Wash with soap', '🧼']], ['Wash with soap', 'Rinse off the soap', 'Dry with a towel'],
      'Soap goes on before it can be rinsed away. Drying comes after rinsing.', 'What needs to be on your hands before you can rinse it away?'],
    ['seq-04', 'Fill to the top', 'Put the pictures in order as water is added to the cup.',
      [['Full cup', '▉'], ['Empty cup', '□'], ['Half-full cup', '▅']], ['Empty cup', 'Half-full cup', 'Full cup'],
      'Adding water takes the cup from empty through half-full to full.', 'Start with the cup that has no water.'],
  ]),
  ...choices('sequence', 1, [
    ['seq-05', 'What hatches?', 'An egg cracks open, then a young chicken comes out. What is the next picture after the egg?',
      [egg, '?', hen], [hen, chick, egg], 'Chick', 'A chick hatches from an egg and grows into an adult chicken.', 'Look for the baby chicken.'],
  ]),
  ...ordering(2, [
    ['seq-06', 'Down the number line', 'Order the numbers from largest to smallest.',
      ['12', '2', '21', '7'], ['21', '12', '7', '2'],
      '21 is greater than 12, which is greater than 7 and 2.', 'Start at the largest number and move down.'],
    ['seq-07', 'A tower of blocks', 'Start with the bottom. Put the layers in order: red below yellow, yellow below blue, and green above blue.',
      ['Blue', 'Green', 'Red', 'Yellow'], ['Red', 'Yellow', 'Blue', 'Green'],
      'Following the clues upward gives red, yellow, blue, then green.', 'Build upward from the layer below yellow.'],
    ['seq-08', 'The path home', 'Put the stops in order: start at the gate, visit the pond before the tree, and end at the bench.',
      ['Tree', 'Bench', 'Gate', 'Pond'], ['Gate', 'Pond', 'Tree', 'Bench'],
      'The gate and bench fix the ends. The pond comes before the tree.', 'Place the first and last stops before the middle two.'],
    ['seq-09', 'Make an ice cube', 'Order the states from liquid water in the jug to a cube outside the tray.',
      ['Frozen cube in tray', 'Liquid water in tray', 'Cube outside tray', 'Liquid water in jug'],
      ['Liquid water in jug', 'Liquid water in tray', 'Frozen cube in tray', 'Cube outside tray'],
      'Pour first, freeze the water in the tray, then take out the cube.', 'Track the water before and after it freezes.'],
  ]),
  ...choices('sequence', 2, [
    ['seq-10', 'One step before launch', 'For this pretend rocket, the countdown reads 3, 2, 1, launch. Which event comes just before launch?',
      ['Countdown begins at 3', 'Count 2', '?', 'Launch'], ['Count 3', 'Count 1', 'Launch again'], 'Count 1',
      'The last count is 1, immediately before launch.', 'Follow the countdown all the way to its last number.'],
  ]),
  ...ordering(3, [
    ['seq-11', 'Clues out of order', 'Place the cards in a row. Shell is last. Leaf is immediately after stone. Seed is before stone.',
      ['Shell', 'Leaf', 'Stone', 'Seed'], ['Seed', 'Stone', 'Leaf', 'Shell'],
      'Stone and leaf stay together. Seed goes ahead of the pair and shell goes last.', 'Treat stone and leaf as one two-card piece.'],
    ['seq-12', 'Distances along a path', 'Order the markers from nearest to farthest. A metre is 100 centimetres.',
      ['1 metre', '75 centimetres', '2 metres', '40 centimetres'],
      ['40 centimetres', '75 centimetres', '1 metre', '2 metres'],
      'In centimetres the distances are 40, 75, 100, and 200.', 'Change the distances to the same unit before comparing.'],
    ['seq-13', 'Three pictures for a booklet', 'Order the steps. Plan the pages before drawing. Draw before numbering. Number the pages before stacking them. Fasten the stack last.',
      ['Fasten the stack', 'Draw the pictures', 'Stack the pages', 'Plan the pages', 'Number the pages'],
      ['Plan the pages', 'Draw the pictures', 'Number the pages', 'Stack the pages', 'Fasten the stack'],
      'Each clue names the next step after the previous one, ending with fastening.', 'Link the steps that use the same word or object.'],
    ['seq-14', 'Same length, two colours', 'Order from shortest to longest. When two strips have the same length, put blue before green.',
      ['Green 4 cm', 'Blue 4 cm', 'Blue 2 cm', 'Green 6 cm', 'Green 2 cm'],
      ['Blue 2 cm', 'Green 2 cm', 'Blue 4 cm', 'Green 4 cm', 'Green 6 cm'],
      'Length sets the groups. Blue comes first within each tied group.', 'Group equal lengths before using the colour rule.'],
  ]),
  ...choices('sequence', 3, [
    ['seq-15', 'A missing station', 'A cart stops at all five stations once. Pond is first. Tree is just before Hill. Bridge is after Hill. Garden is last. What is the fourth stop?',
      ['Pond', '?', '?', '?', 'Garden'], ['Hill', 'Bridge', 'Tree'], 'Bridge',
      'The middle stops must be Tree, Hill, and Bridge in that order.', 'Place the Tree–Hill pair so there is still room for Bridge.'],
  ]),
]

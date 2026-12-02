import type { PuzzleLevel, RuleAttribute, RuleCard, RuleChangePuzzle, SortRule } from '../../types/puzzles.ts'

type CardFeatures = [colour: string, shape: string, size: string, fill: string, border: string, dots: string]

const cardsByLevel: Record<PuzzleLevel, CardFeatures[]> = {
  1: [
    ['blue', 'circle', 'small', 'plain', 'thin', 'one'],
    ['blue', 'square', 'large', 'striped', 'thick', 'two'],
    ['green', 'circle', 'large', 'striped', 'thin', 'two'],
    ['green', 'triangle', 'small', 'plain', 'thick', 'zero'],
    ['orange', 'square', 'small', 'plain', 'thin', 'zero'],
    ['orange', 'triangle', 'large', 'striped', 'thick', 'one'],
  ],
  2: [
    ['blue', 'triangle', 'large', 'plain', 'thick', 'two'],
    ['blue', 'circle', 'small', 'striped', 'thin', 'one'],
    ['orange', 'triangle', 'small', 'striped', 'thick', 'zero'],
    ['orange', 'square', 'large', 'plain', 'thin', 'one'],
    ['green', 'circle', 'large', 'striped', 'thick', 'two'],
    ['green', 'square', 'small', 'plain', 'thin', 'zero'],
    ['blue', 'square', 'small', 'plain', 'thick', 'one'],
    ['orange', 'circle', 'small', 'striped', 'thin', 'two'],
  ],
  3: [
    ['green', 'circle', 'large', 'plain', 'thick', 'two'],
    ['green', 'triangle', 'small', 'striped', 'thin', 'one'],
    ['blue', 'square', 'large', 'striped', 'thick', 'two'],
    ['blue', 'circle', 'small', 'plain', 'thin', 'zero'],
    ['orange', 'square', 'small', 'striped', 'thick', 'one'],
    ['orange', 'triangle', 'large', 'plain', 'thin', 'zero'],
    ['green', 'square', 'large', 'striped', 'thin', 'zero'],
    ['blue', 'triangle', 'large', 'plain', 'thick', 'one'],
    ['orange', 'circle', 'small', 'plain', 'thick', 'two'],
  ],
}

type Condition = [attribute: RuleAttribute, value: string]
function rule(match: SortRule['match'], ...conditions: Condition[]): SortRule {
  return { match, conditions: conditions.map(([attribute, value]) => ({ attribute, value })) }
}

function matchingCards(cards: RuleCard[], rule: SortRule): string[] {
  return cards.filter(card => {
    const matches = rule.conditions.map(({ attribute, value }) => card[attribute] === value)
    return rule.match === 'all' ? matches.every(Boolean) : matches.some(Boolean)
  }).map(card => card.id)
}

type RuleRow = [id: string, title: string, first: SortRule, next: SortRule, explanation: string, hint: string]

function changes(level: PuzzleLevel, rows: RuleRow[]): RuleChangePuzzle[] {
  const cards = cardsByLevel[level].map(([colour, shape, size, fill, border, dots], index) => ({
    id: String.fromCharCode(65 + index), colour, shape, size, fill, border, dots,
  }))
  return rows.map(([id, title, first, next, explanation, hint]) => ({
    id, domain: 'flexibility', level, title, kind: 'rule-change',
    instruction: 'Choose every card that fits the first rule. Then start with all the cards again and choose every card that fits the new rule.',
    content: { cards, first, next },
    answer: { first: matchingCards(cards, first), next: matchingCards(cards, next) },
    explanation, hint, estimatedInteractionComplexity: 'Apply two rules',
  }))
}

export const flexibilityPuzzles = [
  ...changes(1, [
    ['flx-01', 'From blue to round', rule('all', ['colour', 'blue']), rule('all', ['shape', 'circle']),
      'A blue square leaves the group and a green circle joins. A blue circle fits both rules.', 'After the switch, look only at shape.'],
    ['flx-02', 'Triangles to small cards', rule('all', ['shape', 'triangle']), rule('all', ['size', 'small']),
      'The small triangle can stay, but the large triangle leaves and other small shapes join.', 'After the switch, small cards can be any shape.'],
    ['flx-03', 'Small to striped', rule('all', ['size', 'small']), rule('all', ['fill', 'striped']),
      'The small cards are plain in this set, so the striped group is entirely different.', 'Read the fill on every card when the rule changes.'],
    ['flx-04', 'Borders give way to green', rule('all', ['border', 'thick']), rule('all', ['colour', 'green']),
      'Only the green cards qualify after the switch, whether their borders are thick or thin.', 'Find all the green cards from the full set.'],
    ['flx-05', 'Swap the dot target', rule('all', ['dots', 'one']), rule('all', ['dots', 'two']),
      'The number of dots to match changes from one to two. A card cannot match both counts.', 'Count the dots again using the new target.'],
  ]),
  ...changes(2, [
    ['flx-06', 'Orange to small squares', rule('all', ['colour', 'orange']), rule('all', ['size', 'small'], ['shape', 'square']),
      'The two small squares fit the new rule, even though neither is orange.', 'A card needs both a small size and a square shape.'],
    ['flx-07', 'Two dots or plain fill', rule('all', ['dots', 'two']), rule('any', ['dots', 'two'], ['fill', 'plain']),
      'All cards with two dots stay. Plain cards can now join, even if their dot count is different.', 'Check for cards that have plain fill but do not have two dots.'],
    ['flx-08', 'A new shape for thick edges', rule('all', ['border', 'thick'], ['shape', 'triangle']), rule('all', ['border', 'thick'], ['shape', 'square']),
      'The thick-border condition stays, while the required shape changes from triangle to square.', 'Hold on to one part of the rule and switch the other.'],
    ['flx-09', 'Drop the colour requirement', rule('all', ['colour', 'blue'], ['size', 'small']), rule('all', ['size', 'small']),
      'The small blue cards stay and small cards of other colours join.', 'Compare the two rules. Which requirement disappears?'],
    ['flx-10', 'Keep the shape, narrow the group', rule('all', ['shape', 'circle']), rule('all', ['shape', 'circle'], ['border', 'thin']),
      'The circles stay eligible only if they also have thin borders.', 'After the switch, check the border of every circle.'],
  ]),
  ...changes(3, [
    ['flx-11', 'Either becomes both', rule('any', ['colour', 'green'], ['fill', 'striped']), rule('all', ['colour', 'green'], ['fill', 'striped']),
      'The new rule keeps only cards that are both green and striped. Having just one feature is no longer enough.', 'Find the overlap of the two groups.'],
    ['flx-12', 'Two requirements trade places', rule('all', ['size', 'large'], ['dots', 'two']), rule('all', ['border', 'thick'], ['shape', 'circle']),
      'The large green circle fits both rounds. The small orange circle joins, and the large blue square leaves.', 'Start over with the border and shape. Size and dot count no longer decide.'],
    ['flx-13', 'Trade one route into the group', rule('any', ['colour', 'orange'], ['shape', 'square']), rule('any', ['colour', 'orange'], ['dots', 'zero']),
      'Orange cards still fit. The second way to qualify changes from being a square to having zero dots.', 'Mark the orange cards first, then check the other cards for zero dots.'],
    ['flx-14', 'Both becomes either', rule('all', ['size', 'large'], ['border', 'thick']), rule('any', ['size', 'large'], ['border', 'thick']),
      'Cards that fit both still count. Large cards with thin borders and small cards with thick borders also qualify now.', 'A single matching feature is enough in the new round.'],
    ['flx-15', 'Replace a three-part rule', rule('all', ['fill', 'plain'], ['border', 'thick'], ['dots', 'one']), rule('all', ['fill', 'striped'], ['border', 'thin'], ['dots', 'one']),
      'The dot target stays at one. The fill and border requirements both switch.', 'Find the one-dot cards, then look for both a striped fill and a thin border.'],
  ]),
]

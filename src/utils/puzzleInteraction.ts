import type { ChoicePuzzle, GroupPuzzle, OrderPuzzle, RuleChangePuzzle, RuleCard, SortRule } from '../types/puzzles.ts'

export function evaluateChoice(puzzle: ChoicePuzzle, selection: string): boolean {
  return selection === puzzle.answer
}

export function evaluateGroups(puzzle: GroupPuzzle, placements: Record<string, string>): boolean {
  return Object.keys(placements).length === puzzle.content.length &&
    puzzle.content.every(item => placements[item.label] === puzzle.answer[item.label])
}

export function evaluateOrder(puzzle: OrderPuzzle, slots: readonly (string | null)[]): boolean {
  return slots.length === puzzle.answer.length && puzzle.answer.every((item, index) => slots[index] === item)
}

export function evaluateSort(puzzle: RuleChangePuzzle, round: 'first' | 'next', selected: readonly string[]): boolean {
  const answer = puzzle.answer[round]
  const unique = new Set(selected)
  return unique.size === selected.length && unique.size === answer.length && answer.every(id => unique.has(id))
}

export function placeItem(slots: readonly (string | null)[], item: string, destination: number): (string | null)[] {
  const origin = slots.indexOf(item)
  return slots.map((value, index) => {
    if (index === destination) return item
    if (index === origin) return slots[destination]
    return value
  })
}

export function describeRule(rule: SortRule): string {
  const terms = rule.conditions.map(({ attribute, value }) => {
    if (attribute === 'dots') return `${value} ${value === 'one' ? 'dot' : 'dots'}`
    return `${attribute} is ${value}`
  })
  return terms.join(rule.match === 'all' ? ' and ' : ' or ') + (rule.match === 'any' ? ' (either or both)' : '')
}

export function describeCard(card: RuleCard): string {
  return `${card.size} ${card.colour} ${card.shape}, ${card.fill} fill, ${card.border} border, ${card.dots} ${card.dots === 'one' ? 'dot' : 'dots'}`
}

export function sortCardVisual(card: RuleCard) {
  const glyphs: Record<string, string> = { circle: '●', square: '■', triangle: '▲' }
  const colors: Record<string, string> = { blue: '#315c9c', green: '#307457', orange: '#a34a16' }
  return { label: describeCard(card), visual: { glyph: glyphs[card.shape], color: colors[card.colour], alt: describeCard(card) } }
}

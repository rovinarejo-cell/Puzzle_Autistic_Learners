import type { ChoicePuzzle, OrderPuzzle, PuzzleDomain, PuzzleItem, PuzzleLevel } from '../../types/puzzles.ts'

type ItemInput = string | readonly [label: string, glyph: string, color?: string]

function item(input: ItemInput): PuzzleItem {
  if (typeof input === 'string') return { label: input }
  const [label, glyph, color] = input
  return { label, visual: { glyph, alt: label, color } }
}

export function choices(domain: PuzzleDomain, level: PuzzleLevel, rows: ChoiceRow[]): ChoicePuzzle[] {
  return rows.map(([id, title, instruction, content, options, answer, explanation, hint]) => ({
    id, domain, level, title, instruction, content: content.map(item), options: options.map(item),
    answer, explanation, hint, kind: 'choice', estimatedInteractionComplexity: 'Single choice',
  }))
}

type ChoiceRow = [
  id: string, title: string, instruction: string, content: ItemInput[],
  options: ItemInput[], answer: string, explanation: string, hint: string,
]

export function ordering(level: PuzzleLevel, rows: OrderRow[]): OrderPuzzle[] {
  return rows.map(([id, title, instruction, content, answer, explanation, hint]) => ({
    id, domain: 'sequence', level, title, instruction, content: content.map(item), answer,
    explanation, hint, kind: 'order', estimatedInteractionComplexity: 'Reorder items',
  }))
}

type OrderRow = [
  id: string, title: string, instruction: string, content: ItemInput[],
  answer: string[], explanation: string, hint: string,
]

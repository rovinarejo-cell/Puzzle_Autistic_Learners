import type { Domain } from './exploration.ts'

export type PuzzleDomain = Domain['style']
export type PuzzleLevel = 1 | 2 | 3

export interface PuzzleItem {
  label: string
  visual?: { glyph: string; alt: string; color?: string }
}

interface PuzzleBase {
  id: string
  domain: PuzzleDomain
  level: PuzzleLevel
  title: string
  instruction: string
  explanation: string
  hint: string
  estimatedInteractionComplexity: 'Single choice' | 'Reorder items' | 'Group objects' | 'Apply two rules'
}

export interface ChoicePuzzle extends PuzzleBase {
  kind: 'choice'
  content: PuzzleItem[]
  options: PuzzleItem[]
  answer: string
}

export interface OrderPuzzle extends PuzzleBase {
  kind: 'order'
  content: PuzzleItem[]
  answer: string[]
}

export interface GroupPuzzle extends PuzzleBase {
  kind: 'group'
  content: PuzzleItem[]
  groups: string[]
  answer: Record<string, string>
}

export type RuleAttribute = 'colour' | 'shape' | 'size' | 'fill' | 'border' | 'dots'
export type RuleCard = { id: string } & Record<RuleAttribute, string>
export interface SortRule {
  match: 'all' | 'any'
  conditions: { attribute: RuleAttribute; value: string }[]
}

export interface RuleChangePuzzle extends PuzzleBase {
  kind: 'rule-change'
  domain: 'flexibility'
  content: { cards: RuleCard[]; first: SortRule; next: SortRule }
  answer: { first: string[]; next: string[] }
}

export type Puzzle = ChoicePuzzle | OrderPuzzle | GroupPuzzle | RuleChangePuzzle

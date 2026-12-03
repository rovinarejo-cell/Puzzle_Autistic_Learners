import type { AdaptationRecord, SupportLevel, SupportUsed } from '../../types/adaptation.ts'
import type { Puzzle } from '../../types/puzzles.ts'
import type { ResponseStep } from '../../types/responseHistory.ts'

export const supportNames: Record<SupportLevel, string> = {
  independent: 'Independent',
  'visual-hint': 'Visual hint',
  guided: 'Guided support',
  demonstration: 'Demonstration',
}

export function normalizeSupport(level: AdaptationRecord['supportLevel'] | undefined): SupportLevel {
  return level === 'standard' || level === undefined ? 'independent' : level
}

export type HelpPanel = Exclude<SupportUsed, 'repeat-instruction'>

export function supportOptions(level: SupportLevel): HelpPanel[] {
  switch (level) {
    case 'guided': return ['guided', 'visual-hint', 'demonstration']
    case 'demonstration': return ['demonstration', 'visual-hint', 'guided']
    default: return ['visual-hint', 'guided', 'demonstration']
  }
}

export function guidanceFor(puzzle: Puzzle, step: ResponseStep): string[] {
  if (puzzle.kind === 'group') return [
    'Read the names of the groups.',
    'Choose a picture, then put it in the group that fits.',
    'Check that every picture has a group.',
  ]
  if (puzzle.kind === 'order') return [
    'Read the clue that tells you what order to use.',
    'Find one item and place it. Repeat with the items still to place.',
    'Read the whole order before checking.',
  ]
  if (step === 'alternative-rule') return [
    'Read the rule you used first.',
    'Compare each option with that rule and choose the rule that changes it.',
  ]
  if (puzzle.kind === 'rule-change') return [
    'Read the rule for this round.',
    'Check one card at a time. Put it in the group that matches what you found.',
    'Look over all the cards once more before checking.',
  ]
  return [
    'Read the instruction and find the clue it points to.',
    'Compare each answer choice with the clue, one at a time.',
    'Choose the option that fits, then check your answer.',
  ]
}

const examples = {
  pattern: { items: ['▲', '◆', '▲', '◆'], labels: ['Triangle', 'Diamond', 'Triangle', 'Diamond'], explanation: 'Triangle and diamond take turns. The next shape is a triangle.' },
  sequence: { items: ['3', '6', '9'], labels: ['3', '6', '9'], explanation: 'To put 9, 3, and 6 from smallest to largest, start with 3, then place 6, then 9.' },
  classification: { items: ['◆', '●', '▲'], labels: ['Purple diamond', 'Green circle', 'Green triangle'], explanation: 'For a green group, the circle and triangle fit. The purple diamond goes outside the group.' },
  flexibility: { items: ['◆', '●', '★'], labels: ['Purple diamond', 'Green circle', 'Green star'], explanation: 'With the rule “green”, pick the circle and star. Change the rule to “diamond”, and only the purple diamond fits.' },
}

export function workedExample(puzzle: Puzzle) {
  return examples[puzzle.domain]
}

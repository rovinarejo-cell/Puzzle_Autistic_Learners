import type { AdaptationDecision, AdaptationRule, PerformanceEvidence, SupportLevel } from '../types/adaptation.ts'
import type { Puzzle, PuzzleDomain, PuzzleLevel } from '../types/puzzles.ts'

export interface AdaptationInput {
  domain: PuzzleDomain
  currentDifficulty: PuzzleLevel
  recentHistory: readonly PerformanceEvidence[]
  presentedPuzzleIds: readonly string[]
  library: readonly Pick<Puzzle, 'id' | 'domain' | 'level'>[]
}

export function selectNextPuzzle(input: AdaptationInput): AdaptationDecision {
  const { domain, currentDifficulty, recentHistory, presentedPuzzleIds, library } = input
  const evidence = recentHistory.filter(item => item.domain === domain)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp)).slice(0, 4)
  const correct = evidence.filter(item => item.correct).length
  const firstTry = evidence.filter(item => item.firstAttemptCorrect).length
  const attempts = evidence.reduce((total, item) => total + item.attemptCount, 0)
  const errors = evidence.reduce((total, item) => total + item.incorrectAttemptCount, 0)
  const hints = evidence.reduce((total, item) => total + item.hintCount, 0)
  let rule: AdaptationRule
  let recommendedDifficulty: PuzzleLevel
  let supportLevel: SupportLevel = 'independent'
  let reason: string

  if (evidence.length < 3) {
    rule = 'insufficient-data'
    recommendedDifficulty = 1
    reason = `Level 1 selected because this area has ${evidence.length} of the 3 completed responses needed before adjusting difficulty.`
  } else if (errors >= 2 || hints >= 3) {
    rule = 'additional-support'
    recommendedDifficulty = currentDifficulty === 3 ? 2 : 1
    supportLevel = errors >= 4 || hints >= 5 ? 'demonstration' : 'guided'
    reason = `${currentDifficulty === 1 ? 'Level 1 kept' : `Difficulty lowered to Level ${recommendedDifficulty}`} with an optional ${supportLevel === 'demonstration' ? 'worked example' : 'step-by-step guide'} after ${errors} incorrect submissions and ${hints} hint requests across ${evidence.length} recent puzzles.`
  } else if (evidence.length === 4 && correct >= 3 && hints <= 1) {
    rule = 'consistent-success'
    recommendedDifficulty = currentDifficulty === 1 ? 2 : 3
    reason = `${currentDifficulty === 3 ? 'Level 3 kept because it is the highest level' : `Difficulty raised to Level ${recommendedDifficulty}`}. ${correct} of the last 4 puzzles were answered correctly, with ${hints} hint requests.`
  } else {
    rule = 'developing-performance'
    recommendedDifficulty = currentDifficulty
    if (errors === 1 || hints === 2) supportLevel = 'visual-hint'
    reason = `Difficulty kept at Level ${currentDifficulty}. Recent puzzles include ${correct} of ${evidence.length} correct outcomes, ${firstTry} on the first try, across ${attempts} submissions with ${hints} hint requests.${supportLevel === 'visual-hint' ? ' A visual hint is recommended.' : ''}`
  }

  const presented = new Set(presentedPuzzleIds)
  const next = library.find(puzzle => puzzle.domain === domain &&
    puzzle.level === recommendedDifficulty && !presented.has(puzzle.id))
  if (!next) reason += ` No unvisited puzzle remains at Level ${recommendedDifficulty} in this area.`

  return {
    nextPuzzleId: next?.id ?? null, selectedDifficulty: next?.level ?? null, recommendedDifficulty,
    supportLevel, reason, evidence, rule,
  }
}

import type { PuzzleDomain, PuzzleLevel } from './puzzles.ts'

export interface PerformanceEvidence {
  sessionId: string
  puzzleId: string
  domain: PuzzleDomain
  difficulty: PuzzleLevel
  timestamp: string
  correct: boolean
  firstAttemptCorrect: boolean
  attemptCount: number
  incorrectAttemptCount: number
  hintCount: number
}

export type SupportLevel = 'independent' | 'visual-hint' | 'guided' | 'demonstration'
export type SupportUsed = Exclude<SupportLevel, 'independent'> | 'repeat-instruction'
export type AdaptationRule = 'consistent-success' | 'developing-performance' | 'additional-support' | 'insufficient-data' | 'facilitator-start'

export interface AdaptationDecision {
  nextPuzzleId: string | null
  selectedDifficulty: PuzzleLevel | null
  recommendedDifficulty: PuzzleLevel
  supportLevel: SupportLevel
  reason: string
  evidence: PerformanceEvidence[]
  rule: AdaptationRule
}

export interface AdaptationRecord extends Omit<AdaptationDecision, 'supportLevel'> {
  supportLevel: SupportLevel | 'standard'
  timestamp: string
  previousDifficulty: PuzzleLevel
  facilitatorChoice?: { puzzleId: string; difficulty: PuzzleLevel; mode: 'accepted' | 'alternative' }
}

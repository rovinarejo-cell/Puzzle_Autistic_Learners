import type { AdaptationRecord, SupportUsed } from './adaptation.ts'
import type { PuzzleDomain, PuzzleLevel } from './puzzles.ts'

export type ResponseStep = 'answer' | 'first-sort' | 'alternative-rule' | 'next-sort'

export type SubmittedResponse =
  | { step: 'answer'; kind: 'choice'; option: string }
  | { step: 'answer'; kind: 'group'; groups: Record<string, string> }
  | { step: 'answer'; kind: 'order'; itemOrder: string[] }
  | { step: 'first-sort' | 'next-sort'; kind: 'sort'; cardIds: string[] }
  | { step: 'alternative-rule'; kind: 'rule'; rule: 'first' | 'next' }

export interface TrackedPuzzle {
  puzzleId: string
  domain: PuzzleDomain
  difficulty: PuzzleLevel
  steps: readonly ResponseStep[]
}

interface PuzzleEvent {
  learnerId: string
  sessionId: string
  puzzleId: string
  domain: PuzzleDomain
  difficulty: PuzzleLevel
  timestamp: string
}

export interface PuzzleAttempt extends PuzzleEvent {
  attemptId: string
  response: SubmittedResponse
  correct: boolean
  attemptNumber: number
  hintCount: number
}

export interface HintRequest extends PuzzleEvent {
  hintId: string
  step: ResponseStep
}

export interface SupportUse extends PuzzleEvent {
  supportUseId: string
  step: ResponseStep
  support: SupportUsed
}

export interface PuzzleOutcome {
  puzzleId: string
  status: 'completed' | 'skipped' | 'unfinished' | 'not-started'
  attemptCount: number
  hintCount: number
  finalAnswer: SubmittedResponse[]
  firstAttemptCorrect: boolean | null
  eventuallyCorrect: boolean
}

export interface ResponseSession {
  sessionId: string
  learnerId: string
  domain: PuzzleDomain
  startedAt: string
  endedAt: string | null
  status: 'in-progress' | 'finished' | 'ended-early'
  puzzles: TrackedPuzzle[]
  attempts: PuzzleAttempt[]
  hints: HintRequest[]
  supportUses?: SupportUse[]
  skippedPuzzleIds: string[]
  puzzleLimit?: number
  facilitated?: boolean
  demonstration?: boolean
  adaptationDecisions?: AdaptationRecord[]
}

export interface SessionSummary {
  sessionId: string
  learnerId: string
  domain: PuzzleDomain
  startedAt: string
  endedAt: string | null
  status: ResponseSession['status']
  puzzles: PuzzleOutcome[]
  completedCount: number
  skippedCount: number
  unfinishedCount: number
  notStartedCount: number
  attemptCount: number
  hintCount: number
  firstAttemptCorrectCount: number
  firstAttemptEvaluatedCount: number
  firstAttemptAccuracy: number | null
}

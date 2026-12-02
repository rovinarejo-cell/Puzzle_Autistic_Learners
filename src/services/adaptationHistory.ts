import type { PerformanceEvidence } from '../types/adaptation.ts'
import type { ResponseSession } from '../types/responseHistory.ts'
import { summarizeSession } from './responseHistory.ts'

export function collectPerformance(sessions: readonly ResponseSession[]): PerformanceEvidence[] {
  return sessions.flatMap(session => summarizeSession(session).puzzles.flatMap((outcome, index) => {
    // An explicitly skipped puzzle with an incorrect submission is a finalized incorrect outcome.
    if ((outcome.status !== 'completed' && outcome.status !== 'skipped') || outcome.firstAttemptCorrect === null) return []
    const puzzle = session.puzzles[index]
    const attempts = session.attempts.filter(attempt => attempt.puzzleId === puzzle.puzzleId)
    const last = attempts.at(-1)
    if (!last) return []
    return [{
      sessionId: session.sessionId, puzzleId: puzzle.puzzleId, domain: puzzle.domain,
      difficulty: puzzle.difficulty, timestamp: last.timestamp, correct: outcome.eventuallyCorrect,
      firstAttemptCorrect: outcome.firstAttemptCorrect, attemptCount: outcome.attemptCount,
      incorrectAttemptCount: attempts.filter(attempt => !attempt.correct).length, hintCount: outcome.hintCount,
    }]
  }))
}

import type { AdaptationRecord, SupportUsed } from '../types/adaptation.ts'
import type { Puzzle, PuzzleDomain } from '../types/puzzles.ts'
import type {
  HintRequest, PuzzleAttempt, PuzzleOutcome, ResponseSession, ResponseStep, SessionSummary, SubmittedResponse, SupportUse, TrackedPuzzle,
} from '../types/responseHistory.ts'
import { createId } from '../utils/createId.ts'

const prefix = 'puzzle-grove.response-session.v1.'
type HistoryStorage = Pick<Storage, 'getItem' | 'setItem' | 'removeItem' | 'key' | 'length'>

export function trackPuzzle(puzzle: Puzzle): TrackedPuzzle {
  return {
    puzzleId: puzzle.id,
    domain: puzzle.domain,
    difficulty: puzzle.level,
    steps: puzzle.kind === 'rule-change' ? ['first-sort', 'alternative-rule', 'next-sort'] : ['answer'],
  }
}

export function createResponseSession(learnerId: string | null, domain: PuzzleDomain, puzzles: TrackedPuzzle[]): ResponseSession {
  const sessionId = createId()
  return {
    sessionId, learnerId: learnerId ?? `guest-${sessionId}`, domain, startedAt: new Date().toISOString(), endedAt: null,
    status: 'in-progress', puzzles, attempts: [], hints: [], skippedPuzzleIds: [],
  }
}

// A multi-step puzzle is correct on its first attempt only if each required step was correct the first time.
function puzzleOutcome(session: ResponseSession, puzzle: TrackedPuzzle): PuzzleOutcome {
  const attempts = session.attempts.filter(attempt => attempt.puzzleId === puzzle.puzzleId)
  const hints = session.hints.filter(hint => hint.puzzleId === puzzle.puzzleId)
  const finalAnswer: SubmittedResponse[] = []
  const firstResults: boolean[] = []
  const finalResults: boolean[] = []
  for (const step of puzzle.steps) {
    const stepAttempts = attempts.filter(attempt => attempt.response.step === step)
    const last = stepAttempts.at(-1)
    if (last) {
      finalAnswer.push(last.response)
      firstResults.push(stepAttempts[0].correct)
      finalResults.push(last.correct)
    }
  }
  const eventuallyCorrect = finalResults.length === puzzle.steps.length && finalResults.every(Boolean)
  const firstAttemptCorrect = firstResults.includes(false) ? false : eventuallyCorrect ? true : null
  const status = eventuallyCorrect ? 'completed'
    : session.skippedPuzzleIds.includes(puzzle.puzzleId) ? 'skipped'
      : attempts.length || hints.length || session.supportUses?.some(use => use.puzzleId === puzzle.puzzleId) ? 'unfinished' : 'not-started'
  return { puzzleId: puzzle.puzzleId, status, attemptCount: attempts.length, hintCount: hints.length, finalAnswer, firstAttemptCorrect, eventuallyCorrect }
}

export function summarizeSession(session: ResponseSession): SessionSummary {
  const { sessionId, learnerId, domain, startedAt, endedAt, status } = session
  const puzzles = session.puzzles.map(puzzle => puzzleOutcome(session, puzzle))
  const count = (status: PuzzleOutcome['status']) => puzzles.filter(puzzle => puzzle.status === status).length
  const firstAttemptCorrectCount = puzzles.filter(puzzle => puzzle.firstAttemptCorrect === true).length
  const firstAttemptEvaluatedCount = puzzles.filter(puzzle => puzzle.firstAttemptCorrect !== null).length

  return {
    sessionId, learnerId, domain, startedAt, endedAt, status, puzzles,
    completedCount: count('completed'), skippedCount: count('skipped'),
    unfinishedCount: count('unfinished'), notStartedCount: count('not-started'),
    attemptCount: session.attempts.length, hintCount: session.hints.length,
    firstAttemptCorrectCount, firstAttemptEvaluatedCount,
    firstAttemptAccuracy: firstAttemptEvaluatedCount ? firstAttemptCorrectCount / firstAttemptEvaluatedCount : null,
  }
}

function isFinished(session: ResponseSession): boolean {
  return session.puzzles.length >= (session.puzzleLimit ?? session.puzzles.length) && session.puzzles.every(puzzle => {
    const { status } = puzzleOutcome(session, puzzle)
    return status === 'completed' || status === 'skipped'
  })
}

export function createResponseHistory(storage?: HistoryStorage) {
  const getStorage = () => storage ?? localStorage

  function readSession(sessionId: string): ResponseSession | null {
    const raw = getStorage().getItem(prefix + sessionId)
    return raw === null ? null : JSON.parse(raw) as ResponseSession
  }

  function readForUpdate(initial: ResponseSession): ResponseSession {
    const stored = readSession(initial.sessionId)
    if (!stored && (initial.facilitated || initial.puzzleLimit !== undefined)) throw new Error('Saved session is unavailable')
    return stored ?? initial
  }

  function write(session: ResponseSession): ResponseSession {
    getStorage().setItem(prefix + session.sessionId, JSON.stringify(session))
    return session
  }

  function writeProgress(session: ResponseSession): ResponseSession {
    return write(isFinished(session)
      ? { ...session, status: 'finished', endedAt: new Date().toISOString() }
      : session)
  }

  function openPuzzle(session: ResponseSession, puzzleId: string): TrackedPuzzle {
    const puzzle = session.puzzles.find(item => item.puzzleId === puzzleId)
    if (session.status !== 'in-progress' || !puzzle) throw new Error('Puzzle is outside the active session')
    const outcome = puzzleOutcome(session, puzzle)
    if (outcome.status === 'completed' || outcome.status === 'skipped') throw new Error('Puzzle is already closed')
    return puzzle
  }

  function eventFields(session: ResponseSession, puzzle: TrackedPuzzle) {
    const { learnerId, sessionId } = session
    const { puzzleId, domain, difficulty } = puzzle
    return { learnerId, sessionId, puzzleId, domain, difficulty, timestamp: new Date().toISOString() }
  }

  function activeStep(session: ResponseSession, puzzle: TrackedPuzzle): ResponseStep | undefined {
    return puzzle.steps.find(step => !session.attempts.some(attempt =>
      attempt.puzzleId === puzzle.puzzleId && attempt.response.step === step && attempt.correct))
  }

  function listSessions(learnerId?: string): ResponseSession[] {
    const medium = getStorage()
    const sessions: ResponseSession[] = []
    for (let index = 0; index < medium.length; index += 1) {
      const key = medium.key(index)
      if (!key?.startsWith(prefix)) continue
      const session = readSession(key.slice(prefix.length))
      if (session && (learnerId === undefined || session.learnerId === learnerId)) sessions.push(session)
    }
    return sessions.sort((a, b) => b.startedAt.localeCompare(a.startedAt))
  }

  return {
    readSession,

    startSession(initial: ResponseSession): ResponseSession {
      return readSession(initial.sessionId) ?? write(initial)
    },

    recordAdaptation(initial: ResponseSession, decision: AdaptationRecord, puzzle: TrackedPuzzle | null): ResponseSession {
      const session = readForUpdate(initial)
      const { puzzleLimit } = session
      if (session.status !== 'in-progress' || puzzleLimit === undefined || session.puzzles.length >= puzzleLimit ||
          session.puzzles.some(item => !['completed', 'skipped'].includes(puzzleOutcome(session, item).status))) {
        throw new Error('Puzzle selection is outside the active session')
      }
      const choice = decision.facilitatorChoice
      if (Boolean(choice) !== Boolean(session.facilitated) ||
          (choice && (choice.mode === 'accepted') !== (choice.puzzleId === decision.nextPuzzleId)) ||
          (choice?.puzzleId ?? decision.nextPuzzleId) !== (puzzle?.puzzleId ?? null) ||
          (choice?.difficulty ?? decision.selectedDifficulty) !== (puzzle?.difficulty ?? null) ||
          (puzzle && (puzzle.domain !== session.domain || session.puzzles.some(item => item.puzzleId === puzzle.puzzleId)))) {
        throw new Error('Invalid adaptive puzzle selection')
      }
      return write({
        ...session,
        adaptationDecisions: [...(session.adaptationDecisions ?? []), decision],
        puzzles: puzzle ? [...session.puzzles, puzzle] : session.puzzles,
        ...(puzzle ? {} : { status: 'finished' as const, endedAt: decision.timestamp }),
      })
    },

    listSessions,

    removeDemonstrationSessions(learnerIds: readonly string[]): void {
      const ids = new Set(learnerIds)
      for (const session of listSessions()) {
        if (session.demonstration || ids.has(session.learnerId) || session.learnerId.startsWith('guest-')) {
          getStorage().removeItem(prefix + session.sessionId)
        }
      }
    },

    recordAttempt(initial: ResponseSession, puzzleId: string, response: SubmittedResponse, correct: boolean): ResponseSession {
      const session = readForUpdate(initial)
      const puzzle = openPuzzle(session, puzzleId)
      if (activeStep(session, puzzle) !== response.step) throw new Error('Response is outside the active puzzle step')
      const attempt: PuzzleAttempt = {
        ...eventFields(session, puzzle), attemptId: createId(), response, correct,
        attemptNumber: session.attempts.filter(item => item.puzzleId === puzzleId).length + 1,
        hintCount: session.hints.filter(hint => hint.puzzleId === puzzleId).length,
      }
      return writeProgress({ ...session, attempts: [...session.attempts, attempt] })
    },

    recordHint(initial: ResponseSession, puzzleId: string, step: ResponseStep): ResponseSession {
      const session = readForUpdate(initial)
      const puzzle = openPuzzle(session, puzzleId)
      // Hints can also be revealed while reading feedback for a solved step.
      if (!puzzle.steps.includes(step)) throw new Error('Hint is outside the puzzle')
      const hint: HintRequest = { ...eventFields(session, puzzle), hintId: createId(), step }
      return write({ ...session, hints: [...session.hints, hint] })
    },

    recordSupport(initial: ResponseSession, puzzleId: string, step: ResponseStep, support: SupportUsed): ResponseSession {
      const session = readForUpdate(initial)
      const puzzle = openPuzzle(session, puzzleId)
      if (!puzzle.steps.includes(step)) throw new Error('Support is outside the puzzle')
      const fields = eventFields(session, puzzle)
      const usage: SupportUse = { ...fields, supportUseId: createId(), step, support }
      const hints = support === 'visual-hint'
        ? [...session.hints, { ...fields, hintId: createId(), step }]
        : session.hints
      return write({ ...session, supportUses: [...(session.supportUses ?? []), usage], hints })
    },

    skipPuzzle(initial: ResponseSession, puzzleId: string): ResponseSession {
      const session = readForUpdate(initial)
      openPuzzle(session, puzzleId)
      return writeProgress({ ...session, skippedPuzzleIds: [...session.skippedPuzzleIds, puzzleId] })
    },

    endSession(initial: ResponseSession): ResponseSession {
      const session = readForUpdate(initial)
      if (session.status !== 'in-progress') return session
      return write({ ...session, endedAt: new Date().toISOString(), status: isFinished(session) ? 'finished' : 'ended-early' })
    },
  }
}

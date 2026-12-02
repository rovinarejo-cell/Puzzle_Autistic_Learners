import { puzzleLibrary } from '../data/puzzles/index.ts'
import { collectPerformance } from '../services/adaptationHistory.ts'
import { selectNextPuzzle } from './adaptiveEngine.ts'
import type { AdaptationRecord } from '../types/adaptation.ts'
import type { PuzzleLevel } from '../types/puzzles.ts'
import type { ResponseSession } from '../types/responseHistory.ts'

export function availableActivities(session: ResponseSession) {
  const visited = new Set(session.puzzles.map(item => item.puzzleId))
  return puzzleLibrary.filter(puzzle => puzzle.domain === session.domain && !visited.has(puzzle.id))
}

export function recommendActivity(session: ResponseSession, currentDifficulty: PuzzleLevel, earlierSessions: ResponseSession[]): AdaptationRecord {
  return {
    ...selectNextPuzzle({
      domain: session.domain,
      currentDifficulty,
      recentHistory: collectPerformance([session, ...earlierSessions.filter(item =>
        item.sessionId !== session.sessionId && item.learnerId === session.learnerId)]),
      presentedPuzzleIds: session.puzzles.map(puzzle => puzzle.puzzleId),
      library: puzzleLibrary,
    }),
    timestamp: new Date().toISOString(),
    previousDifficulty: currentDifficulty,
  }
}

export function introductoryActivity(session: ResponseSession, level: PuzzleLevel): AdaptationRecord {
  const puzzle = availableActivities(session).find(puzzle => puzzle.level === level)
  return {
    rule: 'facilitator-start',
    nextPuzzleId: puzzle?.id ?? null,
    selectedDifficulty: puzzle?.level ?? null,
    recommendedDifficulty: level,
    previousDifficulty: level,
    supportLevel: 'independent',
    reason: `The opening suggestion is the first available activity at Level ${level} in the domain you selected.`,
    evidence: [],
    timestamp: new Date().toISOString(),
  }
}

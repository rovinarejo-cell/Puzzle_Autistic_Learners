import { summarizeSession } from '../../services/responseHistory.ts'
import type { SupportUsed } from '../../types/adaptation.ts'
import type { PuzzleDomain, PuzzleLevel } from '../../types/puzzles.ts'
import type { ResponseSession } from '../../types/responseHistory.ts'

export const difficultyLevels = [1, 2, 3] as const
export const recordedSupports = ['visual-hint', 'guided', 'demonstration', 'repeat-instruction'] as const

interface ActivityCounts {
  attempted: number
  completed: number
  firstTry: number
  completedWithHintOrRetry: number
  correctResponses: number
  incorrectResponses: number
  hints: number
  levels: Record<PuzzleLevel, number>
}

const emptyCounts = (): ActivityCounts => ({
  attempted: 0, completed: 0, firstTry: 0, completedWithHintOrRetry: 0,
  correctResponses: 0, incorrectResponses: 0, hints: 0, levels: { 1: 0, 2: 0, 3: 0 },
})

export function sessionActivity(session: ResponseSession) {
  const summary = summarizeSession(session)
  const counts = emptyCounts()
  const support: Record<SupportUsed, number> = {
    'visual-hint': session.hints.length, guided: 0, demonstration: 0, 'repeat-instruction': 0,
  }
  for (const event of session.supportUses ?? []) {
    // Visual hints already appear in the hint log, including in older sessions.
    if (event.support !== 'visual-hint') support[event.support] += 1
  }

  const puzzles = summary.puzzles.flatMap((outcome, index) => {
    const puzzle = session.puzzles[index]
    if (outcome.attemptCount > 0) {
      counts.attempted += 1
      counts.levels[puzzle.difficulty] += 1
    }
    if (outcome.eventuallyCorrect) {
      counts.completed += 1
      if (outcome.hintCount > 0 || outcome.attemptCount > puzzle.steps.length) counts.completedWithHintOrRetry += 1
    }
    if (outcome.firstAttemptCorrect === true) counts.firstTry += 1
    if (outcome.status === 'not-started') return []
    return [{ ...outcome, difficulty: puzzle.difficulty }]
  })
  counts.correctResponses = session.attempts.filter(attempt => attempt.correct).length
  counts.incorrectResponses = session.attempts.length - counts.correctResponses
  counts.hints = summary.hintCount

  return { sessionId: session.sessionId, domain: session.domain, startedAt: session.startedAt, endedAt: session.endedAt,
    status: session.status, counts, support, skipped: summary.skippedCount, puzzles }
}

function addCounts(target: ActivityCounts, source: ActivityCounts) {
  target.attempted += source.attempted
  target.completed += source.completed
  target.firstTry += source.firstTry
  target.completedWithHintOrRetry += source.completedWithHintOrRetry
  target.correctResponses += source.correctResponses
  target.incorrectResponses += source.incorrectResponses
  target.hints += source.hints
  for (const level of difficultyLevels) target.levels[level] += source.levels[level]
}

export function learnerProgress(sessions: readonly ResponseSession[], learnerId: string) {
  const byDomain: Record<PuzzleDomain, ActivityCounts> = {
    pattern: emptyCounts(), sequence: emptyCounts(), classification: emptyCounts(), flexibility: emptyCounts(),
  }
  const totals = emptyCounts()
  const activities = sessions.filter(session => session.learnerId === learnerId)
    .sort((a, b) => a.startedAt.localeCompare(b.startedAt))
    .map(sessionActivity)
    .filter(activity => activity.puzzles.length > 0)
  for (const activity of activities) {
    addCounts(totals, activity.counts)
    addCounts(byDomain[activity.domain], activity.counts)
  }
  return { totals, byDomain, activities }
}

export interface ChartRow {
  id: string
  label: string
  values: number[]
}

export function progressCharts(progress: ReturnType<typeof learnerProgress>, domainLabels: readonly { style: PuzzleDomain; name: string }[]) {
  const domainRows = (values: (counts: ActivityCounts) => number[]): ChartRow[] =>
    domainLabels.map(({ style, name }) => ({ id: style, label: name, values: values(progress.byDomain[style]) }))
  const sessionRows = (values: (counts: ActivityCounts) => number[]): ChartRow[] =>
    progress.activities.slice(-8).map(({ sessionId, startedAt, domain, counts }) => {
      const label = domainLabels.find(item => item.style === domain)?.name ?? domain
      return { id: sessionId, label: `${new Date(startedAt).toLocaleString(undefined, { dateStyle: 'short', timeStyle: 'short' })} · ${label}`, values: values(counts) }
    })
  return {
    responses: domainRows(({ correctResponses, incorrectResponses }) => [correctResponses, incorrectResponses]),
    attempted: domainRows(({ attempted }) => [attempted]),
    levels: sessionRows(({ levels }) => difficultyLevels.map(level => levels[level])),
    hints: sessionRows(({ hints }) => [hints]),
  }
}

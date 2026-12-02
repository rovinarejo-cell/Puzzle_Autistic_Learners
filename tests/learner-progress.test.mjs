import assert from 'node:assert/strict'
import test from 'node:test'
import { learnerProgress, progressCharts, sessionActivity } from '../src/modules/progress/progressMetrics.ts'

const learnerId = 'fictional-orbit'
const domainLabels = [
  { style: 'pattern', name: 'Pattern Recognition' },
  { style: 'sequence', name: 'Sequencing' },
  { style: 'classification', name: 'Classification' },
  { style: 'flexibility', name: 'Cognitive Flexibility' },
]

function sample(day, domain, id = learnerId) {
  const startedAt = `2026-01-${String(day).padStart(2, '0')}T12:00:00.000Z`
  return {
    learnerId: id, sessionId: `session-${day}`, domain, startedAt, endedAt: startedAt, status: 'finished',
    puzzles: [], attempts: [], hints: [], supportUses: [], skippedPuzzleIds: [],
  }
}

function event(session, puzzle) {
  return {
    learnerId: session.learnerId, sessionId: session.sessionId, timestamp: session.startedAt,
    puzzleId: puzzle.puzzleId, domain: puzzle.domain, difficulty: puzzle.difficulty,
  }
}

function puzzle(session, puzzleId, difficulty, submissions) {
  const item = { puzzleId, domain: session.domain, difficulty, steps: [...new Set(submissions.map(response => response.step))] }
  if (item.steps.length === 0) item.steps = ['answer']
  session.puzzles.push(item)
  submissions.forEach(({ correct, ...response }, index) => session.attempts.push({
    ...event(session, item), attemptId: `${puzzleId}-${index}`, response, correct, attemptNumber: index + 1, hintCount: 0,
  }))
  return item
}

const choice = correct => ({ step: 'answer', kind: 'choice', option: correct ? 'Circle' : 'Square', correct })
const hint = { hintId: 'hint-fixture', step: 'answer' }
const supportFields = { step: 'answer' }

function fixtures() {
  const pattern = sample(2, 'pattern')
  const retry = puzzle(pattern, 'pat-01', 1, [choice(false), choice(true)])
  const withHint = puzzle(pattern, 'pat-06', 2, [choice(true)])
  const skipped = puzzle(pattern, 'pat-11', 3, [choice(false)])
  puzzle(pattern, 'untouched', 3, [])
  pattern.skippedPuzzleIds.push(skipped.puzzleId)
  pattern.hints.push({ ...event(pattern, withHint), ...hint })
  pattern.supportUses.push(
    { ...event(pattern, withHint), ...supportFields, supportUseId: 'support1', support: 'visual-hint' },
    { ...event(pattern, retry), ...supportFields, supportUseId: 'support2', support: 'guided' },
  )

  const flexibility = sample(5, 'flexibility')
  puzzle(flexibility, 'flx-06', 2, [
    { step: 'first-sort', kind: 'sort', cardIds: ['A'], correct: true },
    { step: 'alternative-rule', kind: 'rule', rule: 'next', correct: true },
    { step: 'next-sort', kind: 'sort', cardIds: ['B'], correct: true },
  ])

  const repeatInNewSession = sample(6, 'pattern')
  puzzle(repeatInNewSession, 'pat-01', 1, [choice(true)])

  const hintOnly = sample(7, 'sequence')
  hintOnly.status = 'ended-early'
  const viewed = puzzle(hintOnly, 'seq-01', 1, [])
  hintOnly.hints.push({ ...event(hintOnly, viewed), ...hint })

  const otherLearner = sample(8, 'classification', 'different-learner')
  puzzle(otherLearner, 'cls-01', 1, [choice(true)])

  return { pattern, flexibility, sessions: [otherLearner, flexibility, pattern, hintOnly, repeatInNewSession, sample(9, 'classification')] }
}

test('counts puzzle activities separately from individual responses, repeats, and support', () => {
  const { sessions } = fixtures()
  const progress = learnerProgress(sessions, learnerId)
  assert.deepEqual(progress.totals, {
    attempted: 5, completed: 4, firstTry: 3, completedWithHintOrRetry: 2,
    correctResponses: 6, incorrectResponses: 2, hints: 2, levels: { 1: 2, 2: 2, 3: 1 },
  })
  assert.equal(progress.byDomain.pattern.attempted, 4)
  assert.equal(progress.byDomain.flexibility.correctResponses, 3)
  assert.equal(progress.byDomain.flexibility.completedWithHintOrRetry, 0)
  assert.equal(progress.byDomain.sequence.attempted, 0)
  assert.equal(progress.byDomain.sequence.hints, 1)
  assert.equal(progress.byDomain.classification.attempted, 0)
  assert.deepEqual(progress.activities.map(row => row.sessionId), ['session-2', 'session-5', 'session-6', 'session-7'])
})

test('chart series match the recorded counts for every domain and session', () => {
  const { sessions } = fixtures()
  const charts = progressCharts(learnerProgress(sessions, learnerId), domainLabels)
  assert.deepEqual(charts.responses.map(row => [row.id, ...row.values]), [
    ['pattern', 3, 2], ['sequence', 0, 0], ['classification', 0, 0], ['flexibility', 3, 0],
  ])
  assert.deepEqual(charts.attempted.map(row => row.values), [[4], [0], [0], [1]])
  assert.deepEqual(charts.levels.map(row => row.values), [[1, 1, 1], [0, 1, 0], [1, 0, 0], [0, 0, 0]])
  assert.deepEqual(charts.hints.map(row => row.values), [[1], [0], [0], [1]])
  assert.deepEqual(charts.hints.map(row => row.id), charts.levels.map(row => row.id))
})

test('session summaries count visual hint events once, include skipped work, and omit untouched puzzles', () => {
  const { pattern } = fixtures()
  const activity = sessionActivity(pattern)
  assert.deepEqual(activity.support, { 'visual-hint': 1, guided: 1, demonstration: 0, 'repeat-instruction': 0 })
  assert.equal(activity.skipped, 1)
  assert.deepEqual(activity.puzzles.map(puzzle => [puzzle.puzzleId, puzzle.status]), [
    ['pat-01', 'completed'], ['pat-06', 'completed'], ['pat-11', 'skipped'],
  ])
})

test('empty progress is zeroed and charts retain at most eight recorded sessions', () => {
  const empty = learnerProgress([], learnerId)
  assert.equal(empty.totals.attempted, 0)
  assert.deepEqual(progressCharts(empty, domainLabels).hints, [])
  const sessions = Array.from({ length: 10 }, (_, index) => {
    const session = sample(index + 1, 'pattern')
    puzzle(session, 'pat-01', 1, [choice(true)])
    return session
  })
  const progress = learnerProgress(sessions, learnerId)
  assert.equal(progress.totals.attempted, 10)
  const { levels, hints } = progressCharts(progress, domainLabels)
  assert.equal(levels.length, 8)
  assert.equal(hints[0].id, 'session-3')
})

import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary } from '../src/data/puzzles/index.ts'
import { selectNextPuzzle } from '../src/modules/adaptiveEngine.ts'
import { collectPerformance } from '../src/services/adaptationHistory.ts'
import { createResponseHistory, createResponseSession, trackPuzzle } from '../src/services/responseHistory.ts'

function response(day, overrides = {}) {
  return {
    sessionId: 'sample-session', puzzleId: `past-${day}`, domain: 'pattern', difficulty: 1,
    timestamp: `2026-01-${String(day).padStart(2, '0')}T12:00:00.000Z`,
    correct: true, firstAttemptCorrect: true, attemptCount: 1, incorrectAttemptCount: 0, hintCount: 0, ...overrides,
  }
}

const success = [response(1), response(2), response(3), response(4)]
const wrong = { correct: false, firstAttemptCorrect: false, incorrectAttemptCount: 1 }
function choose(recentHistory, overrides = {}) {
  return selectNextPuzzle({
    domain: 'pattern', currentDifficulty: 1, recentHistory, presentedPuzzleIds: [], library: puzzleLibrary, ...overrides,
  })
}

test('Rule 1: three of the four most recent correct and one hint moves up exactly one level', () => {
  const input = [response(1, { ...wrong, incorrectAttemptCount: 4 }), response(5, wrong), success[3], response(3, { hintCount: 1 }), success[1]]
  const decision = choose(input, { currentDifficulty: 2 })
  assert.equal(decision.rule, 'consistent-success')
  assert.equal(decision.nextPuzzleId, 'pat-11')
  assert.equal(decision.selectedDifficulty, 3)
  assert.equal(decision.supportLevel, 'independent')
  assert.deepEqual(decision.evidence.map(item => item.puzzleId), ['past-5', 'past-4', 'past-3', 'past-2'])
  assert.match(decision.reason, /3 of the last 4/)
  assert.equal(input[0].puzzleId, 'past-1')
})

test('Rule 1: level 3 is the ceiling', () => {
  const decision = choose(success, { currentDifficulty: 3 })
  assert.equal(decision.rule, 'consistent-success')
  assert.equal(decision.selectedDifficulty, 3)
  assert.match(decision.reason, /highest level/)
})

test('Rule 2: mixed outcomes with one incorrect submission maintain difficulty and choose a different puzzle', () => {
  const decision = choose([response(1, wrong), response(2), response(3)], {
    currentDifficulty: 2, presentedPuzzleIds: ['pat-06'],
  })
  assert.equal(decision.rule, 'developing-performance')
  assert.equal(decision.selectedDifficulty, 2)
  assert.equal(decision.nextPuzzleId, 'pat-07')
  assert.match(decision.reason, /2 of 3 correct outcomes/)
})

test('Rule 2: three successes do not fill a four-response window; two hints hold the current level', () => {
  assert.equal(choose(success.slice(0, 3)).rule, 'developing-performance')
  assert.equal(choose([response(1, { hintCount: 2 }), ...success.slice(1)]).rule, 'developing-performance')
})

test('Rule 3: two incorrect submissions outweigh eventual correctness and lower by one level', () => {
  const recent = [response(1, { firstAttemptCorrect: false, incorrectAttemptCount: 2, attemptCount: 3 }), ...success.slice(1)]
  const decision = choose(recent, { currentDifficulty: 3 })
  assert.equal(decision.selectedDifficulty, 2)
  assert.equal(decision.rule, 'additional-support')
  assert.equal(decision.supportLevel, 'guided')
  assert.match(decision.reason, /2 incorrect submissions/)
})

test('Rule 3: three hints qualify at the level 1 floor', () => {
  const decision = choose([response(1, { hintCount: 3 }), ...success.slice(1, 3)])
  assert.equal(decision.selectedDifficulty, 1)
  assert.equal(decision.rule, 'additional-support')
  assert.equal(decision.supportLevel, 'guided')
  assert.match(decision.reason, /Level 1 kept/)
})

test('Rule 4: zero, one, or two completed outcomes keep the introduction even when error and hint thresholds are met', () => {
  const highSupport = [response(1, { ...wrong, hintCount: 4 }), response(2, wrong)]
  for (let count = 0; count < 3; count += 1) {
    const decision = choose(highSupport.slice(0, count), { currentDifficulty: 3 })
    assert.equal(decision.selectedDifficulty, 1)
    assert.equal(decision.supportLevel, 'independent')
    assert.equal(decision.rule, 'insufficient-data')
  }
})

test('Rule 5: responses and puzzle candidates are isolated by domain before computing the window', () => {
  const other = success.map(item => ({ ...item, domain: 'sequence' }))
  const decision = choose([response(1), ...other], { currentDifficulty: 2 })
  assert.deepEqual(decision.evidence, [response(1)])
  assert.equal(decision.nextPuzzleId, 'pat-01')
  assert.equal(decision.rule, 'insufficient-data')
  assert.equal(choose(other, { domain: 'sequence' }).nextPuzzleId, 'seq-06')
})

test('Rule 6: selection is deterministic and an exhausted target level has no repeat fallback', () => {
  const presentedPuzzleIds = ['pat-01', 'pat-02']
  assert.deepEqual(choose([], { presentedPuzzleIds }), choose([], { presentedPuzzleIds }))
  assert.equal(choose([], { presentedPuzzleIds }).nextPuzzleId, 'pat-03')
  const exhausted = choose([], { presentedPuzzleIds: ['pat-01', 'pat-02', 'pat-03', 'pat-04', 'pat-05'] })
  assert.equal(exhausted.nextPuzzleId, null)
  assert.equal(exhausted.selectedDifficulty, null)
  assert.match(exhausted.reason, /No unvisited puzzle/)
})

test('session integration: only finalized outcomes with graded evidence inform decisions and decisions persist', () => {
  const values = new Map()
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const history = createResponseHistory(storage)
  const first = trackPuzzle(puzzleLibrary.find(puzzle => puzzle.id === 'pat-01'))
  const second = trackPuzzle(puzzleLibrary.find(puzzle => puzzle.id === 'pat-02'))
  const session = { ...createResponseSession('fixture', 'pattern', [first]), puzzleLimit: 5 }
  history.startSession(session)
  history.recordHint(session, first.puzzleId, 'answer')
  let saved = history.recordAttempt(session, first.puzzleId, { step: 'answer', kind: 'choice', option: 'Square' }, false)
  assert.deepEqual(collectPerformance([saved]), [])
  saved = history.skipPuzzle(session, first.puzzleId)
  const evidence = collectPerformance([saved])
  assert.equal(evidence.length, 1)
  assert.equal(evidence[0].correct, false)
  assert.equal(evidence[0].hintCount, 1)
  const decision = { ...choose(evidence, { presentedPuzzleIds: [first.puzzleId] }), previousDifficulty: 1, timestamp: '2026-02-01T10:00:00.000Z' }
  const scheduled = history.recordAdaptation(session, decision, second)
  assert.deepEqual(scheduled.adaptationDecisions, [decision])
  assert.deepEqual(scheduled.puzzles, [first, second])
  assert.deepEqual(createResponseHistory(storage).readSession(session.sessionId), scheduled)
  saved = history.skipPuzzle(session, second.puzzleId)
  assert.equal(collectPerformance([saved]).length, 1)
  assert.equal(saved.status, 'in-progress')
})

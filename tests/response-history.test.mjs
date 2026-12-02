import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary } from '../src/data/puzzles/index.ts'
import { createResponseHistory, createResponseSession, summarizeSession, trackPuzzle } from '../src/services/responseHistory.ts'
import { evaluateChoice } from '../src/utils/puzzleInteraction.ts'

function memoryStorage() {
  const values = new Map()
  return {
    get length() { return values.size },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
  }
}

const pattern = puzzleLibrary.filter(puzzle => puzzle.domain === 'pattern' && puzzle.level === 1)
const [first, second, third] = pattern
const choice = option => ({ step: 'answer', kind: 'choice', option })

function setup(puzzles = [first, second, third]) {
  const storage = memoryStorage()
  const history = createResponseHistory(storage)
  const session = createResponseSession('learner-fixture', puzzles[0].domain, puzzles.map(trackPuzzle))
  const submit = (puzzle, option) => history.recordAttempt(session, puzzle.id, choice(option), evaluateChoice(puzzle, option))
  return { history, session, storage, submit }
}

test('correct submissions record all tracking fields and count as first-attempt and eventual success', () => {
  const { session, submit } = setup()
  const saved = submit(first, first.answer)
  const [attempt] = saved.attempts
  assert.ok(attempt.attemptId)
  assert.ok(Number.isFinite(Date.parse(attempt.timestamp)))
  assert.deepEqual({
    learnerId: attempt.learnerId, sessionId: attempt.sessionId, puzzleId: attempt.puzzleId,
    domain: attempt.domain, difficulty: attempt.difficulty, response: attempt.response,
    correct: attempt.correct, attemptNumber: attempt.attemptNumber, hintCount: attempt.hintCount,
  }, {
    learnerId: 'learner-fixture', sessionId: session.sessionId, puzzleId: first.id,
    domain: first.domain, difficulty: first.level, response: choice(first.answer),
    correct: true, attemptNumber: 1, hintCount: 0,
  })
  const summary = summarizeSession(saved)
  assert.equal(summary.firstAttemptAccuracy, 1)
  assert.equal(summary.completedCount, 1)
  assert.deepEqual(summary.puzzles[0].finalAnswer, [choice(first.answer)])
  assert.equal(summary.puzzles[0].eventuallyCorrect, true)
})

test('incorrect answers stay unfinished and are retained as the last submitted answer', () => {
  const { submit } = setup()
  const saved = submit(first, 'Square')
  assert.equal(saved.attempts[0].correct, false)
  const summary = summarizeSession(saved)
  assert.equal(summary.completedCount, 0)
  assert.equal(summary.firstAttemptAccuracy, 0)
  assert.deepEqual(summary.puzzles[0], {
    puzzleId: first.id, status: 'unfinished', attemptCount: 1, hintCount: 0,
    finalAnswer: [choice('Square')], firstAttemptCorrect: false, eventuallyCorrect: false,
  })
})

test('retries append attempts, keep the original, and distinguish first from eventual correctness', () => {
  const { submit } = setup()
  const before = submit(first, 'Square')
  const after = submit(first, first.answer)
  assert.equal(before.attempts.length, 1)
  assert.deepEqual(after.attempts[0], before.attempts[0])
  assert.notEqual(after.attempts[0].attemptId, after.attempts[1].attemptId)
  assert.deepEqual(after.attempts.map(attempt => attempt.attemptNumber), [1, 2])
  const summary = summarizeSession(after)
  assert.equal(summary.firstAttemptAccuracy, 0)
  assert.equal(summary.puzzles[0].eventuallyCorrect, true)
  assert.deepEqual(summary.puzzles[0].finalAnswer, [choice(first.answer)])
})

test('hint requests are timestamped independently of attempts and counted at submission time', () => {
  const { history, session, submit } = setup()
  history.recordHint(session, first.id, 'answer')
  const before = submit(first, 'Square')
  history.recordHint(session, first.id, 'answer')
  const after = submit(first, first.answer)
  assert.equal(after.hints.length, 2)
  assert.equal(new Set(after.hints.map(hint => hint.hintId)).size, 2)
  assert.ok(after.hints.every(hint => hint.step === 'answer' && hint.sessionId === session.sessionId && Number.isFinite(Date.parse(hint.timestamp))))
  assert.equal(after.attempts[0].hintCount, 1)
  assert.equal(after.attempts[1].hintCount, 2)
  assert.deepEqual(after.attempts[0], before.attempts[0])
  assert.equal(summarizeSession(after).hintCount, 2)
})

test('skips preserve prior responses and remain separate from completed and untouched puzzles', () => {
  const { history, session, submit } = setup()
  submit(first, 'Square')
  const skipped = history.skipPuzzle(session, first.id)
  assert.equal(skipped.attempts.length, 1)
  const saved = submit(second, second.answer)
  const summary = summarizeSession(saved)
  assert.deepEqual(summary.puzzles.map(puzzle => puzzle.status), ['skipped', 'completed', 'not-started'])
  assert.deepEqual(summary.puzzles[0].finalAnswer, [choice('Square')])
  assert.equal(summary.skippedCount, 1)
  assert.throws(() => submit(first, first.answer), /already closed/)
})

test('a session finishes when all planned puzzles are completed or explicitly skipped', () => {
  const { history, session, submit } = setup()
  submit(first, first.answer)
  history.skipPuzzle(session, second.id)
  const finished = submit(third, third.answer)
  assert.equal(finished.status, 'finished')
  assert.ok(finished.endedAt)
  assert.deepEqual(history.endSession(session), finished)
  const summary = summarizeSession(finished)
  assert.equal(summary.completedCount, 2)
  assert.equal(summary.skippedCount, 1)
  assert.equal(summary.firstAttemptEvaluatedCount, 2)
  assert.equal(summary.firstAttemptAccuracy, 1)
})

test('ending early keeps saved work and other sessions survive a new history service instance', () => {
  const { history, session, storage, submit } = setup()
  submit(first, first.answer)
  history.recordHint(session, second.id, 'answer')
  const ended = history.endSession(session)
  assert.equal(ended.status, 'ended-early')
  assert.deepEqual(summarizeSession(ended).puzzles.map(puzzle => puzzle.status), ['completed', 'unfinished', 'not-started'])
  const guest = createResponseSession(null, 'pattern', [trackPuzzle(first)])
  history.skipPuzzle(guest, first.id)
  const reloaded = createResponseHistory(storage)
  assert.deepEqual(reloaded.readSession(session.sessionId), ended)
  assert.deepEqual(reloaded.listSessions(session.learnerId), [ended])
  assert.equal(reloaded.listSessions().length, 2)
  assert.ok(guest.learnerId.startsWith('guest-'))
  assert.throws(() => reloaded.recordHint(session, second.id, 'answer'), /outside the active session/)
})

test('multi-step puzzles retain every submission and the final answer for each step', () => {
  const puzzle = puzzleLibrary.find(puzzle => puzzle.kind === 'rule-change')
  const { history, session } = setup([puzzle])
  const firstResponse = { step: 'first-sort', kind: 'sort', cardIds: puzzle.answer.first }
  const wrongRule = { step: 'alternative-rule', kind: 'rule', rule: 'first' }
  const nextRule = { step: 'alternative-rule', kind: 'rule', rule: 'next' }
  const nextResponse = { step: 'next-sort', kind: 'sort', cardIds: puzzle.answer.next }
  assert.throws(() => history.recordAttempt(session, puzzle.id, nextResponse, true), /outside the active puzzle step/)
  const partial = history.recordAttempt(session, puzzle.id, firstResponse, true)
  assert.equal(summarizeSession(partial).firstAttemptAccuracy, null)
  history.recordAttempt(session, puzzle.id, wrongRule, false)
  history.recordAttempt(session, puzzle.id, nextRule, true)
  const saved = history.recordAttempt(session, puzzle.id, nextResponse, true)
  const [outcome] = summarizeSession(saved).puzzles
  assert.deepEqual(saved.attempts.map(attempt => attempt.response), [firstResponse, wrongRule, nextRule, nextResponse])
  assert.deepEqual(outcome.finalAnswer, [firstResponse, nextRule, nextResponse])
  assert.equal(outcome.firstAttemptCorrect, false)
  assert.equal(outcome.eventuallyCorrect, true)
})

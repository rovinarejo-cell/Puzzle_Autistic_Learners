import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary } from '../src/data/puzzles/index.ts'
import { selectNextPuzzle } from '../src/modules/adaptiveEngine.ts'
import { guidanceFor, normalizeSupport, supportNames, supportOptions, workedExample } from '../src/modules/puzzle/instructionalSupport.ts'
import { createResponseHistory, createResponseSession, summarizeSession, trackPuzzle } from '../src/services/responseHistory.ts'

const choice = puzzleLibrary.find(puzzle => puzzle.id === 'pat-01')
const ordering = puzzleLibrary.find(puzzle => puzzle.kind === 'order')
const sorting = puzzleLibrary.find(puzzle => puzzle.kind === 'rule-change')

function recommendation(errors, hints) {
  const recentHistory = [1, 2, 3].map(day => ({
    sessionId: 'fixture', puzzleId: `puzzle-${day}`, domain: 'pattern', difficulty: 1,
    timestamp: `2026-01-0${day}T12:00:00Z`, correct: true, firstAttemptCorrect: day !== 3 || errors === 0,
    attemptCount: day === 3 ? errors + 1 : 1, incorrectAttemptCount: day === 3 ? errors : 0, hintCount: day === 3 ? hints : 0,
  }))
  return selectNextPuzzle({ domain: 'pattern', currentDifficulty: 2, recentHistory, presentedPuzzleIds: [], library: puzzleLibrary })
}

test('each recommendation maps to a label and prioritizes its optional support', () => {
  for (const [errors, hints, level, label, firstOffer] of [
    [0, 0, 'independent', 'Independent', 'visual-hint'],
    [1, 0, 'visual-hint', 'Visual hint', 'visual-hint'],
    [0, 2, 'visual-hint', 'Visual hint', 'visual-hint'],
    [2, 0, 'guided', 'Guided support', 'guided'],
    [3, 4, 'guided', 'Guided support', 'guided'],
    [4, 0, 'demonstration', 'Demonstration', 'demonstration'],
    [0, 5, 'demonstration', 'Demonstration', 'demonstration'],
  ]) {
    const decision = recommendation(errors, hints)
    assert.equal(decision.supportLevel, level)
    assert.equal(supportNames[level], label)
    assert.equal(supportOptions(level)[0], firstOffer)
    assert.equal(new Set(supportOptions(level)).size, 3)
    assert.equal(decision.selectedDifficulty, errors >= 2 || hints >= 3 ? 1 : 2)
  }
  assert.equal(normalizeSupport('standard'), 'independent')
  assert.equal(normalizeSupport(undefined), 'independent')
})

test('guidance matches interaction and rule stage; worked examples carry equivalent labels', () => {
  assert.match(guidanceFor(choice, 'answer')[1], /answer choice/)
  assert.match(guidanceFor(ordering, 'answer')[1], /place it/)
  assert.match(guidanceFor(sorting, 'first-sort')[1], /one card/)
  assert.match(guidanceFor(sorting, 'alternative-rule')[1], /Compare each option/)
  for (const domain of ['pattern', 'sequence', 'classification', 'flexibility']) {
    const example = workedExample(puzzleLibrary.find(puzzle => puzzle.domain === domain))
    assert.equal(example.items.length, example.labels.length)
    assert.ok(example.labels.every(label => label.trim().length > 0))
    assert.ok(example.explanation)
  }
})

function sessionSetup() {
  const values = new Map()
  const storage = { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) }
  const history = createResponseHistory(storage)
  const session = createResponseSession('fixture', 'pattern', [trackPuzzle(choice)])
  const submit = () => history.recordAttempt(session, choice.id, { step: 'answer', kind: 'choice', option: choice.answer }, true)
  return { history, session, storage, submit }
}

test('a puzzle can be solved independently without logging a recommendation as use', () => {
  const { history, session, submit } = sessionSetup()
  history.startSession({ ...session, adaptationDecisions: [{ ...recommendation(4, 0), timestamp: session.startedAt, previousDifficulty: 2 }] })
  const result = submit()
  assert.equal(summarizeSession(result).completedCount, 1)
  assert.deepEqual(result.hints, [])
  assert.deepEqual(result.supportUses ?? [], [])
})

test('actual support use persists by puzzle and step, and only revealed visual hints increment hint counts', () => {
  const { history, session, storage, submit } = sessionSetup()
  const options = ['repeat-instruction', 'guided', 'demonstration', 'visual-hint', 'visual-hint']
  for (const option of options) history.recordSupport(session, choice.id, 'answer', option)
  const result = submit()
  assert.deepEqual(result.supportUses.map(event => event.support), options)
  assert.equal(result.hints.length, 2)
  assert.equal(result.attempts[0].hintCount, 2)
  assert.equal(new Set(result.supportUses.map(event => event.supportUseId)).size, 5)
  assert.ok(result.supportUses.every(event => event.puzzleId === choice.id && event.step === 'answer' && Number.isFinite(Date.parse(event.timestamp))))
  assert.deepEqual(createResponseHistory(storage).readSession(session.sessionId), result)
})

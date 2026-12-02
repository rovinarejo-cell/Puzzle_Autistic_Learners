import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary } from '../src/data/puzzles/index.ts'
import { availableActivities, introductoryActivity, recommendActivity } from '../src/modules/activitySelection.ts'
import { createResponseHistory, createResponseSession, trackPuzzle } from '../src/services/responseHistory.ts'

const puzzle = id => puzzleLibrary.find(item => item.id === id)
const choice = option => ({ step: 'answer', kind: 'choice', option })

function fixture() {
  const values = new Map()
  const storage = {
    get length() { return values.size },
    key: index => [...values.keys()][index] ?? null,
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value),
    removeItem: key => values.delete(key),
  }
  return createResponseHistory(storage)
}

test('opening suggestions honor the selected domain and starting difficulty', () => {
  const draft = createResponseSession('demo-orbit', 'sequence', [])
  const opening = introductoryActivity(draft, 2)
  assert.equal(opening.nextPuzzleId, 'seq-06')
  assert.equal(opening.selectedDifficulty, 2)
  assert.match(opening.reason, /Level 2/)
  assert.ok(availableActivities(draft).every(item => item.domain === 'sequence'))
})

test('facilitator must choose the next puzzle and overrides preserve the engine suggestion', () => {
  const history = fixture()
  const session = history.startSession({
    ...createResponseSession('demo-orbit', 'pattern', [trackPuzzle(puzzle('pat-06'))]),
    facilitated: true, demonstration: true, puzzleLimit: 5,
  })
  const first = recommendActivity(session, 2, [])
  assert.throws(() => history.recordAdaptation(session, first, trackPuzzle(puzzle('pat-01'))), /outside the active session/)
  const completed = history.recordAttempt(session, 'pat-06', choice('Blue'), true)
  const decision = recommendActivity(completed, 2, [])
  assert.equal(decision.nextPuzzleId, 'pat-01')
  assert.throws(() => history.recordAdaptation(session, decision, trackPuzzle(puzzle('pat-01'))), /Invalid adaptive puzzle selection/)
  const choiceRecord = { ...decision, facilitatorChoice: { mode: 'alternative', puzzleId: 'pat-03', difficulty: 1 } }
  const next = history.recordAdaptation(session, choiceRecord, trackPuzzle(puzzle('pat-03')))
  assert.equal(next.puzzles.at(-1).puzzleId, 'pat-03')
  assert.equal(next.adaptationDecisions[0].nextPuzzleId, 'pat-01')
  assert.deepEqual(next.adaptationDecisions[0].facilitatorChoice, choiceRecord.facilitatorChoice)
  assert.ok(!availableActivities(next).some(item => ['pat-03','pat-06'].includes(item.id)))
  const ended = history.endSession(next)
  assert.equal(ended.status, 'ended-early')
  assert.equal(ended.attempts.length, 1)
  assert.equal(ended.adaptationDecisions.length, 1)
})

test('reset removes demonstration and guest history and preserves other saved history', () => {
  const history = fixture()
  const builtIn = history.startSession(createResponseSession('demo-orbit', 'pattern', []))
  const fictional = history.startSession({ ...createResponseSession('demo-custom', 'pattern', []), demonstration: true, facilitated: true })
  const guest = history.startSession(createResponseSession(null, 'pattern', []))
  const existing = history.startSession(createResponseSession('other-local-profile', 'pattern', []))
  history.removeDemonstrationSessions(['demo-orbit'])
  assert.equal(history.readSession(builtIn.sessionId), null)
  assert.equal(history.readSession(fictional.sessionId), null)
  assert.equal(history.readSession(guest.sessionId), null)
  assert.deepEqual(history.listSessions(), [existing])
  assert.throws(() => history.endSession(fictional), /unavailable/)
})

test('an open standalone activity cannot recreate a session removed by demonstration reset', () => {
  const history = fixture()
  const session = history.startSession({
    ...createResponseSession(null, 'pattern', [trackPuzzle(puzzle('pat-01'))]),
    demonstration: true, puzzleLimit: 5,
  })
  history.removeDemonstrationSessions([])
  assert.throws(() => history.recordAttempt(session, 'pat-01', choice('Circle'), true), /Saved session is unavailable/)
  assert.deepEqual(history.listSessions(), [])
})

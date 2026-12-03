import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary } from '../src/data/puzzles/index.ts'
import { evaluateChoice, evaluateGroups, evaluateOrder, evaluateSort, placeItem } from '../src/utils/puzzleInteraction.ts'

for (const puzzle of puzzleLibrary) {
  test(`${puzzle.id}: accepts the correct answer and rejects incorrect answers`, () => {
    if (puzzle.kind === 'choice') {
      for (const option of puzzle.options) {
        assert.equal(evaluateChoice(puzzle, option.label), option.label === puzzle.answer)
      }
      assert.equal(evaluateChoice(puzzle, ''), false)
    } else if (puzzle.kind === 'group') {
      assert.equal(evaluateGroups(puzzle, puzzle.answer), true)
      assert.equal(evaluateGroups(puzzle, {}), false)
      const first = puzzle.content[0].label
      const wrongGroup = puzzle.groups.find(group => group !== puzzle.answer[first])
      assert.equal(evaluateGroups(puzzle, { ...puzzle.answer, [first]: wrongGroup }), false)
    } else if (puzzle.kind === 'order') {
      assert.equal(evaluateOrder(puzzle, puzzle.answer), true)
      assert.equal(evaluateOrder(puzzle, [...puzzle.answer].reverse()), false)
      assert.equal(evaluateOrder(puzzle, [null, ...puzzle.answer.slice(1)]), false)
      assert.equal(evaluateOrder(puzzle, puzzle.answer.slice(1)), false)
    } else {
      for (const round of ['first', 'next']) {
        const answer = puzzle.answer[round]
        const extra = puzzle.content.cards.find(card => !answer.includes(card.id))
        assert.equal(evaluateSort(puzzle, round, [...answer].reverse()), true)
        assert.equal(evaluateSort(puzzle, round, answer.slice(1)), false)
        assert.equal(evaluateSort(puzzle, round, [...answer, extra.id]), false)
        assert.equal(evaluateSort(puzzle, round, [...answer, answer[0]]), false)
      }
    }
  })
}

test('placing items fills slots, returns a displaced item to the pool, and swaps placed items', () => {
  const empty = [null, null, null]
  const filled = placeItem(empty, 'A', 1)
  assert.deepEqual(empty, [null, null, null])
  assert.deepEqual(filled, [null, 'A', null])
  assert.deepEqual(placeItem(filled, 'B', 1), [null, 'B', null])
  assert.deepEqual(placeItem(['C', 'A', null], 'A', 0), ['A', 'C', null])
  assert.deepEqual(placeItem(filled, 'A', 2), [null, null, 'A'])
})

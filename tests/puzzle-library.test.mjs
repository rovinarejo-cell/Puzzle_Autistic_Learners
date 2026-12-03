import assert from 'node:assert/strict'
import test from 'node:test'
import { puzzleLibrary, puzzleLevels } from '../src/data/puzzles/index.ts'

const domains = ['pattern', 'sequence', 'classification', 'flexibility']
const levels = [1, 2, 3]

function ruleKey(rule) {
  const terms = rule.conditions.map(({ attribute, value }) => `${attribute}=${value}`).sort()
  return [rule.match, terms]
}

function contentKey(puzzle) {
  if (puzzle.kind === 'rule-change') {
    const cards = puzzle.content.cards.map(({ id, ...features }) => JSON.stringify(features)).sort()
    return JSON.stringify([puzzle.kind, cards, ruleKey(puzzle.content.first), ruleKey(puzzle.content.next)])
  }
  const labels = puzzle.content.map(item => item.label.toLowerCase().trim())
  if (puzzle.kind === 'order') labels.sort()
  const options = puzzle.kind === 'choice' ? puzzle.options.map(item => item.label.toLowerCase().trim()).sort() : []
  return JSON.stringify([puzzle.kind, labels, options])
}

test('covers four domains at all three levels and uses unique IDs and content', () => {
  assert.ok(puzzleLibrary.length >= 60)
  assert.equal(new Set(puzzleLibrary.map(puzzle => puzzle.id)).size, puzzleLibrary.length)
  assert.deepEqual(Object.keys(puzzleLevels), levels.map(String))
  assert.deepEqual([...new Set(puzzleLibrary.map(puzzle => puzzle.domain))].sort(), [...domains].sort())
  assert.equal(new Set(puzzleLibrary.map(contentKey)).size, puzzleLibrary.length)
  for (const domain of domains) {
    for (const level of levels) {
      assert.ok(puzzleLibrary.filter(puzzle => puzzle.domain === domain && puzzle.level === level).length >= 5,
        `Expected at least five puzzles for ${domain}, level ${level}`)
    }
  }
})

for (const puzzle of puzzleLibrary) {
  test(`${puzzle.id}: valid metadata, content and answer`, () => {
    for (const field of ['id', 'title', 'instruction', 'explanation', 'hint']) {
      assert.ok(typeof puzzle[field] === 'string' && puzzle[field].trim(), `Missing ${field}`)
    }
    assert.ok(levels.includes(puzzle.level))
    assert.equal(puzzle.estimatedInteractionComplexity, {
      choice: 'Single choice', order: 'Reorder items', group: 'Group objects', 'rule-change': 'Apply two rules',
    }[puzzle.kind])
    if (puzzle.domain === 'flexibility') assert.equal(puzzle.kind, 'rule-change')

    if (puzzle.kind === 'rule-change') {
      const { cards, first, next } = puzzle.content
      assert.ok(cards.length >= 3)
      assert.equal(new Set(cards.map(card => card.id)).size, cards.length)
      assert.notDeepEqual(ruleKey(first), ruleKey(next))
      for (const [stage, rule] of Object.entries({ first, next })) {
        assert.ok(['all', 'any'].includes(rule.match))
        assert.ok(rule.conditions.length)
        for (const { attribute, value } of rule.conditions) {
          assert.ok(cards.some(card => card[attribute] === value), `Unknown condition: ${attribute}=${value}`)
        }
        const matches = cards.flatMap(card => {
          const count = rule.conditions.filter(condition => card[condition.attribute] === condition.value).length
          const fits = rule.match === 'all' ? count === rule.conditions.length : count > 0
          return fits ? [card.id] : []
        })
        assert.ok(matches.length > 0 && matches.length < cards.length)
        assert.deepEqual(puzzle.answer[stage], matches)
      }
      assert.notDeepEqual(puzzle.answer.first, puzzle.answer.next)
      return
    }

    assert.ok(puzzle.content.length)
    for (const { label, visual } of [...puzzle.content, ...(puzzle.options ?? [])]) {
      assert.ok(label.trim())
      if (visual) {
        assert.ok(visual.glyph.trim())
        assert.equal(visual.alt, label)
      }
    }
    if (puzzle.kind === 'choice') {
      const options = puzzle.options.map(option => option.label)
      assert.ok(options.length >= 2)
      assert.equal(new Set(options).size, options.length)
      assert.equal(options.filter(label => label === puzzle.answer).length, 1)
    } else if (puzzle.kind === 'group') {
      assert.equal(new Set(puzzle.groups).size, puzzle.groups.length)
      assert.deepEqual(Object.keys(puzzle.answer).sort(), puzzle.content.map(item => item.label).sort())
      assert.deepEqual([...new Set(Object.values(puzzle.answer))].sort(), [...puzzle.groups].sort())
    } else {
      const items = puzzle.content.map(item => item.label)
      assert.ok(items.length >= 3)
      assert.equal(new Set(items).size, items.length)
      assert.deepEqual([...puzzle.answer].sort(), [...items].sort())
      assert.notDeepEqual(puzzle.answer, items)
    }
  })
}

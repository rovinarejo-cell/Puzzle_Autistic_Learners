import type { Puzzle } from '../types/puzzles'
import { describeCard, describeRule } from '../utils/puzzleInteraction'
import { PuzzleItems } from './puzzle/PuzzleItems'

export function PuzzlePreview({ puzzle }: { puzzle: Puzzle }) {
  const answer = puzzle.kind === 'order' ? puzzle.answer.join(' → ') : puzzle.kind === 'choice' ? puzzle.answer : puzzle.kind === 'group'
    ? puzzle.groups.map(group => `${group}: ${Object.keys(puzzle.answer).filter(item => puzzle.answer[item] === group).join(', ')}`).join(' · ') : null

  return (
    <div className="puzzle-preview">
      <p>{puzzle.instruction}</p>
      {puzzle.kind === 'rule-change' ? (
        <>
          <ol className="puzzle-rules">
            <li><strong>First rule:</strong> {describeRule(puzzle.content.first)}</li>
            <li><strong>New rule:</strong> {describeRule(puzzle.content.next)}</li>
          </ol>
          <PuzzleItems items={puzzle.content.cards.map(card => ({ label: `Card ${card.id}: ${describeCard(card)}` }))} />
        </>
      ) : <PuzzleItems items={puzzle.content} ordered={puzzle.domain === 'pattern' || puzzle.domain === 'sequence'} />}
      {puzzle.kind === 'choice' && <>
        <h3>Answer options</h3>
        <PuzzleItems items={puzzle.options} />
      </>}
      <dl className="puzzle-notes">
        <div>
          <dt>Correct answer</dt>
          <dd>{puzzle.kind === 'rule-change'
            ? <><p>First rule: {puzzle.answer.first.join(', ')}</p><p>New rule: {puzzle.answer.next.join(', ')}</p></>
            : answer}</dd>
        </div>
        <div><dt>Explanation</dt><dd>{puzzle.explanation}</dd></div>
        <div><dt>Hint</dt><dd>{puzzle.hint}</dd></div>
        <div><dt>Estimated interaction complexity</dt><dd>{puzzle.estimatedInteractionComplexity}</dd></div>
      </dl>
    </div>
  )
}

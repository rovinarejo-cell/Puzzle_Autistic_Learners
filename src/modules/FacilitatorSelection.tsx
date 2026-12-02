import { useId, useState } from 'react'
import { puzzleLibrary } from '../data/puzzles'
import type { AdaptationRecord } from '../types/adaptation'
import type { Puzzle } from '../types/puzzles'
import { AdaptationDetails } from './puzzle/AdaptationDetails'

export function FacilitatorSelection({ decision, alternatives, onChoose }: {
  decision: AdaptationRecord
  alternatives: Puzzle[]
  onChoose: (puzzle: Puzzle, mode: 'accepted' | 'alternative') => void
}) {
  const [alternativeId, setAlternativeId] = useState('')
  const alternativeLabel = useId()
  const suggested = puzzleLibrary.find(puzzle => puzzle.id === decision.nextPuzzleId)
  const alternative = alternatives.find(puzzle => puzzle.id === alternativeId)
  return (
    <section className="facilitator-panel" aria-label="Next suggested activity">
      <h2>Next suggested activity</h2>
      {suggested ? <p><strong>{suggested.title} · Level {suggested.level}</strong></p> : <p>No suggestion at the recommended level.</p>}
      <AdaptationDetails decision={decision} />
      <div className="facilitator-actions">
        {suggested && <button className="primary-button" type="button" onClick={() => onChoose(suggested, 'accepted')}>Accept suggested activity</button>}
        {alternatives.length > 0 && <div className="profile-choice">
          <label htmlFor={alternativeLabel}>Choose another available puzzle</label>
          <select id={alternativeLabel} value={alternativeId} onChange={event => setAlternativeId(event.target.value)}>
            <option value="">Select a puzzle</option>
            {alternatives.map(puzzle => <option value={puzzle.id} key={puzzle.id}>Level {puzzle.level} · {puzzle.title}</option>)}
          </select>
          <button className="secondary-button" type="button" disabled={!alternative}
            onClick={() => { if (alternative) onChoose(alternative, 'alternative') }}>Use selected puzzle</button>
        </div>}
      </div>
    </section>
  )
}

import { useState } from 'react'
import { Link } from 'react-router'
import { domains } from '../data/domains'
import { puzzleLevels, puzzleLibrary } from '../data/puzzles'
import { PuzzlePreview } from '../modules/PuzzlePreview'

export function PuzzleLibraryPage() {
  const [domain, setDomain] = useState('')
  const [level, setLevel] = useState('')
  const visible = puzzleLibrary.filter(puzzle => (
    (!domain || puzzle.domain === domain) && (!level || String(puzzle.level) === level)
  ))

  return (
    <section className="content-page library-page">
      <Link className="library-back" to="/teacher">← Teacher dashboard</Link>
      <h1>Puzzle library</h1>
      <p className="intro">Inspect puzzle instructions, answers, and hints by reasoning area and level.</p>
      <div className="library-filters profile-fields">
        <div className="profile-choice">
          <label htmlFor="library-domain">Reasoning area</label>
          <select id="library-domain" value={domain} onChange={event => setDomain(event.target.value)}>
            <option value="">All reasoning areas</option>
            {domains.map(item => <option key={item.style} value={item.style}>{item.name}</option>)}
          </select>
        </div>
        <div className="profile-choice">
          <label htmlFor="library-level">Difficulty</label>
          <select id="library-level" value={level} onChange={event => setLevel(event.target.value)}>
            <option value="">All levels</option>
            {Object.entries(puzzleLevels).map(([value, label]) => <option key={value} value={value}>Level {value} · {label}</option>)}
          </select>
        </div>
      </div>
      <p className="library-count" role="status">{visible.length} of {puzzleLibrary.length} puzzles</p>
      <div className="puzzle-list">
        {visible.map(puzzle => (
          <details className="puzzle-entry" key={puzzle.id}>
            <summary>
              <strong>{puzzle.title}</strong>
              <span>{domains.find(item => item.style === puzzle.domain)?.name} · Level {puzzle.level} · {puzzle.id}</span>
            </summary>
            <PuzzlePreview puzzle={puzzle} />
          </details>
        ))}
      </div>
    </section>
  )
}

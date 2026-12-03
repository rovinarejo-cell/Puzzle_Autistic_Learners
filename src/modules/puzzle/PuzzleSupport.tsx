import { useState } from 'react'
import type { SupportLevel, SupportUsed } from '../../types/adaptation'
import type { Puzzle } from '../../types/puzzles'
import type { ResponseStep } from '../../types/responseHistory'
import { guidanceFor, supportNames, supportOptions, workedExample, type HelpPanel } from './instructionalSupport'

const labels: Record<HelpPanel, string> = { 'visual-hint': 'Show hint', guided: 'Show steps', demonstration: 'Show example' }

export function PuzzleSupport({ puzzle, step, level, preferSteps, onUse, onRepeat, onHighlight }: {
  puzzle: Puzzle
  step: ResponseStep
  level: SupportLevel
  preferSteps?: boolean
  onUse: (support: SupportUsed) => Promise<boolean>
  onRepeat: () => void
  onHighlight: (highlight: boolean) => void
}) {
  const [open, setOpen] = useState<HelpPanel | null>(null)
  const example = open === 'demonstration' ? workedExample(puzzle) : null
  const hint = step === 'first-sort' ? 'Read the first rule, then check each card for that feature.'
    : step === 'alternative-rule' ? 'Compare the feature or value in each rule with the one you just used.'
      : puzzle.hint

  async function toggle(panel: HelpPanel) {
    const next = open === panel ? null : panel
    if (next && !(await onUse(next))) return
    setOpen(next)
    onHighlight(next === 'visual-hint')
  }

  return (
    <section className="puzzle-support" aria-label="Optional puzzle support">
      <p>Recommended support: <strong>{supportNames[level]}</strong></p>
      <div className="play-actions">
        {supportOptions(level === 'independent' && preferSteps ? 'guided' : level).map(panel => (
          <button key={panel} type="button" className={`secondary-button ${panel === level ? 'support-recommended' : ''}`}
            aria-expanded={open === panel} aria-controls="puzzle-support-panel" onClick={() => toggle(panel)}>
            {open === panel ? labels[panel].replace('Show', 'Hide') : labels[panel]}
          </button>
        ))}
        <button type="button" className="secondary-button" onClick={async () => {
          if (await onUse('repeat-instruction')) onRepeat()
        }}>Repeat instruction</button>
      </div>
      <div className="play-hint support-panel" id="puzzle-support-panel" hidden={!open} aria-live="polite">
        {open === 'visual-hint' && <p><strong>Clue</strong> <mark>{hint}</mark></p>}
        {open === 'guided' && <ol>{guidanceFor(puzzle, step).map(instruction => <li key={instruction}>{instruction}</li>)}</ol>}
        {example && (
          <figure>
            <figcaption>Worked example with different items</figcaption>
            <ul className="puzzle-tiles" role="list">
              {example.items.map((glyph, index) => (
                <li className="puzzle-tile example-item" key={index}>
                  <span className="puzzle-glyph" aria-hidden="true"
                    data-example-colour={example.labels[index].split(' ')[0]}>{glyph}</span>
                  <span>{example.labels[index]}</span>
                </li>
              ))}
            </ul>
            <p>{example.explanation}</p>
          </figure>
        )}
      </div>
    </section>
  )
}

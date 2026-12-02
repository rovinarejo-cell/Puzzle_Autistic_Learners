import type { RuleCard } from '../../types/puzzles'
import { sortCardVisual } from '../../utils/puzzleInteraction'

export function SortControls({ cards, selected, onSelect, disabled }: {
  cards: RuleCard[]
  selected: string[]
  onSelect: (ids: string[]) => void
  disabled: boolean
}) {
  return (
    <fieldset className="play-fieldset" disabled={disabled}>
      <legend>Choose all cards that fit</legend>
      <div className="play-options sort-options">
        {cards.map(card => {
          const checked = selected.includes(card.id)
          const face = sortCardVisual(card)
          return (
            <label className="play-option" key={card.id}>
              <input type="checkbox" checked={checked}
                onChange={() => onSelect(checked ? selected.filter(id => id !== card.id) : [...selected, card.id])} />
              <span className="sort-face">
                <span className="sort-picture" data-size={card.size} data-fill={card.fill}
                  data-border={card.border} aria-hidden="true">
                  <span className="puzzle-glyph" style={{ color: face.visual.color }}>
                    {face.visual.glyph}
                  </span>
                  {card.dots !== 'zero' && <span className="sort-dots">{card.dots === 'one' ? '•' : '••'}</span>}
                </span>
                <span>{face.label}</span>
                <span className="sort-selected" aria-hidden="true">{checked ? '✓ Chosen' : 'Tap to choose'}</span>
              </span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

import type { RuleCard } from '../../types/puzzles'
import { sortCardVisual } from '../../utils/puzzleInteraction'
import { ItemFace } from './PuzzleItems'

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
          return (
            <label className="play-option" key={card.id}>
              <input type="checkbox" checked={checked}
                onChange={() => onSelect(checked ? selected.filter(id => id !== card.id) : [...selected, card.id])} />
              <span><ItemFace item={sortCardVisual(card)} /></span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}

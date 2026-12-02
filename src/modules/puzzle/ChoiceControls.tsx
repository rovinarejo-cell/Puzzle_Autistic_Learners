import type { PuzzleItem } from '../../types/puzzles'
import { ItemFace } from './PuzzleItems'

export function ChoiceControls({ items, selected, onSelect, disabled, legend }: {
  items: PuzzleItem[]
  selected: string
  onSelect: (label: string) => void
  disabled: boolean
  legend: string
}) {
  return (
    <fieldset className="play-fieldset" disabled={disabled}>
      <legend>{legend}</legend>
      <div className="play-options">
        {items.map(item => (
          <label className="play-option" key={item.label}>
            <input type="radio" name="puzzle-choice" checked={selected === item.label} onChange={() => onSelect(item.label)} />
            <span><ItemFace item={item} /></span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}

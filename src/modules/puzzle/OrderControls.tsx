import { useState, type DragEvent } from 'react'
import type { PuzzleItem } from '../../types/puzzles'
import { placeItem } from '../../utils/puzzleInteraction'
import { ItemFace } from './PuzzleItems'

const dragType = 'application/x-puzzle-grove-order'

export function OrderControls({ items, slots, onChange, disabled }: {
  items: PuzzleItem[]
  slots: (string | null)[]
  onChange: (slots: (string | null)[]) => void
  disabled: boolean
}) {
  const [selected, setSelected] = useState<string | null>(null)

  function place(label: string, destination: number) {
    if (disabled || !items.some(item => item.label === label)) return
    onChange(placeItem(slots, label, destination))
    setSelected(null)
  }

  function drop(event: DragEvent, destination: number) {
    event.preventDefault()
    place(event.dataTransfer.getData(dragType), destination)
  }

  return (
    <fieldset className="play-fieldset" disabled={disabled}>
      <legend>Arrange the items</legend>
      <p>Drag an item to a position, or choose an item and then choose its position.</p>
      <div className="play-options">
        {items.map(item => {
          const position = slots.indexOf(item.label)
          return (
            <button className="play-option" type="button" key={item.label}
              aria-pressed={selected === item.label} draggable={!disabled}
              onDragStart={event => {
                event.dataTransfer.setData(dragType, item.label)
                event.dataTransfer.effectAllowed = 'move'
              }}
              onClick={() => setSelected(selected === item.label ? null : item.label)}>
              <span><ItemFace item={item} />{position >= 0 && <small>In position {position + 1}</small>}</span>
            </button>
          )
        })}
      </div>
      <ol className="play-slots" aria-label="Answer positions" role="list">
        {slots.map((label, index) => (
          <li key={index}>
            <button className="play-slot" type="button" aria-disabled={!selected || disabled}
              onClick={() => { if (selected) place(selected, index) }}
              onDragOver={event => {
                if (!disabled && event.dataTransfer.types.includes(dragType)) event.preventDefault()
              }}
              onDrop={event => drop(event, index)}>
              <strong>Position {index + 1}</strong>
              <span>{label ?? 'Empty'}</span>
            </button>
          </li>
        ))}
      </ol>
      <button className="secondary-button" type="button"
        onClick={() => { onChange(slots.map(() => null)); setSelected(null) }}
        disabled={!selected && slots.every(slot => slot === null)}>Clear order</button>
    </fieldset>
  )
}

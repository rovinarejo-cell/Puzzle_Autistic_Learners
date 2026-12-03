import { useState, type ReactNode } from 'react'
import type { PuzzleItem } from '../../types/puzzles'
import { ItemFace } from './PuzzleItems'

const cardDrag = 'application/x-puzzle-grove-group'

export function GroupControls({ items, groups, placements, onPlace, disabled, renderItem }: {
  items: PuzzleItem[]
  groups: string[]
  placements: Record<string, string>
  onPlace: (item: string, group: string) => void
  disabled: boolean
  renderItem?: (item: PuzzleItem) => ReactNode
}) {
  const [selected, setSelected] = useState('')
  function place(item: string, group: string) {
    if (disabled || !items.some(candidate => candidate.label === item)) return
    onPlace(item, group)
    setSelected('')
  }
  return (
    <fieldset className="play-fieldset" disabled={disabled}>
      <legend>Sort the pictures</legend>
      <div className="group-pieces">
        {items.map(item => (
          <button key={item.label} className="group-piece" type="button" aria-pressed={selected === item.label}
            draggable={!disabled} onClick={() => setSelected(selected === item.label ? '' : item.label)}
            onDragStart={event => event.dataTransfer.setData(cardDrag, item.label)}>
            {renderItem ? renderItem(item) : <ItemFace item={item} />}
            {placements[item.label] && <small>{placements[item.label]}</small>}
          </button>
        ))}
      </div>
      <p className="group-instruction" aria-live="polite">
        {selected ? `${selected} selected. Choose a group.` : 'Choose a picture, then choose its group. You can also drag a picture.'}
      </p>
      <div className="group-bins">
        {groups.map(group => (
          <button key={group} type="button" className="group-bin" aria-disabled={!selected || disabled}
            onClick={() => { if (selected) place(selected, group) }}
            onDragOver={event => { if (!disabled && event.dataTransfer.types.includes(cardDrag)) event.preventDefault() }}
            onDrop={event => { event.preventDefault(); place(event.dataTransfer.getData(cardDrag), group) }}>
            <strong>{group}</strong>
            <span className="group-tray">
              {items.filter(item => placements[item.label] === group).map(item => (
                <span key={item.label} className="group-mini"><ItemFace item={item} /></span>
              ))}
              {!items.some(item => placements[item.label] === group) && <span className="group-placeholder">Empty</span>}
            </span>
          </button>
        ))}
      </div>
    </fieldset>
  )
}

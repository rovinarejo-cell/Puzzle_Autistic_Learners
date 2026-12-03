import type { PuzzleItem } from '../../types/puzzles'

export function ItemFace({ item }: { item: PuzzleItem }) {
  return (
    <>
      {item.label === '?' && <span className="puzzle-glyph puzzle-gap" aria-hidden="true">?</span>}
      {item.visual && (
        <span className="puzzle-glyph" aria-hidden="true" style={{ color: item.visual.color }}>{item.visual.glyph}</span>
      )}
      <span>{item.visual?.alt ?? (item.label === '?' ? 'Missing item' : item.label)}</span>
    </>
  )
}

export function PuzzleItems({ items, ordered = false }: { items: PuzzleItem[]; ordered?: boolean }) {
  const List = ordered ? 'ol' : 'ul'
  return (
    <List className="puzzle-tiles" role="list">
      {items.map((item, index) => <li className="puzzle-tile" data-gap={item.label === '?' || undefined} key={index}><ItemFace item={item} /></li>)}
    </List>
  )
}

import type { RuleCard } from '../../types/puzzles'
import { sortCardVisual } from '../../utils/puzzleInteraction'
import { GroupControls } from './GroupControls'

export const ruleBins = ['Fits this rule', 'Does not fit']

export function SortControls({ cards, placements, onPlace, disabled }: {
  cards: RuleCard[]
  placements: Record<string, string>
  onPlace: (item: string, group: string) => void
  disabled: boolean
}) {
  const items = cards.map(sortCardVisual)
  return (
    <GroupControls items={items} groups={ruleBins} placements={placements} onPlace={onPlace} disabled={disabled}
      renderItem={item => {
        const card = cards[items.findIndex(candidate => candidate.label === item.label)]
        return (
          <span className="sort-face">
            <span className="sort-picture" data-size={card.size} data-fill={card.fill} data-border={card.border} aria-hidden="true">
              <span className="puzzle-glyph" style={{ color: item.visual?.color }}>{item.visual?.glyph}</span>
              {card.dots !== 'zero' && <span className="sort-dots">{card.dots === 'one' ? '•' : '••'}</span>}
            </span>
            <span>{item.label}</span>
          </span>
        )
      }} />
  )
}

import { useId } from 'react'
import type { PlayPreferences } from '../../services/playPreferences'

export function PlayDisplaySettings({ preferences, onChange }: {
  preferences: PlayPreferences
  onChange: (preferences: PlayPreferences) => void
}) {
  const textSizeId = useId()
  return (
    <details className="play-display">
      <summary>Display settings</summary>
      <div>
        <div className="response-method"><label htmlFor={textSizeId}>Text size</label>
          <select id={textSizeId} value={preferences.textSize} onChange={event => {
            const textSize = event.target.value
            if (textSize === 'regular' || textSize === 'large' || textSize === 'extra-large') onChange({ ...preferences, textSize })
          }}>
            <option value="regular">Regular</option>
            <option value="large">Large</option>
            <option value="extra-large">Extra large</option>
          </select>
        </div>
        <label><input type="checkbox" checked={preferences.reducedMotion}
          onChange={event => onChange({ ...preferences, reducedMotion: event.target.checked })} /> Reduce motion</label>
      </div>
    </details>
  )
}

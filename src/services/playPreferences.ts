export interface PlayPreferences {
  textSize: 'regular' | 'large' | 'extra-large'
  reducedMotion: boolean
}

const key = 'puzzle-grove.play-preferences.v1'

export function readPlayPreferences(): PlayPreferences {
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null')
    const textSize = saved?.textSize === 'large' || saved?.textSize === 'extra-large' ? saved.textSize : 'regular'
    return { textSize, reducedMotion: saved?.reducedMotion === true }
  } catch {
    return { textSize: 'regular', reducedMotion: false }
  }
}

export function savePlayPreferences(preferences: PlayPreferences): void {
  try {
    localStorage.setItem(key, JSON.stringify(preferences))
  } catch {
    // The current session can still use the selected display settings.
  }
}

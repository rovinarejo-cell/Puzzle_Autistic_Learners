import type { Role } from '../types/exploration'

const key = 'puzzle-grove.role'

export function readRole(): Role | null {
  try {
    const value = localStorage.getItem(key)
    return value === 'learner' || value === 'teacher' ? value : null
  } catch {
    return null
  }
}

export function saveRole(role: Role): void {
  try {
    localStorage.setItem(key, role)
  } catch {
    // Navigation still works when browser storage is unavailable.
  }
}

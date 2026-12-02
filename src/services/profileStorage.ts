import { demoProfiles } from '../data/demoProfiles'
import type { ProfileState } from '../types/profiles'

const key = 'puzzle-grove.profiles.v1'

export function loadProfiles(): ProfileState {
  const saved = localStorage.getItem(key)
  if (saved === null) {
    return { learners: demoProfiles, facilitator: null, activeLearnerId: null }
  }
  const profiles = JSON.parse(saved) as ProfileState | null
  if (!profiles || !Array.isArray(profiles.learners)) {
    throw new Error('Invalid profile storage')
  }
  return profiles
}

export function storeProfiles(profiles: ProfileState): void {
  localStorage.setItem(key, JSON.stringify(profiles))
}

export { createId as createProfileId } from '../utils/createId'

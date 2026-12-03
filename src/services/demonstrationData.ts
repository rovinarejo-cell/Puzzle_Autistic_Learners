import { demoProfiles } from '../data/demoProfiles'
import { loadProfiles, storeProfiles } from './profileStorage'
import { createResponseHistory } from './responseHistory'

export function resetDemonstrationData() {
  const current = loadProfiles()
  const demoIds = new Set([
    ...demoProfiles.map(profile => profile.id),
    ...current.learners.filter(profile => profile.demonstration).map(profile => profile.id),
  ])
  const next = {
    ...current,
    learners: [...current.learners.filter(profile => !demoIds.has(profile.id)), ...demoProfiles],
    facilitatorLearnerId: current.facilitatorLearnerId && demoIds.has(current.facilitatorLearnerId) ? null : current.facilitatorLearnerId,
    activeLearnerId: current.activeLearnerId && demoIds.has(current.activeLearnerId) ? null : current.activeLearnerId,
  }
  createResponseHistory().removeDemonstrationSessions([...demoIds])
  storeProfiles(next)
  return next
}

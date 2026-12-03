import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { FacilitatorForm, LearnerForm } from '../modules/ProfileForms'
import { createProfileId, loadProfiles, storeProfiles } from '../services/profileStorage'
import { saveRole } from '../services/roleStorage'
import type { Role } from '../types/exploration'
import type { ProfileState } from '../types/profiles'

export function LocalSignInPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const [profiles] = useState(() => {
    try { return loadProfiles() } catch { return null }
  })
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState(false)
  const learner = role === 'learner'

  function enter(update?: (current: ProfileState) => ProfileState) {
    try {
      if (update) storeProfiles(update(loadProfiles()))
      saveRole(role)
      navigate(`/${role}`, { replace: true })
    } catch {
      setError(true)
    }
  }

  return (
    <section className="content-page">
      <Link className="library-back" to="/roles">← Choose a role</Link>
      <h1>{learner ? 'Learner sign-in' : 'Facilitator sign-in'}</h1>
      <p className="intro">Choose or register a fictional profile. These profiles and activity records stay in this browser.</p>
      {(!profiles || error) && <p role="alert" className="form-error">Profiles could not be saved or loaded. Check that browser storage is available.</p>}
      {profiles && (registering ? (
        <Card>
          <h2>{learner ? 'Register a learner' : 'Register a facilitator'}</h2>
          {learner ? <LearnerForm onCancel={() => setRegistering(false)} onSave={values => {
            const id = createProfileId()
            enter(current => ({
              ...current, activeLearnerId: id,
              learners: [...current.learners, { ...values, id, createdAt: new Date().toISOString(), demonstration: true }],
            }))
          }} /> : <FacilitatorForm onCancel={() => setRegistering(false)} onSave={values => {
            enter(current => {
              if (current.facilitator) throw new Error('Facilitator already registered')
              return { ...current, facilitator: { ...values, id: createProfileId() } }
            })
          }} />}
        </Card>
      ) : (
        <Card>
          <h2>{learner ? 'Choose your learner profile' : 'Your facilitator profile'}</h2>
          {learner ? (
            <div className="profile-actions">
              {profiles.learners.map(profile => <button key={profile.id} className="secondary-button" type="button"
                onClick={() => enter(current => {
                  if (!current.learners.some(item => item.id === profile.id)) throw new Error('Profile unavailable')
                  return { ...current, activeLearnerId: profile.id }
                })}>Sign in as {profile.displayName}</button>)}
            </div>
          ) : profiles.facilitator && <button className="secondary-button" type="button" onClick={() => enter()}>
            Sign in as {profiles.facilitator.name}
          </button>}
          {(learner || !profiles.facilitator) && <button className="primary-button" type="button"
            onClick={() => setRegistering(true)}>{learner ? 'Register learner' : 'Register facilitator'}</button>}
        </Card>
      ))}
    </section>
  )
}

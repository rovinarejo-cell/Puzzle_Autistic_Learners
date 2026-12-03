import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { PrimaryButton } from '../components/PrimaryButton'
import { ProgressIndicator } from '../components/ProgressIndicator'
import { LearnerDetails } from '../modules/LearnerDetails'
import { FacilitatorForm, LearnerForm } from '../modules/ProfileForms'
import { resetDemonstrationData } from '../services/demonstrationData'
import { createProfileId, loadProfiles, storeProfiles } from '../services/profileStorage'
import type { Role } from '../types/exploration'
import type { FacilitatorDetails, LearnerPreferences, LearnerProfile, ProfileState } from '../types/profiles'

function initialProfiles() {
  try {
    return { profiles: loadProfiles(), error: '' }
  } catch {
    return {
      profiles: { learners: [], activeLearnerId: null, facilitator: null } satisfies ProfileState,
      error: 'Saved profiles could not be loaded. Check that browser storage is available.',
    }
  }
}

export function DashboardPage({ role }: { role: Role }) {
  const [{ profiles, error }, setState] = useState(initialProfiles)
  const [notice, setNotice] = useState('')
  const [learnerForm, setLearnerForm] = useState<{ initial?: LearnerProfile } | null>(null)
  const [editingFacilitator, setEditingFacilitator] = useState(false)
  const navigate = useNavigate()
  const learner = role === 'learner'
  const selectedId = learner ? profiles.activeLearnerId : profiles.facilitatorLearnerId ?? profiles.activeLearnerId
  const activeLearner = profiles.learners.find(profile => profile.id === selectedId)

  function updateProfiles(update: (current: ProfileState) => ProfileState, message: string) {
    try {
      const next = update(loadProfiles())
      storeProfiles(next)
      setState({ profiles: next, error: '' })
      setNotice(message)
      return true
    } catch {
      setState(previous => ({ ...previous, error: 'The change could not be saved. Check that browser storage is available.' }))
      return false
    }
  }

  function saveLearner(values: LearnerPreferences) {
    const original = learnerForm?.initial
    const profile: LearnerProfile = {
      ...values,
      id: original?.id ?? createProfileId(),
      createdAt: original?.createdAt ?? new Date().toISOString(),
      demonstration: original?.demonstration ?? true,
    }
    if (updateProfiles(current => ({
      ...current,
      learners: original
        ? current.learners.map(item => item.id === original.id ? profile : item)
        : [...current.learners, profile],
    }), original ? 'Learner profile updated.' : 'Learner profile created.')) {
      setLearnerForm(null)
    }
  }

  function deleteLearner(profile: LearnerProfile) {
    if (!window.confirm(`Delete the learner profile for “${profile.displayName}”? This cannot be undone.`)) return
    if (updateProfiles(current => ({
      ...current,
      learners: current.learners.filter(item => item.id !== profile.id),
      activeLearnerId: current.activeLearnerId === profile.id ? null : current.activeLearnerId,
      facilitatorLearnerId: current.facilitatorLearnerId === profile.id ? null : current.facilitatorLearnerId,
    }), 'Learner profile deleted.') && learnerForm?.initial?.id === profile.id) {
      setLearnerForm(null)
    }
  }

  function selectLearner(profile: LearnerProfile) {
    if (updateProfiles(current => ({ ...current, [learner ? 'activeLearnerId' : 'facilitatorLearnerId']: profile.id }), 'Learner selected.')) {
      setLearnerForm(null)
      setEditingFacilitator(false)
    }
  }

  function resetDemo() {
    if (!window.confirm('Reset demonstration data? This restores the original fictional profiles and deletes demonstration and guest session history on this device.')) return
    try {
      const next = resetDemonstrationData()
      setState({ profiles: next, error: '' })
      setLearnerForm(null)
      setNotice('Demonstration data reset.')
    } catch {
      setState(previous => ({ ...previous, error: 'The demonstration reset could not be completed. Check browser storage and try again.' }))
    }
  }

  function saveFacilitator(values: FacilitatorDetails) {
    if (updateProfiles(current => ({
      ...current,
      facilitator: { ...values, id: current.facilitator?.id ?? createProfileId() },
    }), 'Facilitator profile saved.')) {
      setEditingFacilitator(false)
    }
  }

  return (
    <section className={`content-page profile-page ${learner && activeLearner ? {
      'Soft lavender': 'theme-lavender', 'Soft blue': 'theme-blue', Neutral: 'theme-neutral',
    }[activeLearner.visualTheme] : ''}`}>
      <ProgressIndicator step={2} />
      <h1>{learner ? 'Learner dashboard' : 'Teacher dashboard'}</h1>
      <p className="intro">{learner ? 'Choose your profile and explore the reasoning areas.' : 'Manage fictional learner profiles and guide puzzle activities on this device.'}</p>
      {error && <p role="alert" className="form-error">{error}</p>}
      <p role="status" className="profile-status">{notice}</p>
      {!learner && <div className="library-shortcut"><PrimaryButton to="/teacher/puzzles">Inspect puzzle library</PrimaryButton>
        <PrimaryButton to="/teacher/adaptation">Review adaptation history</PrimaryButton></div>}

      {!learner && <section className="facilitator-panel" aria-label="Facilitator activity controls">
        <h2>Facilitated activities</h2>
        <p>{activeLearner ? `Selected learner: ${activeLearner.displayName}` : 'Select a learner below to set up an activity.'}</p>
        {activeLearner && <div className="facilitator-actions">
          <PrimaryButton to={`/teacher/learners/${activeLearner.id}/setup`}>Set up activity</PrimaryButton>
          <button className="secondary-button" type="button" onClick={() => {
            if (updateProfiles(current => ({ ...current, activeLearnerId: activeLearner.id }), 'Learner selected.')) navigate('/learner')
          }}>Open learner dashboard</button>
          <Link className="secondary-button" to={`/teacher/learners/${activeLearner.id}/activity`}>View selected learner’s progress</Link>
        </div>}
      </section>}
      {learner ? (
        <Card>
          <h2>{activeLearner ? `Welcome, ${activeLearner.displayName}` : 'Reasoning areas'}</h2>
          {activeLearner?.demonstration && <span className="demo-label">Demonstration data</span>}
          <p>{activeLearner ? 'Your profile is selected.' : 'Select a profile before playing so your facilitator can review your progress.'}</p>
          {activeLearner ? <PrimaryButton to="/domains">Browse reasoning areas</PrimaryButton>
            : <PrimaryButton to="/learner/sign-in">Sign in or register</PrimaryButton>}
          {activeLearner && <Link className="secondary-button progress-shortcut" to="/learner/progress">View your progress</Link>}
        </Card>
      ) : (
        <Card>
          <h2>Facilitator profile</h2>
          {editingFacilitator ? (
            <FacilitatorForm initial={profiles.facilitator ?? undefined} onSave={saveFacilitator} onCancel={() => setEditingFacilitator(false)} />
          ) : (
            <>
              {profiles.facilitator && <dl className="profile-details">
                <div><dt>Name</dt><dd>{profiles.facilitator.name}</dd></div>
                <div><dt>User ID</dt><dd>{profiles.facilitator.id}</dd></div>
                <div><dt>Role</dt><dd>{profiles.facilitator.role}</dd></div>
              </dl>}
              <button className="secondary-button" type="button" onClick={() => { setLearnerForm(null); setEditingFacilitator(true) }}>
                {profiles.facilitator ? 'Edit facilitator profile' : 'Create facilitator profile'}
              </button>
            </>
          )}
        </Card>
      )}

      <section className="profiles-section" aria-labelledby="learners-heading">
        <div className="section-heading">
          <h2 id="learners-heading">Learner profiles</h2>
          {!learner && !learnerForm && <button className="secondary-button" type="button" onClick={() => { setEditingFacilitator(false); setLearnerForm({}) }}>Create learner profile</button>}
        </div>
        {learnerForm && !learnerForm.initial && !learner && (
          <Card>
            <h3>New learner profile</h3>
            <LearnerForm onSave={saveLearner} onCancel={() => setLearnerForm(null)} />
          </Card>
        )}
        {profiles.learners.length === 0 && <p>No learner profiles yet.{learner && ' Ask your teacher or facilitator to create one.'}</p>}
        <div className="profile-list">
          {profiles.learners.map(profile => (
            <Card key={profile.id}>
              <div className="profile-title">
                <h3>{profile.displayName}</h3>
                {profile.demonstration && <span className="demo-label">Demonstration data</span>}
                {profile.id === activeLearner?.id && <span className="selected-label">Selected</span>}
              </div>
              {!learner && learnerForm?.initial?.id === profile.id ? (
                <LearnerForm initial={profile} onSave={saveLearner} onCancel={() => setLearnerForm(null)} />
              ) : (
                <>
                  {(!learner || profile.id === activeLearner?.id) && <LearnerDetails learner={profile} />}
                  <div className="profile-actions">
                    {(!learner || profile.id !== activeLearner?.id) &&
                      <button className="secondary-button" type="button" aria-label={`Select ${profile.displayName}`} onClick={() => selectLearner(profile)}>Select learner</button>}
                    {!learner && <>
                      <Link className="secondary-button" to={`/teacher/learners/${profile.id}/activity`}
                        aria-label={`Review activity for ${profile.displayName}`}>Review activity</Link>
                      <button className="secondary-button" type="button" aria-label={`Edit ${profile.displayName}`} onClick={() => { setEditingFacilitator(false); setLearnerForm({ initial: profile }) }}>Edit</button>
                      <button className="secondary-button danger-button" type="button" aria-label={`Delete ${profile.displayName}`} onClick={() => deleteLearner(profile)}>Delete</button>
                    </>}
                  </div>
                </>
              )}
            </Card>
          ))}
        </div>
      </section>
      {!learner && <section className="facilitator-panel" aria-label="Demonstration data">
        <h2>Demonstration data</h2>
        <p>Use fictional names and information in this local demonstration.</p>
        <button className="secondary-button danger-button" type="button" onClick={resetDemo}>Reset demonstration data</button>
      </section>}
    </section>
  )
}

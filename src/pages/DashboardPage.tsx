import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { PrimaryButton } from '../components/PrimaryButton'
import { LearnerDetails } from '../modules/LearnerDetails'
import { FacilitatorForm, LearnerForm } from '../modules/ProfileForms'
import { loadProfiles } from '../services/profileStorage'
import { selectForFacilitator, signOut, updateAccount } from '../services/workspace'
import type { Role } from '../types/exploration'
import type { LearnerProfile } from '../types/profiles'

export function DashboardPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const [profiles, setProfiles] = useState(loadProfiles)
  const [editing, setEditing] = useState<LearnerProfile | 'new' | null>(null)
  const [editingTeacher, setEditingTeacher] = useState(false)
  const [username, setUsername] = useState('')
  const [issued, setIssued] = useState<{ username: string; code: string } | null>(null)
  const codeNotice = useRef<HTMLDivElement>(null)
  useEffect(() => { if (issued) codeNotice.current?.focus() }, [issued])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const learner = role === 'learner'
  const active = profiles.learners.find(profile => profile.id === (learner ? profiles.activeLearnerId : profiles.facilitatorLearnerId))

  async function perform(action: () => Promise<void>) {
    if (busy) return
    setBusy(true)
    setError('')
    try { await action() } catch (error) {
      setError(error instanceof Error ? error.message : 'The change could not be saved.')
    } finally { setBusy(false) }
  }

  return (
    <section className="content-page profile-page">
      <h1>{learner ? 'Learner dashboard' : 'Teacher dashboard'}</h1>
      <button className="secondary-button" type="button" disabled={busy}
        onClick={() => void perform(async () => { await signOut(); navigate('/roles') })}>Sign out</button>
      {error && <p role="alert" className="form-error">{error}</p>}
      {learner && active ? (
        <section className="facilitator-panel">
          <h2>Welcome, {active.displayName}</h2>
          <div className="facilitator-actions">
            <PrimaryButton to="/domains">Browse reasoning areas</PrimaryButton>
            <Link className="secondary-button" to="/learner/progress">View your progress</Link>
          </div>
          <details>
            <summary>Activity preferences</summary>
            <form className="profile-form" onSubmit={event => {
              event.preventDefault()
              const fields = new FormData(event.currentTarget)
              void perform(async () => {
                await updateAccount(`learners/${active.id}`, 'PATCH', Object.fromEntries(fields))
                setProfiles(loadProfiles())
              })
            }}>
              <div className="profile-fields">
                <label>Visual theme<select name="visualTheme" defaultValue={active.visualTheme}><option>Soft lavender</option><option>Soft blue</option><option>Neutral</option></select></label>
                <label>Instructions<select name="instructionFormat" defaultValue={active.instructionFormat}><option>Short text</option><option>Pictures and text</option><option>Step by step</option></select></label>
                <label>Response method<select name="responseMethod" defaultValue={active.responseMethod}><option>Choose an answer</option><option>Arrange items</option><option>Type an answer</option></select></label>
              </div>
              <button className="primary-button" disabled={busy}>Save preferences</button>
            </form>
          </details>
        </section>
      ) : !learner && (
        <>
          <div className="library-shortcut">
            <PrimaryButton to="/teacher/puzzles">Inspect puzzle library</PrimaryButton>
            <PrimaryButton to="/teacher/adaptation">Review adaptation history</PrimaryButton>
          </div>
          <Card>
            <h2>Facilitator profile</h2>
            {editingTeacher ? <FacilitatorForm initial={profiles.facilitator ?? undefined} onCancel={() => setEditingTeacher(false)}
              onSave={values => void perform(async () => {
                await updateAccount('facilitator', 'PATCH', values)
                setProfiles(loadProfiles())
                setEditingTeacher(false)
              })} /> : <>
                <p>{profiles.facilitator?.name}</p>
                <button className="secondary-button" type="button" onClick={() => setEditingTeacher(true)}>Edit facilitator profile</button>
              </>}
          </Card>
          <section className="profiles-section" aria-label="Assigned learners">
            <div className="section-heading">
              <h2>Assigned learners</h2>
              <button type="button" className="secondary-button" onClick={() => { setUsername(''); setIssued(null); setEditing('new') }}>Create learner account</button>
            </div>
            {issued && <div className="facilitator-panel" role="status" tabIndex={-1} ref={codeNotice}>
              <p>Username: <strong>{issued.username}</strong></p>
              <p>Access code: <strong>{issued.code}</strong></p>
              <p>Give this code to the learner privately. It is shown here once.</p>
              <button type="button" className="secondary-button" onClick={() => setIssued(null)}>Hide code</button>
            </div>}
            {editing && <Card>
              <h3>{editing === 'new' ? 'Create learner account' : `Edit ${editing.displayName}`}</h3>
              {editing === 'new' && <div className="profile-fields"><label>Learner username
                <input value={username} onChange={event => setUsername(event.target.value)} maxLength={80} />
              </label></div>}
              <LearnerForm key={editing === 'new' ? 'new' : editing.id} initial={editing === 'new' ? undefined : editing}
                onCancel={() => setEditing(null)} onSave={values => void perform(async () => {
                  if (editing === 'new') {
                    const created = await updateAccount('learners', 'POST', { username, profile: values })
                    if (created.accessCode) setIssued({ username: username.trim().toLowerCase(), code: created.accessCode })
                  } else await updateAccount(`learners/${editing.id}`, 'PATCH', values)
                  setProfiles(loadProfiles())
                  setEditing(null)
                })} />
            </Card>}
            <div className="profile-list">
              {profiles.learners.map(profile => <Card key={profile.id}>
                <h3>{profile.displayName}</h3>
                <p>{profile.username}</p>
                <LearnerDetails learner={profile} />
                <div className="profile-actions">
                  <Link className="secondary-button" to={`/teacher/learners/${profile.id}/activity`}>Review activity</Link>
                  <Link className="secondary-button" to={`/teacher/learners/${profile.id}/setup`}
                    onClick={() => selectForFacilitator(profile.id)}>Set up activity</Link>
                  <button className="secondary-button" type="button" onClick={() => setEditing(profile)}>Edit learner</button>
                  <button className="secondary-button" type="button" disabled={busy} onClick={() => {
                    if (!profile.username || !window.confirm(`Generate a new code for ${profile.displayName}? The old code will stop working and the learner will be signed out.`)) return
                    const username = profile.username
                    void perform(async () => {
                      const result = await updateAccount(`learners/${profile.id}/access-code`, 'POST', {})
                      if (result.accessCode) setIssued({ username, code: result.accessCode })
                    })
                  }}>Generate new access code</button>
                </div>
              </Card>)}
            </div>
          </section>
        </>
      )}
    </section>
  )
}

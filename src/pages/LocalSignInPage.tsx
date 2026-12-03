import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router'
import { Card } from '../components/Card'
import { saveRole } from '../services/roleStorage'
import { signIn } from '../services/workspace'
import type { Role } from '../types/exploration'

export function LocalSignInPage({ role }: { role: Role }) {
  const navigate = useNavigate()
  const [search] = useSearchParams()
  const [registering, setRegistering] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const learner = role === 'learner'

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    setBusy(true)
    setError('')
    try {
      await signIn(role, String(fields.get('username')), String(fields.get('password')),
        registering ? String(fields.get('name')) : undefined)
      saveRole(role)
      const next = search.get('next') ?? ''
      const allowedLearnerRoute = /^\/(?:learner\/(?:progress|facilitated\/[a-f0-9]{32})|domains\/[a-z]+\/play)$/.test(next)
      navigate(learner && allowedLearnerRoute ? next : `/${role}`, { replace: true })
    } catch (error) {
      setError(error instanceof Error ? error.message : 'Sign-in failed.')
    } finally { setBusy(false) }
  }

  return (
    <section className="content-page">
      <Link className="library-back" to="/roles">← Choose a role</Link>
      <h1>{registering ? 'Register as a teacher' : learner ? 'Learner sign-in' : 'Teacher sign-in'}</h1>
      <p className="intro">{learner ? 'Use the username and access code your teacher gave you.' : 'Use a fictional profile for this prototype.'}</p>
      <Card>
        <form className="profile-form" onSubmit={submit}>
          <div className="profile-fields">
            {registering && <label>Display name<input name="name" required maxLength={60} /></label>}
            <label>{learner ? 'Username' : 'Email or username'}
              <input name="username" required autoComplete="username" maxLength={80} />
            </label>
            <label>{learner ? 'Access code' : 'Password'}
              <input name="password" type="password" required minLength={registering ? 12 : undefined}
                maxLength={128} autoComplete={registering ? 'new-password' : 'current-password'} />
            </label>
          </div>
          {error && <p role="alert" className="form-error">{error}</p>}
          <div className="profile-actions">
            <button className="primary-button" disabled={busy}>{registering ? 'Create teacher account' : 'Sign in'}</button>
            {!learner && <button className="secondary-button" type="button" disabled={busy} onClick={() => {
              setRegistering(!registering)
              setError('')
            }}>{registering ? 'Back to sign-in' : 'Register as a teacher'}</button>}
          </div>
        </form>
      </Card>
    </section>
  )
}

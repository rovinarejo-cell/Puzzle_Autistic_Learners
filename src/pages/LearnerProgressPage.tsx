import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { PrimaryButton } from '../components/PrimaryButton'
import { LearnerProgress } from '../modules/progress/LearnerProgress'
import { learnerProgress } from '../modules/progress/progressMetrics'
import { loadProfiles } from '../services/profileStorage'
import { refreshWorkspace } from '../services/workspace'
import { browserHistory } from '../services/browserHistory'

function ProgressView({ learnerId }: { learnerId?: string }) {
  const facilitator = learnerId !== undefined
  function readProgress() {
    try {
      const profiles = loadProfiles()
      const learner = profiles.learners.find(profile => profile.id === (learnerId ?? profiles.activeLearnerId))
      if (!learner) return { error: false }
      const sessions = browserHistory.listSessions(learner.id)
      return { learner, progress: learnerProgress(sessions, learner.id), sessions, error: false }
    } catch {
      return { error: true }
    }
  }
  const [data, setData] = useState(readProgress)
  useEffect(() => {
    let mounted = true
    const refresh = async () => {
      try {
        const { account } = await refreshWorkspace()
        if (mounted) setData(account.role === (facilitator ? 'teacher' : 'learner') ? readProgress() : { error: true })
      } catch {
        if (mounted) setData({ error: true })
      }
    }
    const interval = window.setInterval(refresh, 3500)
    window.addEventListener('storage', refresh)
    window.addEventListener('focus', refresh)
    return () => {
      mounted = false
      window.clearInterval(interval)
      window.removeEventListener('storage', refresh)
      window.removeEventListener('focus', refresh)
    }
  }, [learnerId])
  const { learner, progress, sessions, error } = data
  return (
    <section className="content-page progress-page">
      <Link className="library-back" to={facilitator ? '/teacher' : '/learner'}>
        ← {facilitator ? 'Teacher dashboard' : 'Learner dashboard'}
      </Link>
      <h1>{facilitator ? 'Learner activity' : 'Your progress'}</h1>
      {error ? <p role="alert" className="form-error">Activity history could not be loaded.</p> : learner && progress ? (
        <>
          <p className="intro">{learner.displayName} {learner.demonstration && <span className="demo-label">Demonstration data</span>}</p>
          <LearnerProgress progress={progress} facilitatorSessions={facilitator ? sessions : undefined} />
        </>
      ) : (
        <>
          <p className="intro">{facilitator ? 'This learner profile is unavailable.' : 'Select a learner profile to view its saved activity.'}</p>
          <PrimaryButton to={facilitator ? '/teacher' : '/learner'}>{facilitator ? 'Back to teacher dashboard' : 'Select a learner'}</PrimaryButton>
        </>
      )}
    </section>
  )
}

export function LearnerProgressPage() {
  const { learnerId } = useParams()
  return <ProgressView key={learnerId ?? 'self'} learnerId={learnerId} />
}

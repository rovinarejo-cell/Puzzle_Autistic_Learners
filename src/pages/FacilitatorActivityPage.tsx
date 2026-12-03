import { browserHistory as history } from '../services/browserHistory'
import { persistActivity } from '../services/workspace'
import { useId, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router'
import { PrimaryButton } from '../components/PrimaryButton'
import { domains } from '../data/domains'
import { puzzleLevels, puzzleLibrary } from '../data/puzzles'
import { useSessionUpdates } from '../hooks/useSessionUpdates'
import { availableActivities, introductoryActivity, recommendActivity } from '../modules/activitySelection'
import { FacilitatorSelection } from '../modules/FacilitatorSelection'
import { SessionActivitySummary } from '../modules/progress/SessionActivitySummary'
import { loadProfiles } from '../services/profileStorage'
import { createResponseSession, summarizeSession, trackPuzzle } from '../services/responseHistory'
import type { AdaptationRecord } from '../types/adaptation'
import type { Puzzle, PuzzleDomain, PuzzleLevel } from '../types/puzzles'


function saveChoice(decision: AdaptationRecord, puzzle: Puzzle, mode: 'accepted' | 'alternative'): AdaptationRecord {
  return { ...decision, facilitatorChoice: { puzzleId: puzzle.id, difficulty: puzzle.level, mode } }
}

function SetupActivity({ learnerId }: { learnerId: string }) {
  const [domain, setDomain] = useState<PuzzleDomain>('pattern')
  const [level, setLevel] = useState<PuzzleLevel>(1)
  const [error, setError] = useState(false)
  const domainId = useId()
  const levelId = useId()
  const navigate = useNavigate()
  const [draft] = useState(() => createResponseSession(learnerId, 'pattern', []))
  const session = { ...draft, domain }
  const decision = introductoryActivity(session, level)
  const alternatives = availableActivities(session).filter(puzzle => puzzle.level === level && puzzle.id !== decision.nextPuzzleId)

  return (
    <>
      <div className="profile-fields facilitator-settings">
        <div className="profile-choice"><label htmlFor={domainId}>Reasoning domain</label>
          <select id={domainId} value={domain} onChange={event => {
            const next = domains.find(item => item.style === event.target.value)
            if (next) setDomain(next.style)
          }}>
            {domains.map(item => <option value={item.style} key={item.style}>{item.name}</option>)}
          </select>
        </div>
        <div className="profile-choice"><label htmlFor={levelId}>Starting difficulty</label>
          <select id={levelId} value={level} onChange={event => {
            const next = Number(event.target.value)
            if (next === 1 || next === 2 || next === 3) setLevel(next)
          }}>
            {([1, 2, 3] as const).map(value => <option key={value} value={value}>Level {value} · {puzzleLevels[value]}</option>)}
          </select>
        </div>
      </div>
      {error && <p role="alert" className="form-error">The activity could not be started. Check that browser storage is available.</p>}
      <FacilitatorSelection key={`${domain}-${level}`} decision={decision} alternatives={alternatives} onChoose={async (puzzle, mode) => {
        try {
          const started = await persistActivity(history.startSession({
            ...session, startedAt: new Date().toISOString(), puzzleLimit: 5, facilitated: true, demonstration: true,
            puzzles: [trackPuzzle(puzzle)], adaptationDecisions: [saveChoice(decision, puzzle, mode)],
          }))
          navigate(`/teacher/sessions/${started.sessionId}`)
        } catch {
          setError(true)
        }
      }} />
    </>
  )
}

function ManageActivity({ sessionId }: { sessionId: string }) {
  const [session, setSession] = useState(() => history.readSession(sessionId))
  const [error, setError] = useState(false)
  useSessionUpdates(sessionId, setSession)
  if (!session?.facilitated) return <p>This facilitated session is unavailable.</p>
  const domain = domains.find(item => item.style === session.domain)
  if (!domain) return <p>This reasoning domain is unavailable.</p>
  const active = session.puzzles.at(-1)
  const puzzle = puzzleLibrary.find(item => item.id === active?.puzzleId)
  const outcome = summarizeSession(session).puzzles.at(-1)
  const ready = outcome?.status === 'completed' || outcome?.status === 'skipped'
  let decision: AdaptationRecord | undefined
  if (session.status === 'in-progress' && ready && active) {
    decision = recommendActivity(session, active.difficulty, history.listSessions(session.learnerId))
  }
  const learner = loadProfiles().learners.find(item => item.id === session.learnerId)

  return (
    <>
      <p className="intro">{learner?.displayName ?? 'Learner profile unavailable'} · {domain.name} · Demonstration data</p>
      {error && <p role="alert" className="form-error">The session change could not be saved. Check the current activity and try again.</p>}
      {session.status === 'in-progress' ? (
        <>
          <section className="facilitator-panel" aria-label="Current activity">
            <h2>Current activity</h2>
            {puzzle && <p>{puzzle.title} · Level {puzzle.level}</p>}
            <details className="play-decision">
              <summary>Ideas for helping the learner</summary>
              <ol className="facilitator-coaching">
                <li>Read the instruction together and give the learner time to look at the pieces.</li>
                <li>Ask them to point to one clue or show you their first move.</li>
                <li>If they want help, open a hint, show the steps, or try the separate worked example together.</li>
              </ol>
            </details>
            <p role="status">{ready ? 'Ready for facilitator selection.' : 'Waiting for the learner to finish or skip this puzzle.'}</p>
            <p>Share the learner activity link with the signed-in learner. On one computer, use a separate browser profile for the learner.</p>
            <div className="facilitator-actions">
              <Link className="secondary-button" to={`/learner/facilitated/${session.sessionId}`} target="_blank" rel="noopener">
                Open learner activity link
              </Link>
              <button className="secondary-button" type="button" onClick={async () => {
                try { setSession(await persistActivity(history.endSession(session))); setError(false) } catch { setError(true) }
              }}>End session</button>
            </div>
          </section>
          {decision && <FacilitatorSelection key={puzzle?.id} decision={decision}
            alternatives={availableActivities(session).filter(item => item.id !== decision.nextPuzzleId)}
            onChoose={async (selected, mode) => {
              try {
                setSession(await persistActivity(history.recordAdaptation(session, saveChoice(decision, selected, mode), trackPuzzle(selected))))
                setError(false)
              } catch { setError(true) }
            }} />}
        </>
      ) : (
        <section aria-label="Facilitated session summary">
          <h2>Session complete</h2>
          <SessionActivitySummary session={session} domain={domain} hasLearner={false} facilitated />
          {learner && <PrimaryButton to={`/teacher/learners/${learner.id}/activity`}>Review learner activity</PrimaryButton>}
        </section>
      )}
    </>
  )
}

export function FacilitatorActivityPage() {
  const { learnerId, sessionId } = useParams()
  const [lookup] = useState(() => {
    try {
      return { profiles: loadProfiles(), session: sessionId ? history.readSession(sessionId) : null }
    } catch {
      return null
    }
  })
  const learner = lookup?.profiles.learners.find(item => item.id === (learnerId ?? lookup.profiles.activeLearnerId))
  const existing = learner && !sessionId ? history.listSessions(learner.id).find(item => item.facilitated && item.status === 'in-progress') : undefined
  return (
    <section className="content-page">
      <Link className="library-back" to="/teacher">← Teacher dashboard</Link>
      <h1>Facilitated activity</h1>
      {!lookup ? <p role="alert" className="form-error">Saved session information could not be loaded.</p> : sessionId ? (
        <ManageActivity key={sessionId} sessionId={sessionId} />
      ) : learner ? (
        <>
          <p className="intro">Activity for {learner.displayName}. Suggestions use puzzle activity and require facilitator approval.</p>
          {existing && <p className="library-back"><Link to={`/teacher/sessions/${existing.sessionId}`}>Resume open session</Link></p>}
          <SetupActivity key={learner.id} learnerId={learner.id} />
        </>
      ) : <p className="intro">Select a learner on the teacher dashboard to set up an activity.</p>}
    </section>
  )
}

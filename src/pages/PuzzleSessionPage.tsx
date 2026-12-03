import { useCallback, useEffect, useState, useRef } from 'react'
import { Link, useLocation, useParams } from 'react-router'
import { PrimaryButton } from '../components/PrimaryButton'
import { domains } from '../data/domains'
import { puzzleLibrary } from '../data/puzzles'
import { useSessionUpdates } from '../hooks/useSessionUpdates'
import { recommendActivity } from '../modules/activitySelection'
import { AdaptationDetails } from '../modules/puzzle/AdaptationDetails'
import { SessionActivitySummary } from '../modules/progress/SessionActivitySummary'
import { PlayDisplaySettings } from '../modules/puzzle/PlayDisplaySettings'
import { normalizeSupport } from '../modules/puzzle/instructionalSupport'
import { PuzzleActivity } from '../modules/puzzle/PuzzleActivity'
import { collectPerformance } from '../services/adaptationHistory'
import { readPlayPreferences, savePlayPreferences } from '../services/playPreferences'
import { loadProfiles } from '../services/profileStorage'
import { createResponseHistory, createResponseSession, summarizeSession, trackPuzzle } from '../services/responseHistory'
import type { PuzzleLevel } from '../types/puzzles'
import type { LearnerProfile } from '../types/profiles'
import type { Domain } from '../types/exploration'
import type { ResponseSession } from '../types/responseHistory'

function playSuccessSound() {
  try {
    const context = new AudioContext()
    const note = context.createOscillator()
    const volume = context.createGain()
    const now = context.currentTime
    note.type = 'sine'
    note.frequency.value = 523.25
    volume.gain.setValueAtTime(0, now)
    volume.gain.linearRampToValueAtTime(0.045, now + 0.035)
    volume.gain.linearRampToValueAtTime(0, now + 0.16)
    note.connect(volume).connect(context.destination)
    note.onended = () => { void context.close().catch(() => {}) }
    note.start(now)
    note.stop(now + 0.17)
    void context.resume().catch(() => { void context.close().catch(() => {}) })
  } catch {
    // Feedback remains visible when audio is unavailable.
  }
}

const history = createResponseHistory()

function selectedLearner(learnerId?: string): LearnerProfile | undefined {
  try {
    const profiles = loadProfiles()
    return profiles.learners.find(profile => profile.id === (learnerId ?? profiles.activeLearnerId))
  } catch {
    return undefined
  }
}

const sessionLimit = 5

function selectForSession(session: ResponseSession, currentDifficulty: PuzzleLevel, earlierSessions: ResponseSession[]) {
  const decision = recommendActivity(session, currentDifficulty, earlierSessions)
  const puzzle = puzzleLibrary.find(item => item.id === decision.nextPuzzleId)
  return { decision, puzzle: puzzle ? trackPuzzle(puzzle) : null }
}

function startSession(domain: Domain, learner: LearnerProfile | undefined): ResponseSession {
  const learnerId = learner?.id ?? null
  const session = createResponseSession(learnerId, domain.style, [])
  let earlierSessions: ResponseSession[] = []
  try {
    if (learnerId) earlierSessions = history.listSessions(learnerId).filter(item => item.domain === domain.style)
  } catch {
    // Storage failures are reported by the session's save operation.
  }
  const recentDifficulty = collectPerformance(earlierSessions)
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))[0]?.difficulty ?? 1
  const { decision, puzzle } = selectForSession(session, recentDifficulty, earlierSessions)
  return {
    ...session, demonstration: learner?.demonstration ?? true, puzzleLimit: sessionLimit, puzzles: puzzle ? [puzzle] : [],
    adaptationDecisions: [decision],
    ...(puzzle ? {} : { status: 'finished', endedAt: decision.timestamp }),
  }
}

function PuzzleSession({ domain, facilitated }: { domain: Domain; facilitated?: ResponseSession }) {
  const [learner] = useState(() => selectedLearner(facilitated?.learnerId))
  const [session, setSession] = useState(() => facilitated ?? startSession(domain, learner))
  const [missing, setMissing] = useState(false)
  const registered = useRef(Boolean(facilitated))
  const [feedbackPuzzle, setFeedbackPuzzle] = useState<string | null>(null)
  const syncSession = useCallback((updated: ResponseSession | null) => {
    if (updated) setSession(updated)
    else if (registered.current) setMissing(true)
  }, [])
  useSessionUpdates(session.sessionId, syncSession)
  const [ended, setEnded] = useState(false)
  const [saveError, setSaveError] = useState(false)
  const [sound, setSound] = useState(false)
  const [display, setDisplay] = useState(readPlayPreferences)
  const title = useRef<HTMLHeadingElement>(null)
  const initialSession = useRef(session)
  const active = session.puzzles.at(-1)
  const puzzle = puzzleLibrary.find(item => item.id === active?.puzzleId)
  const decision = session.adaptationDecisions?.at(-1)
  const summary = summarizeSession(session)
  const outcome = summary.puzzles.at(-1)
  const waiting = Boolean(facilitated && (outcome?.status === 'completed' || outcome?.status === 'skipped') && feedbackPuzzle !== puzzle?.id)
  const done = ended || !puzzle || Boolean(facilitated && (session.status === 'ended-early' || (session.status === 'finished' && waiting)))
  const initialStep = active?.steps.find(step => !session.attempts.some(attempt =>
    attempt.puzzleId === active.puzzleId && attempt.response.step === step && attempt.correct))

  useEffect(() => {
    if (initialSession.current.facilitated) return
    try {
      history.startSession(initialSession.current)
      registered.current = true
    } catch {
      setSaveError(true)
    }
  }, [])

  function save(operation: () => ResponseSession): ResponseSession | null {
    try {
      if (!registered.current) {
        history.startSession(initialSession.current)
        registered.current = true
      }
      const next = operation()
      setSession(next)
      setSaveError(false)
      return next
    } catch {
      setSaveError(true)
      return null
    }
  }

  function endSession() {
    if (save(() => history.endSession(session))) setEnded(true)
  }

  function advance(current: ResponseSession = session) {
    if (facilitated) {
      setFeedbackPuzzle(null)
      return
    }
    if (current.puzzles.length >= sessionLimit) {
      endSession()
      return
    }
    const next = save(() => {
      const earlierSessions = history.listSessions(current.learnerId).filter(item => item.sessionId !== current.sessionId && item.domain === current.domain)
      const selection = selectForSession(current, puzzle?.level ?? 1, earlierSessions)
      return history.recordAdaptation(current, selection.decision, selection.puzzle)
    })
    if (next?.status === 'finished') setEnded(true)
  }

  useEffect(() => {
    if (done || waiting) title.current?.focus()
  }, [done, waiting])

  if (missing) return <section className="content-page">
    <h1>{facilitated ? 'Facilitated session unavailable' : 'Session unavailable'}</h1>
    <PrimaryButton to="/learner">Learner dashboard</PrimaryButton>
  </section>

  if (done || !puzzle) {
    return (
      <section className="content-page play-page" data-puzzle-domain={domain.style} data-text-size={display.textSize} data-reduced-motion={display.reducedMotion}>
        <h1 ref={title} tabIndex={-1}>Session complete</h1>
        <p className="intro">{summary.completedCount === 0
          ? 'Thanks for exploring. You can come back any time.'
          : `You solved ${summary.completedCount} ${summary.completedCount === 1 ? 'puzzle' : 'puzzles'} in ${domain.name}. Thanks for exploring!`}</p>
        <SessionActivitySummary session={session} domain={domain} hasLearner={Boolean(learner)} facilitated={Boolean(facilitated)} />
      </section>
    )
  }

  return (
    <section className="content-page play-page" data-puzzle-domain={domain.style} data-text-size={display.textSize} data-reduced-motion={display.reducedMotion}>
      <h1 ref={title} tabIndex={-1}>{domain.name}</h1>
      {facilitated && <p>Facilitated activity · Demonstration data</p>}
      {!facilitated && !learner && <p>Guest practice. <Link className="library-back" to="/learner/sign-in">Sign in to share future progress with your facilitator on this browser.</Link></p>}
      <div className="play-toolbar">
        <div className="play-progress">
          <label htmlFor="session-progress">Puzzle {session.puzzles.length} of {sessionLimit}</label>
          <progress id="session-progress" value={session.puzzles.length} max={sessionLimit} />
        </div>
        <div className="play-settings">
          <label><input type="checkbox" checked={sound} onChange={event => setSound(event.target.checked)} /> Sound</label>
          <button type="button" className="secondary-button" onClick={endSession}>End session</button>
        </div>
      </div>
      <PlayDisplaySettings preferences={display} onChange={preferences => {
        setDisplay(preferences)
        savePlayPreferences(preferences)
      }} />
      {saveError && <p role="alert" className="form-error">We couldn’t save this change. Check that browser storage is available, then try again.</p>}
      {waiting ? <p role="status" className="play-rule">Your facilitator will choose the next activity.</p> : outcome?.status !== 'skipped' && <PuzzleActivity key={puzzle.id} puzzle={puzzle}
        initialStep={facilitated ? initialStep : undefined}
        onAttempt={(response, correct) => {
          const next = save(() => history.recordAttempt(session, puzzle.id, response, correct))
          if (next && (response.step === 'answer' || response.step === 'next-sort') && correct) {
            if (facilitated) setFeedbackPuzzle(puzzle.id)
            if (sound) playSuccessSound()
          }
          return next !== null
        }}
        onSupport={(step, support) => save(() => history.recordSupport(session, puzzle.id, step, support)) !== null}
        support={normalizeSupport(decision?.supportLevel)}
        preferences={learner}
        onNext={() => advance()} />}
      {!facilitated && outcome?.status === 'skipped' ? (
        <button type="button" className="secondary-button skip-puzzle" onClick={() => advance()}>Continue</button>
      ) : !waiting && outcome?.status !== 'completed' && (
        <button type="button" className="secondary-button skip-puzzle" onClick={() => {
          const skipped = save(() => history.skipPuzzle(session, puzzle.id))
          if (skipped) advance(skipped)
        }}>Skip puzzle</button>
      )}
      {decision && <details className="play-decision">
        <summary>Why this puzzle? · Level {puzzle.level}</summary>
        <AdaptationDetails decision={decision} />
      </details>}
    </section>
  )
}

export function PuzzleSessionPage() {
  const { domain: slug } = useParams()
  const { key } = useLocation()
  const domain = domains.find(item => item.style === slug)
  if (!domain) return (
    <section className="content-page">
      <h1>Reasoning area not found</h1>
      <PrimaryButton to="/domains">Choose a reasoning area</PrimaryButton>
    </section>
  )
  return <PuzzleSession key={key} domain={domain} />
}

function FacilitatedPuzzleSession({ sessionId }: { sessionId: string }) {
  const [session] = useState(() => {
    try { return history.readSession(sessionId) } catch { return null }
  })
  const domain = domains.find(item => item.style === session?.domain)
  if (!session?.facilitated || !domain) return <section className="content-page">
    <h1>Facilitated session unavailable</h1>
    <PrimaryButton to="/learner">Learner dashboard</PrimaryButton>
  </section>
  return <PuzzleSession domain={domain} facilitated={session} />
}

export function FacilitatedPuzzlePage() {
  const { sessionId } = useParams()
  return <FacilitatedPuzzleSession key={sessionId} sessionId={sessionId ?? ''} />
}

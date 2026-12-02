import { useState } from 'react'
import { Link } from 'react-router'
import { domains } from '../data/domains'
import { AdaptationDetails } from '../modules/puzzle/AdaptationDetails'
import { loadProfiles } from '../services/profileStorage'
import { createResponseHistory } from '../services/responseHistory'

function loadHistory() {
  const profiles = loadProfiles()
  return createResponseHistory().listSessions().flatMap(session => {
    const decisions = session.adaptationDecisions
    if (!decisions?.length) return []
    const profile = profiles.learners.find(item => item.id === session.learnerId)
    return [{
      sessionId: session.sessionId,
      learner: profile?.displayName ?? (session.learnerId.startsWith('guest-') ? 'Guest session' : 'Learner profile unavailable'),
      demo: profile?.demonstration,
      domain: domains.find(item => item.style === session.domain)?.name ?? session.domain,
      startedAt: session.startedAt,
      decisions,
    }]
  })
}

export function AdaptationHistoryPage() {
  const [sessions] = useState(() => {
    try {
      return loadHistory()
    } catch {
      return null
    }
  })
  return (
    <section className="content-page">
      <Link className="library-back" to="/teacher">← Teacher dashboard</Link>
      <h1>Adaptation history</h1>
      <p className="intro">Review puzzle selections, support, and the recent responses behind each decision on this device.</p>
      {sessions === null && <p role="alert" className="form-error">Adaptation history could not be loaded.</p>}
      {sessions?.length === 0 && <p>No adaptation decisions have been recorded yet.</p>}
      <div className="puzzle-list">
        {sessions?.map(session => (
          <details className="puzzle-entry" key={session.sessionId}>
            <summary>
              <strong>{session.learner} · {session.domain}</strong>
              <span>{new Date(session.startedAt).toLocaleString()} · {session.decisions.length} selections
                {session.demo && ' · Demonstration data'}</span>
            </summary>
            <ol className="puzzle-preview decision-list">
              {session.decisions.map((decision, index) => (
                <li key={index}>
                  <h2>{decision.nextPuzzleId
                    ? `Puzzle ${index + 1} · ${decision.nextPuzzleId} · Level ${decision.selectedDifficulty}`
                    : decision.facilitatorChoice ? 'No engine suggestion at this level' : 'No further puzzle selected'}</h2>
                  <AdaptationDetails decision={decision} />
                </li>
              ))}
            </ol>
          </details>
        ))}
      </div>
    </section>
  )
}

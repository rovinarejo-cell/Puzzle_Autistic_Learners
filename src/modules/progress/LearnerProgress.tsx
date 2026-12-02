import { useState } from 'react'
import { domains } from '../../data/domains'
import { puzzleLibrary } from '../../data/puzzles'
import type { ResponseSession } from '../../types/responseHistory'
import { FacilitatorSessionReview } from './FacilitatorSessionReview'
import { ProgressChart } from './ProgressChart'
import { difficultyLevels, progressCharts, sessionActivity, type learnerProgress } from './progressMetrics'

const statusLabels = {
  completed: 'Completed', skipped: 'Skipped', unfinished: 'Unfinished', 'not-started': 'Not started',
}

export function LearnerProgress({ progress, facilitatorSessions }: { progress: ReturnType<typeof learnerProgress>; facilitatorSessions?: ResponseSession[] }) {
  const { totals, byDomain, activities } = progress
  const charts = progressCharts(progress, domains)
  const [domainFilter, setDomainFilter] = useState('')
  const historyRows = facilitatorSessions
    ? facilitatorSessions.map(sessionActivity).filter(activity => !domainFilter || activity.domain === domainFilter)
    : [...activities].reverse()
  const metrics = [
    ['Puzzles attempted', totals.attempted], ['Puzzles completed', totals.completed],
    ['Correct first attempts', totals.firstTry], ['Completed after hints or retries', totals.completedWithHintOrRetry],
    ['Hints used', totals.hints],
  ] as const
  return (
    <div className="progress-content">
      <dl className="progress-metrics">
        {metrics.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
      </dl>
      <p className="progress-note">A puzzle counts once per session. Responses include each checked answer and each checked rule step.</p>
      <section aria-labelledby="domain-progress-heading">
        <h2 id="domain-progress-heading">Reasoning areas</h2>
        <div className="progress-domain-grid">
          {domains.map(domain => {
            const counts = byDomain[domain.style]
            return (
              <section className="progress-domain" key={domain.style} aria-labelledby={`progress-${domain.style}`}>
                <span className={`domain-icon ${domain.style}`} aria-hidden="true">{domain.symbol}</span>
                <h3 id={`progress-${domain.style}`}>{domain.name}</h3>
                <dl className="progress-facts">
                  <div><dt>Attempted</dt><dd>{counts.attempted}</dd></div>
                  <div><dt>Completed</dt><dd>{counts.completed}</dd></div>
                  <div><dt>Correct first attempts</dt><dd>{counts.firstTry}</dd></div>
                  <div><dt>Hints used</dt><dd>{counts.hints}</dd></div>
                </dl>
                <p>Difficulty attempted: {difficultyLevels.filter(level => counts.levels[level] > 0).map(level => `Level ${level}`).join(', ') || 'None yet'}</p>
              </section>
            )
          })}
        </div>
      </section>
      <section aria-labelledby="charts-heading">
        <h2 id="charts-heading">Task activity charts</h2>
        <p className="progress-note">Session charts show up to the last eight sessions with recorded activity.</p>
        <div className="progress-domain-grid">
          <ProgressChart title="Correct and incorrect responses by domain" series={['Correct', 'Incorrect']} rows={charts.responses} />
          <ProgressChart title="Puzzles attempted by domain" series={['Attempted']} rows={charts.attempted} />
          <ProgressChart title="Difficulty levels attempted over sessions" series={['Level 1', 'Level 2', 'Level 3']} rows={charts.levels} />
          <ProgressChart title="Hint usage over time" series={['Hints']} rows={charts.hints} />
        </div>
      </section>
      <section aria-labelledby="activity-heading">
        <h2 id="activity-heading">Activity history</h2>
        {facilitatorSessions && <div className="profile-fields history-filter">
          <div className="profile-choice">
            <label htmlFor="history-domain">Filter activity by reasoning domain</label>
            <select id="history-domain" value={domainFilter} onChange={event => setDomainFilter(event.target.value)}>
              <option value="">All reasoning domains</option>
              {domains.map(domain => <option key={domain.style} value={domain.style}>{domain.name}</option>)}
            </select>
          </div>
        </div>}
        {historyRows.length === 0 && <p>No activity recorded yet.</p>}
        <div className="puzzle-list">
          {historyRows.map(activity => {
            const session = facilitatorSessions?.find(item => item.sessionId === activity.sessionId)
            return (
              <details className="puzzle-entry" key={activity.sessionId}>
                <summary>
                  <strong>{domains.find(domain => domain.style === activity.domain)?.name}</strong>
                  <span><time dateTime={activity.startedAt}>{new Date(activity.startedAt).toLocaleString()}</time> ·{' '}
                    {activity.counts.correctResponses + activity.counts.incorrectResponses} responses recorded · {activity.skipped} skipped</span>
                </summary>
                {activity.puzzles.length > 0 && <ul className="puzzle-preview activity-list" role="list">
                  {activity.puzzles.map(puzzle => (
                    <li key={puzzle.puzzleId}>
                      <strong>{puzzleLibrary.find(item => item.id === puzzle.puzzleId)?.title ?? puzzle.puzzleId}</strong>
                      <p>Level {puzzle.difficulty} · {statusLabels[puzzle.status]} · {puzzle.attemptCount} responses · {puzzle.hintCount} hints</p>
                    </li>
                  ))}
                </ul>}
                {session && <FacilitatorSessionReview session={session} />}
              </details>
            )
          })}
        </div>
      </section>
    </div>
  )
}

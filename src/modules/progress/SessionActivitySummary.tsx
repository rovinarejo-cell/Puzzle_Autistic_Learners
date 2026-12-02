import { Link } from 'react-router'
import { PrimaryButton } from '../../components/PrimaryButton'
import type { Domain } from '../../types/exploration'
import type { ResponseSession } from '../../types/responseHistory'
import { supportNames } from '../puzzle/instructionalSupport'
import { recordedSupports, sessionActivity } from './progressMetrics'

export function SessionActivitySummary({ session, domain, hasLearner, facilitated }: {
  session: ResponseSession
  domain: Domain
  hasLearner: boolean
  facilitated?: boolean
}) {
  const { counts, support, skipped } = sessionActivity(session)
  const used = recordedSupports.filter(type => support[type] > 0)
  return (
    <div className="session-activity">
      <dl className="progress-facts">
        <div><dt>Activities completed</dt><dd>{counts.completed}</dd></div>
        <div><dt>Domains explored</dt><dd>{domain.name}</dd></div>
        <div><dt>Responses recorded</dt><dd>{counts.correctResponses + counts.incorrectResponses}</dd></div>
        {skipped > 0 && <div><dt>Skipped puzzles</dt><dd>{skipped}</dd></div>}
      </dl>
      <h2>Support used</h2>
      {used.length ? <ul role="list">
        {used.map(type => <li key={type}>
          {type === 'repeat-instruction' ? 'Repeated instruction' : supportNames[type]} · {support[type]}
        </li>)}
      </ul> : <p>No support used in this session.</p>}
      <h2>Next suggested activity</h2>
      {facilitated ? <p>Choose the next activity with your facilitator.</p> :
        <PrimaryButton to={`/domains/${domain.style}/play`}>Continue exploring {domain.name}</PrimaryButton>}
      <div className="session-links">
        <Link to="/domains">Choose a reasoning area</Link>
        {hasLearner && <Link to="/learner/progress">View your progress</Link>}
      </div>
    </div>
  )
}

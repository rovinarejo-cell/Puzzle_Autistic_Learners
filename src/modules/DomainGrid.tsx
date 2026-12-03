import { Link } from 'react-router'
import { Card } from '../components/Card'
import { domains } from '../data/domains'

export function DomainGrid({ heading: Heading = 'h3', playable = false }: { heading?: 'h2' | 'h3'; playable?: boolean }) {
  return (
    <div className="domain-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {domains.map(domain => (
        <div className="domain-panel" data-puzzle-domain={domain.style} key={domain.style}>
          <Card>
            <span className={`domain-icon ${domain.style}`} aria-hidden="true">{domain.symbol}</span>
            <Heading className="domain-title">{domain.name}</Heading>
            <p>{domain.description}</p>
            {playable && <Link className="secondary-button domain-start" to={`/domains/${domain.style}/play`} aria-label={`Start ${domain.name}`}>Start puzzles <span aria-hidden="true">→</span></Link>}
          </Card>
        </div>
      ))}
    </div>
  )
}

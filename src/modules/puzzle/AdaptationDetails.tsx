import { normalizeSupport, supportNames } from './instructionalSupport'
import type { AdaptationRecord } from '../../types/adaptation'

const ruleNames: Record<AdaptationRecord['rule'], string> = {
  'consistent-success': 'Consistent success',
  'developing-performance': 'Developing performance',
  'additional-support': 'Additional support',
  'insufficient-data': 'Insufficient data',
  'facilitator-start': 'Facilitator opening selection',
}

export function AdaptationDetails({ decision }: { decision: AdaptationRecord }) {
  return (
    <div className="adaptation-details">
      <p>{decision.reason}</p>
      <p>Rule: {ruleNames[decision.rule]} · Support: {supportNames[normalizeSupport(decision.supportLevel)]}</p>
      {decision.facilitatorChoice && <p>{decision.facilitatorChoice.mode === 'accepted'
        ? 'Facilitator accepted the suggestion.'
        : `Facilitator chose ${decision.facilitatorChoice.puzzleId} (Level ${decision.facilitatorChoice.difficulty}) instead.`}</p>}
      {decision.evidence.length > 0 && (
        <ul>
          {decision.evidence.map(item => (
            <li key={`${item.sessionId}-${item.puzzleId}`}>
              {item.puzzleId} · Level {item.difficulty} · {item.correct ? 'Correct' : 'No correct final answer'} ·{' '}
              {item.firstAttemptCorrect ? 'Correct on first try' : 'Needed another try'} · {item.attemptCount} submissions,{' '}
              {item.incorrectAttemptCount} incorrect, {item.hintCount} hints
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

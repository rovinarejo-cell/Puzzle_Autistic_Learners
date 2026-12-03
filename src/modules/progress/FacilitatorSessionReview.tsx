import type { ResponseSession, SubmittedResponse } from '../../types/responseHistory'
import { puzzleLibrary } from '../../data/puzzles'
import { AdaptationDetails } from '../puzzle/AdaptationDetails'
import { supportNames } from '../puzzle/instructionalSupport'
import { recordedSupports, sessionActivity } from './progressMetrics'

function answerText(response: SubmittedResponse): string {
  switch (response.kind) {
    case 'choice': return response.option
    case 'group': return Object.entries(response.groups).map(([item, group]) => `${item} → ${group}`).join(', ')
    case 'order': return response.itemOrder.join(' → ')
    case 'sort': return `${response.step === 'first-sort' ? 'First rule' : 'New rule'}: cards ${response.cardIds.join(', ')}`
    case 'rule': return response.rule === 'next' ? 'Chose the new rule' : 'Chose the first rule'
  }
}

export function FacilitatorSessionReview({ session }: { session: ResponseSession }) {
  const { counts, support, skipped } = sessionActivity(session)
  const used = recordedSupports.filter(type => support[type] > 0)
  const status = session.status === 'finished' ? 'Finished' : session.status === 'ended-early' ? 'Ended early' : 'In progress'
  return (
    <div className="facilitator-review">
      <h3>Session summary</h3>
      <p>{status} · {counts.attempted} attempted · {counts.completed} completed · {skipped} skipped</p>
      <h3>Support used</h3>
      {used.length ? <ul role="list">{used.map(type => (
        <li key={type}>{type === 'repeat-instruction' ? 'Repeated instruction' : supportNames[type]} · {support[type]}</li>
      ))}</ul> : <p>No support used in this session.</p>}
      <h3>Responses recorded</h3>
      {session.attempts.length ? <ul role="list">
        {session.attempts.map(attempt => <li key={attempt.attemptId}>
          <strong>{puzzleLibrary.find(item => item.id === attempt.puzzleId)?.title ?? attempt.puzzleId}</strong>
          <p>Level {attempt.difficulty} · Attempt {attempt.attemptNumber} · {attempt.correct ? 'Correct response' : 'Incorrect response'}</p>
          <p>{answerText(attempt.response)}</p>
        </li>)}
      </ul> : <p>No responses recorded.</p>}
      <h3>Difficulty adaptation history</h3>
      {session.adaptationDecisions?.length ? (
        <ol className="decision-list" role="list">
          {session.adaptationDecisions.map((decision, index) => <li key={index}>
            <strong>{decision.nextPuzzleId ? `Suggested ${decision.nextPuzzleId} · Level ${decision.selectedDifficulty}` : 'No further suggestion at this level'}</strong>
            <AdaptationDetails decision={decision} />
          </li>)}
        </ol>
      ) : <p>No adaptation decisions recorded for this session.</p>}
    </div>
  )
}

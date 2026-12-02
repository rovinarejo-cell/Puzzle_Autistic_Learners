import type { LearnerProfile } from '../types/profiles'

export function LearnerDetails({ learner }: { learner: LearnerProfile }) {
  return (
    <dl className="profile-details">
      <div><dt>Learner ID</dt><dd>{learner.id}</dd></div>
      <div><dt>Age group</dt><dd>{learner.ageGroup}</dd></div>
      <div><dt>Visual theme</dt><dd>{learner.visualTheme}</dd></div>
      <div><dt>Instruction format</dt><dd>{learner.instructionFormat}</dd></div>
      <div><dt>Response method</dt><dd>{learner.responseMethod}</dd></div>
      <div><dt>Created</dt><dd><time dateTime={learner.createdAt}>{new Date(learner.createdAt).toLocaleDateString(undefined, { dateStyle: 'medium' })}</time></dd></div>
      {learner.interests && <div><dt>Interests</dt><dd>{learner.interests}</dd></div>}
    </dl>
  )
}

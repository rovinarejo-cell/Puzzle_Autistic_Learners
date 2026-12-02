import { useId, useState, type FormEvent } from 'react'
import {
  ageGroups, facilitatorRoles, instructionFormats, responseMethods, visualThemes,
  type FacilitatorDetails, type LearnerPreferences,
} from '../types/profiles'

function Choice<T extends string>({
  label, name, options, initial,
}: {
  label: string
  name: string
  options: readonly T[]
  initial?: T
}) {
  const id = useId()
  return (
    <div className="profile-choice">
      <label htmlFor={id}>{label}</label>
      <select id={id} name={name} defaultValue={initial ?? ''} required>
        <option value="" disabled>Choose an option</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
    </div>
  )
}

export function LearnerForm({
  initial, onSave, onCancel,
}: {
  initial?: LearnerPreferences
  onSave: (values: LearnerPreferences) => void
  onCancel: () => void
}) {
  const [error, setError] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const displayName = String(fields.get('displayName') ?? '').trim()
    if (!displayName) {
      setError(true)
      event.currentTarget.querySelector<HTMLInputElement>('[name="displayName"]')?.focus()
      return
    }
    const interests = String(fields.get('interests') ?? '').trim()
    onSave({
      displayName,
      ageGroup: fields.get('ageGroup') as LearnerPreferences['ageGroup'],
      visualTheme: fields.get('visualTheme') as LearnerPreferences['visualTheme'],
      instructionFormat: fields.get('instructionFormat') as LearnerPreferences['instructionFormat'],
      responseMethod: fields.get('responseMethod') as LearnerPreferences['responseMethod'],
      ...(interests ? { interests } : {}),
    })
  }

  return (
    <form className="profile-form" onSubmit={submit}>
      <p>Use a fictional name or pseudonym and keep interests general.</p>
      <div className="profile-fields">
        <label>Display name or pseudonym
          <input name="displayName" autoFocus required maxLength={60} defaultValue={initial?.displayName}
            aria-invalid={error || undefined} aria-describedby={error ? 'learner-name-error' : undefined}
            onChange={() => setError(false)} />
          {error && <span id="learner-name-error" className="form-error" role="alert">Enter a display name or pseudonym.</span>}
        </label>
        <Choice label="Age group" name="ageGroup" options={ageGroups} initial={initial?.ageGroup} />
        <Choice label="Preferred visual theme" name="visualTheme" options={visualThemes} initial={initial?.visualTheme} />
        <Choice label="Preferred instruction format" name="instructionFormat" options={instructionFormats} initial={initial?.instructionFormat} />
        <Choice label="Preferred response method" name="responseMethod" options={responseMethods} initial={initial?.responseMethod} />
        <label>Interests (optional)
          <input name="interests" maxLength={160} defaultValue={initial?.interests} />
        </label>
      </div>
      <div className="profile-actions">
        <button className="primary-button" type="submit">Save learner profile</button>
        <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

export function FacilitatorForm({
  initial, onSave, onCancel,
}: {
  initial?: FacilitatorDetails
  onSave: (values: FacilitatorDetails) => void
  onCancel: () => void
}) {
  const [error, setError] = useState(false)

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const fields = new FormData(event.currentTarget)
    const name = String(fields.get('name') ?? '').trim()
    if (!name) {
      setError(true)
      event.currentTarget.querySelector<HTMLInputElement>('[name="name"]')?.focus()
      return
    }
    onSave({ name, role: fields.get('role') as FacilitatorDetails['role'] })
  }

  return (
    <form className="profile-form" onSubmit={submit}>
      <div className="profile-fields">
        <label>Name
          <input name="name" autoFocus required maxLength={60} defaultValue={initial?.name}
            aria-invalid={error || undefined} aria-describedby={error ? 'facilitator-name-error' : undefined}
            onChange={() => setError(false)} />
          {error && <span id="facilitator-name-error" className="form-error" role="alert">Enter a name.</span>}
        </label>
        <Choice label="Role" name="role" options={facilitatorRoles} initial={initial?.role} />
      </div>
      <div className="profile-actions">
        <button className="primary-button" type="submit">Save facilitator profile</button>
        <button className="secondary-button" type="button" onClick={onCancel}>Cancel</button>
      </div>
    </form>
  )
}

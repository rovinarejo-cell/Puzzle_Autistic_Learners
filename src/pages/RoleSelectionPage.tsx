import { useNavigate } from 'react-router'
import { Card } from '../components/Card'
import { ProgressIndicator } from '../components/ProgressIndicator'
import { readRole, saveRole } from '../services/roleStorage'
import type { Role } from '../types/exploration'

const roles = [
  { role: 'learner', title: 'Learner', description: 'See the different ways you can explore reasoning puzzles.', symbol: '✿' },
  { role: 'teacher', title: 'Teacher or facilitator', description: 'Open the space for guiding and supporting learners.', symbol: '◇' },
] satisfies { role: Role; title: string; description: string; symbol: string }[]

export function RoleSelectionPage() {
  const navigate = useNavigate()
  const savedRole = readRole()

  function chooseRole(role: Role) {
    saveRole(role)
    navigate(`/${role}/sign-in`)
  }

  return (
    <section className="content-page">
      <ProgressIndicator step={1} />
      <h1>How will you explore?</h1>
      <p className="intro">Choose a role to open your dashboard.</p>
      {savedRole && <p className="saved-role">Last used on this device: {savedRole === 'learner' ? 'Learner' : 'Teacher or facilitator'}</p>}
      <div className="grid gap-4 sm:grid-cols-2">
        {roles.map(({ role, title, description, symbol }) => (
          <Card key={role}>
            <span className={`domain-icon ${role === 'learner' ? 'pattern' : 'sequence'}`} aria-hidden="true">{symbol}</span>
            <h2>{title}</h2>
            <p>{description}</p>
            <button className="primary-button" onClick={() => chooseRole(role)}>Continue as {role}<span aria-hidden="true">→</span></button>
          </Card>
        ))}
      </div>
    </section>
  )
}

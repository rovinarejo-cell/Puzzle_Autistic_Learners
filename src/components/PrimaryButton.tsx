import type { ReactNode } from 'react'
import { Link } from 'react-router'

export function PrimaryButton({ to, children }: { to: string; children: ReactNode }) {
  return <Link className="primary-button" to={to}>{children}<span aria-hidden="true">→</span></Link>
}

import { Link, NavLink } from 'react-router'

export function Header() {
  return (
    <header className="site-header">
      <div className="site-width header-inner">
        <Link className="brand" to="/"><span className="brand-mark" aria-hidden="true">✿</span>Puzzle Grove</Link>
        <nav aria-label="Main navigation" className="top-nav">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/domains">Reasoning areas</NavLink>
        </nav>
        <Link className="role-link" to="/roles">Choose a role <span aria-hidden="true">↗</span></Link>
      </div>
    </header>
  )
}

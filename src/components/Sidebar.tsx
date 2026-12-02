import { NavLink } from 'react-router'

export function Sidebar({ showLibrary }: { showLibrary: boolean }) {
  return (
    <nav className="sidebar" aria-label="Exploration navigation">
      <NavLink to="/roles">Choose a role</NavLink>
      <NavLink to="/learner">Learner dashboard</NavLink>
      <NavLink to="/teacher" end>Teacher dashboard</NavLink>
      {showLibrary && <NavLink to="/teacher/puzzles">Puzzle library</NavLink>}
      <NavLink to="/domains">Reasoning areas</NavLink>
    </nav>
  )
}

import { Outlet, useLocation } from 'react-router'
import { Header } from '../components/Header'
import { Sidebar } from '../components/Sidebar'
import { useRouteFocus } from '../hooks/useRouteFocus'

export function PageLayout() {
  const { pathname } = useLocation()
  const main = useRouteFocus()
  const showSidebar = ['/learner', '/teacher', '/teacher/puzzles', '/teacher/adaptation'].includes(pathname)

  return (
    <>
      <a className="skip-link" href="#main-content">Skip to content</a>
      <Header />
      <div className={showSidebar ? 'site-width shell' : 'site-width'}>
        {showSidebar && <Sidebar showLibrary={pathname !== "/learner"} />}
        <main id="main-content" ref={main} tabIndex={-1}><Outlet /></main>
      </div>
      <footer className="site-width footer"><strong>Puzzle Grove</strong><span>Task-specific reasoning exploration · Research prototype</span></footer>
    </>
  )
}

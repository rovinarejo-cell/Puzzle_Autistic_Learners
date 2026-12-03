import { createBrowserRouter } from 'react-router'
import { PrimaryButton } from '../components/PrimaryButton'
import { PageLayout } from '../layouts/PageLayout'
import { AdaptationHistoryPage } from '../pages/AdaptationHistoryPage'
import { DashboardPage } from '../pages/DashboardPage'
import { FacilitatorActivityPage } from '../pages/FacilitatorActivityPage'
import { DomainsPage } from '../pages/DomainsPage'
import { LearnerProgressPage } from '../pages/LearnerProgressPage'
import { LocalSignInPage } from '../pages/LocalSignInPage'
import { PuzzleLibraryPage } from '../pages/PuzzleLibraryPage'
import { FacilitatedPuzzlePage, PuzzleSessionPage } from '../pages/PuzzleSessionPage'
import { RoleSelectionPage } from '../pages/RoleSelectionPage'
import { WelcomePage } from '../pages/WelcomePage'

export const router = createBrowserRouter([
  {
    element: <PageLayout />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: 'roles', element: <RoleSelectionPage /> },
      { path: 'learner', element: <DashboardPage key="learner" role="learner" /> },
      { path: 'learner/sign-in', element: <LocalSignInPage key="learner" role="learner" /> },
      { path: 'teacher/sign-in', element: <LocalSignInPage key="teacher" role="teacher" /> },
      { path: 'learner/progress', element: <LearnerProgressPage /> },
      { path: 'teacher/learners/:learnerId/activity', element: <LearnerProgressPage /> },
      { path: 'teacher', element: <DashboardPage key="teacher" role="teacher" /> },
      { path: 'teacher/learners/:learnerId/setup', element: <FacilitatorActivityPage /> },
      { path: 'teacher/sessions/:sessionId', element: <FacilitatorActivityPage /> },
      { path: 'learner/facilitated/:sessionId', element: <FacilitatedPuzzlePage /> },
      { path: 'teacher/puzzles', element: <PuzzleLibraryPage /> },
      { path: 'teacher/adaptation', element: <AdaptationHistoryPage /> },
      { path: 'domains', element: <DomainsPage /> },
      { path: 'domains/:domain/play', element: <PuzzleSessionPage /> },
      {
        path: '*',
        element: <section className="content-page"><h1>Page not found</h1><PrimaryButton to="/">Back to home</PrimaryButton></section>,
      },
    ],
  },
])

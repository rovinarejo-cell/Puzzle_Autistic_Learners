import { createBrowserRouter, redirect, type LoaderFunctionArgs } from 'react-router'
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

import { refreshWorkspace, RequestError } from '../services/workspace'
import type { Role } from '../types/exploration'

function requireRole(role: Role) {
  return async ({ request }: LoaderFunctionArgs) => {
    const signInPath = `/${role}/sign-in?next=${encodeURIComponent(new URL(request.url).pathname)}`
    try {
      const { account } = await refreshWorkspace()
      if (account.role !== role) return redirect(signInPath)
      return null
    } catch (error) {
      if (error instanceof RequestError && error.status === 401) return redirect(signInPath)
      throw error
    }
  }
}

export const router = createBrowserRouter([
  {
    element: <PageLayout />,
    children: [
      { index: true, element: <WelcomePage /> },
      { path: 'roles', element: <RoleSelectionPage /> },
      { path: 'learner', loader: requireRole('learner'), element: <DashboardPage key="learner" role="learner" /> },
      { path: 'learner/sign-in', element: <LocalSignInPage key="learner" role="learner" /> },
      { path: 'teacher/sign-in', element: <LocalSignInPage key="teacher" role="teacher" /> },
      { path: 'learner/progress', loader: requireRole('learner'), element: <LearnerProgressPage /> },
      { path: 'teacher/learners/:learnerId/activity', loader: requireRole('teacher'), element: <LearnerProgressPage /> },
      { path: 'teacher', loader: requireRole('teacher'), element: <DashboardPage key="teacher" role="teacher" /> },
      { path: 'teacher/learners/:learnerId/setup', loader: requireRole('teacher'), element: <FacilitatorActivityPage /> },
      { path: 'teacher/sessions/:sessionId', loader: requireRole('teacher'), element: <FacilitatorActivityPage /> },
      { path: 'learner/facilitated/:sessionId', loader: requireRole('learner'), element: <FacilitatedPuzzlePage /> },
      { path: 'teacher/puzzles', loader: requireRole('teacher'), element: <PuzzleLibraryPage /> },
      { path: 'teacher/adaptation', loader: requireRole('teacher'), element: <AdaptationHistoryPage /> },
      { path: 'domains', element: <DomainsPage /> },
      { path: 'domains/:domain/play', loader: requireRole('learner'), element: <PuzzleSessionPage /> },
      {
        path: '*',
        element: <section className="content-page"><h1>Page not found</h1><PrimaryButton to="/">Back to home</PrimaryButton></section>,
      },
    ],
  },
])

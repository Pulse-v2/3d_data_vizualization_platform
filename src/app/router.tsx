import { createBrowserRouter } from 'react-router'
import { RouteLoading } from '@/components/layout/RouteLoading'
import LandingPage from '@/pages/LandingPage'
import NotFoundPage from '@/pages/NotFoundPage'

export const router = createBrowserRouter([
  { path: '/', element: <LandingPage /> },
  {
    path: '/dashboard',
    // The dashboard pulls in the data layer and (lazily) three.js; keep it off the landing bundle.
    HydrateFallback: RouteLoading,
    lazy: async () => ({ Component: (await import('@/pages/DashboardPage')).default }),
  },
  { path: '*', element: <NotFoundPage /> },
])

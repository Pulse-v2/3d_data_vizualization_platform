import { createBrowserRouter, type RouteObject } from 'react-router'
import { RouteLoading } from '@/components/layout/RouteLoading'
import LandingPage from '@/pages/LandingPage'
import NotFoundPage from '@/pages/NotFoundPage'
// Bundled eagerly: it must render even when a page chunk fails to download.
import RouteErrorPage from '@/pages/RouteErrorPage'

/** Exported separately so tests can mount them in a memory router. */
export const routes: RouteObject[] = [
  {
    errorElement: <RouteErrorPage />,
    children: [
      { path: '/', element: <LandingPage /> },
      {
        path: '/dashboard',
        // The dashboard pulls in the data layer and (lazily) three.js; keep it off the landing bundle.
        HydrateFallback: RouteLoading,
        lazy: async () => ({ Component: (await import('@/pages/DashboardPage')).default }),
      },
      {
        path: '/benchmark',
        HydrateFallback: RouteLoading,
        lazy: async () => ({ Component: (await import('@/pages/BenchmarkPage')).default }),
      },
      { path: '*', element: <NotFoundPage /> },
    ],
  },
]

export const router = createBrowserRouter(routes)

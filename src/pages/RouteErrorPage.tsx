import { isRouteErrorResponse, Link, useRouteError } from 'react-router'
import { Button } from '@/components/ui/button'
import { isChunkLoadError } from '@/utils/errors'

/** Shown by the router when a page fails to load or throws while rendering. */
export default function RouteErrorPage() {
  const error = useRouteError()
  const chunk = isChunkLoadError(error)
  const detail = isRouteErrorResponse(error)
    ? `${error.status} ${error.statusText}`
    : error instanceof Error
      ? error.message
      : null

  return (
    <main
      id="main"
      className="flex min-h-full flex-col items-center justify-center gap-4 p-6 text-center"
    >
      <title>Something went wrong · VizSpace</title>
      <h1 className="text-2xl font-semibold">
        {chunk ? 'This page could not be loaded.' : 'Something went wrong.'}
      </h1>
      <p className="max-w-md text-pretty text-muted-foreground">
        {chunk
          ? 'Check your connection, or reload — a newer version of VizSpace may have been deployed.'
          : 'An unexpected error stopped this page. Reloading usually helps.'}
      </p>
      {detail && !chunk && (
        <pre className="max-w-full overflow-x-auto rounded-md bg-muted px-3 py-2 text-left font-mono text-xs text-muted-foreground">
          {detail}
        </pre>
      )}
      <div className="flex flex-wrap justify-center gap-3">
        <Button onClick={() => window.location.reload()}>Reload</Button>
        <Button asChild variant="outline">
          <Link to="/" reloadDocument>
            Back to home
          </Link>
        </Button>
      </div>
    </main>
  )
}

export function RouteLoading() {
  return (
    <div className="flex h-full items-center justify-center" role="status">
      <span className="sr-only">Loading…</span>
      <span className="size-5 animate-spin rounded-full border-2 border-muted border-t-primary" />
    </div>
  )
}

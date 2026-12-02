import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import { formatDuration, formatEuro, formatInteger, formatKm, formatPercent } from '@/utils/format'
import { useAnalytics } from '../hooks/useAnalytics'

type MetricCardProps = {
  label: string
  /** `null` renders an em dash (no data). */
  value: string | null
  hint?: ReactNode
}

/** Reusable stat tile: label, value, optional hint line. */
export function MetricCard({ label, value, hint }: MetricCardProps) {
  return (
    <div className="flex min-w-0 flex-col gap-1 rounded-xl border bg-card px-4 py-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="text-2xl font-semibold tracking-tight">{value ?? '—'}</dd>
      {hint && <dd className="text-xs text-muted-foreground">{hint}</dd>}
    </div>
  )
}

const orDash = <T,>(value: T | null, format: (v: T) => string) =>
  value === null ? null : format(value)

export function MetricCards() {
  const { analytics, total, stale } = useAnalytics()
  const s = analytics.statistics
  const filtered = s.count !== total

  return (
    <dl
      aria-label="Statistics for the filtered deliveries"
      data-testid="metric-cards"
      className={cn(
        'grid grid-cols-2 gap-3 transition-opacity sm:grid-cols-3 lg:grid-cols-5',
        stale && 'opacity-70',
      )}
    >
      <MetricCard
        label="Deliveries"
        value={formatInteger(s.count)}
        hint={filtered ? `of ${formatInteger(total)}` : 'all records'}
      />
      <MetricCard label="Avg distance" value={orDash(s.avgDistance, formatKm)} />
      <MetricCard label="Avg delivery time" value={orDash(s.avgDeliveryTime, formatDuration)} />
      <MetricCard label="Avg price" value={orDash(s.avgPrice, formatEuro)} />
      <MetricCard
        label="Completion rate"
        value={orDash(s.completionRate, formatPercent)}
        hint="share with status completed"
      />
    </dl>
  )
}

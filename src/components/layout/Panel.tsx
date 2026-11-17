import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

type PanelProps = {
  title?: string
  /** Grid area name from `.dashboard-grid`. */
  area: 'filters' | 'viz' | 'details' | 'stats'
  className?: string
  children: ReactNode
}

export function Panel({ title, area, className, children }: PanelProps) {
  const headingId = title ? `panel-${area}-title` : undefined
  return (
    <section
      aria-labelledby={headingId}
      style={{ gridArea: area }}
      className={cn('flex min-h-0 flex-col overflow-hidden rounded-xl border bg-card', className)}
    >
      {title && (
        <h2
          id={headingId}
          className="border-b px-4 py-2.5 text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          {title}
        </h2>
      )}
      <div className="min-h-0 flex-1">{children}</div>
    </section>
  )
}

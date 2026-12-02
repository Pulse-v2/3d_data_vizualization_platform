import { BarChart3Icon, TableIcon } from 'lucide-react'
import { useId, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type ChartCardProps = {
  title: string
  /** One line under the title: what is plotted and how. Also the chart's accessible name. */
  description: string
  /** Same data as a table — the accessible, colour-free equivalent of the chart. */
  table: ReactNode
  /** Plot height in px, including the axis bands. */
  height: number
  /** Rendered instead of the chart and table when there is nothing to plot. */
  empty?: boolean
  children: ReactNode
}

export function ChartCard({ title, description, table, height, empty, children }: ChartCardProps) {
  const [showTable, setShowTable] = useState(false)
  const titleId = useId()
  const descriptionId = useId()

  return (
    <section
      aria-labelledby={titleId}
      className="flex min-w-0 flex-col rounded-xl border bg-card"
      data-testid="chart-card"
    >
      <header className="flex items-start justify-between gap-3 px-4 pt-3">
        <div className="min-w-0">
          <h3 id={titleId} className="text-sm font-medium">
            {title}
          </h3>
          <p id={descriptionId} className="text-xs text-muted-foreground">
            {description}
          </p>
        </div>
        <Button
          variant="ghost"
          size="xs"
          aria-pressed={showTable}
          onClick={() => setShowTable((v) => !v)}
          disabled={empty}
          className="shrink-0 text-muted-foreground"
        >
          {showTable ? <BarChart3Icon /> : <TableIcon />}
          {showTable ? 'Chart' : 'Table'}
        </Button>
      </header>

      {/* Faded while a parent marked `group` has `data-stale="true"` (new data on its way). */}
      <div className="px-2 pt-2 pb-3 transition-opacity group-data-[stale=true]:opacity-60">
        {empty ? (
          <p
            className="flex items-center justify-center text-sm text-muted-foreground"
            style={{ height }}
          >
            No data for the current filters.
          </p>
        ) : showTable ? (
          <div className="overflow-y-auto px-2" style={{ maxHeight: height }}>
            {table}
          </div>
        ) : (
          <div role="img" aria-labelledby={`${titleId} ${descriptionId}`} style={{ height }}>
            {children}
          </div>
        )}
      </div>
    </section>
  )
}

/** Plain two-or-more-column table used by every chart's table view. */
export function DataTable({
  columns,
  rows,
}: {
  columns: readonly string[]
  rows: readonly (readonly ReactNode[])[]
}) {
  return (
    <table className="w-full text-xs">
      <thead className="sticky top-0 bg-card text-muted-foreground">
        <tr>
          {columns.map((c, i) => (
            <th
              key={c}
              scope="col"
              className={cn('py-1.5 font-medium', i ? 'text-right' : 'text-left')}
            >
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, r) => (
          <tr key={r} className="border-t border-border/60">
            {row.map((cell, i) =>
              i === 0 ? (
                <th key={i} scope="row" className="py-1.5 text-left font-normal">
                  {cell}
                </th>
              ) : (
                <td key={i} className="py-1.5 text-right tabular-nums">
                  {cell}
                </td>
              ),
            )}
          </tr>
        ))}
      </tbody>
    </table>
  )
}

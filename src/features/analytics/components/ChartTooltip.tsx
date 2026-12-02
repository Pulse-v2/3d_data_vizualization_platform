type TooltipRow = { key: string; value: string; color: string; name?: string }

/**
 * Tooltip body shared by every chart: the value leads (strong), the label follows
 * (secondary); each row is keyed by a short stroke of the series colour.
 */
export function ChartTooltip({ title, rows }: { title: string; rows: readonly TooltipRow[] }) {
  return (
    <div className="min-w-32 rounded-lg bg-popover/95 px-3 py-2 text-xs text-popover-foreground shadow-lg ring-1 ring-border backdrop-blur-sm">
      <p className="mb-1 text-muted-foreground">{title}</p>
      <ul className="flex flex-col gap-0.5">
        {rows.map((row) => (
          <li key={row.key} className="flex items-center gap-2">
            <span
              aria-hidden="true"
              className="h-0.5 w-3 rounded-full"
              style={{ background: row.color }}
            />
            <span className="font-semibold tabular-nums">{row.value}</span>
            {row.name && <span className="text-muted-foreground">{row.name}</span>}
          </li>
        ))}
      </ul>
    </div>
  )
}

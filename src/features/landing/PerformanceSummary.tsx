import { FIXES, FRAMES, MEASURED_ON, PIPELINE, SIZES, type MeasuredRow } from './measurements'

function Rows({ heading, rows }: { heading: string; rows: readonly MeasuredRow[] }) {
  return (
    <tbody>
      <tr>
        <th
          scope="colgroup"
          colSpan={4}
          className="pt-4 pb-1 text-left text-xs font-medium tracking-wide text-muted-foreground uppercase"
        >
          {heading}
        </th>
      </tr>
      {rows.map((row) => (
        <tr key={row.label + row.detail} className="border-b border-border/60 last:border-0">
          <th scope="row" className="py-2 pr-2 text-left font-normal sm:pr-4">
            {row.label}
            <span className="block text-xs text-muted-foreground">{row.detail}</span>
          </th>
          {row.values.map((v, i) => (
            <td
              key={SIZES[i]}
              className="py-2 pl-2 text-right font-medium whitespace-nowrap tabular-nums sm:pl-3"
            >
              {v}
            </td>
          ))}
        </tr>
      ))}
    </tbody>
  )
}

/** Benchmark results measured on the production build (see `measurements.ts`). */
export function PerformanceSummary() {
  return (
    <div className="flex flex-col gap-6">
      <ul aria-label="Fixes found by profiling" className="grid gap-3 sm:grid-cols-3">
        {FIXES.map((fix) => (
          <li key={fix.label} className="flex flex-col gap-1 rounded-lg border bg-card p-4">
            <p className="text-2xl font-semibold tabular-nums">{fix.value}</p>
            <p className="text-sm">
              {fix.label} <span className="text-muted-foreground">(was {fix.before})</span>
            </p>
            <p className="text-xs text-muted-foreground">{fix.detail}</p>
          </li>
        ))}
      </ul>
      <div className="overflow-x-auto rounded-lg border bg-card px-4 pb-2">
        <table className="w-full text-sm">
          <caption className="pt-3 text-left text-sm text-muted-foreground">
            Median of the benchmark runs, by number of records. {MEASURED_ON.machine};{' '}
            {MEASURED_ON.gpu}; {MEASURED_ON.date}.
          </caption>
          <thead>
            <tr className="border-b">
              <th scope="col" className="py-2 text-left font-medium">
                Step
              </th>
              {SIZES.map((size) => (
                <th key={size} scope="col" className="py-2 pl-2 text-right font-medium sm:pl-3">
                  {size}
                </th>
              ))}
            </tr>
          </thead>
          <Rows heading="Data pipeline" rows={PIPELINE} />
          <Rows heading="Rendering" rows={FRAMES} />
        </table>
      </div>
    </div>
  )
}

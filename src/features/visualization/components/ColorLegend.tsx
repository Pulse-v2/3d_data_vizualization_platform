import { useDatasetStore } from '@/store/datasetStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { getColorScheme } from '../lib/colorModes'
import { COLOR_MODE_LABELS } from '../lib/viewOptions'

/** Legend for the current colour mode. Categories and bins come from the whole dataset. */
export function ColorLegend() {
  const records = useDatasetStore((s) => s.dataset?.records)
  const colorMode = useVisualizationStore((s) => s.colorMode)
  if (!records) return null
  const scheme = getColorScheme(records, colorMode)

  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span className="text-muted-foreground">{COLOR_MODE_LABELS[colorMode]}</span>
      <ul className="flex flex-wrap items-center gap-x-3 gap-y-1" aria-label="Point colour legend">
        {scheme.legend.map((entry) => (
          <li key={entry.label} className="flex items-center gap-1.5 text-muted-foreground">
            <span
              aria-hidden="true"
              className={
                scheme.kind === 'sequential' ? 'h-2 w-3 rounded-sm' : 'size-2 rounded-full'
              }
              style={{ background: entry.color }}
            />
            {entry.label}
          </li>
        ))}
      </ul>
    </div>
  )
}

import { useId } from 'react'
import { SegmentedControl } from '@/components/SegmentedControl'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { useVisualizationStore } from '@/store/visualizationStore'
import {
  CLUSTERING_MODE_LABELS,
  CLUSTERING_MODES,
  COLOR_MODE_LABELS,
  COLOR_MODES,
  isOneOf,
  VISUALIZATION_MODE_LABELS,
  VISUALIZATION_MODES,
} from '../lib/viewOptions'

/** Toolbar above the 3D view: layout mode, colour mapping and clustering. */
export function ViewControls() {
  const mode = useVisualizationStore((s) => s.mode)
  const colorMode = useVisualizationStore((s) => s.colorMode)
  const clustering = useVisualizationStore((s) => s.clustering)
  const setMode = useVisualizationStore((s) => s.setMode)
  const setColorMode = useVisualizationStore((s) => s.setColorMode)
  const setClustering = useVisualizationStore((s) => s.setClustering)
  const colorLabelId = useId()

  return (
    <div
      role="toolbar"
      aria-label="View options"
      className="flex flex-wrap items-center gap-x-5 gap-y-2 border-b px-3 py-2"
    >
      <SegmentedControl
        label="View"
        options={VISUALIZATION_MODES}
        labels={VISUALIZATION_MODE_LABELS}
        value={mode}
        onChange={setMode}
      />
      <div className="flex items-center gap-2">
        <span id={colorLabelId} className="text-xs text-muted-foreground">
          Colour by
        </span>
        <Select value={colorMode} onValueChange={(v) => isOneOf(COLOR_MODES, v) && setColorMode(v)}>
          <SelectTrigger size="sm" aria-labelledby={colorLabelId} className="min-w-32">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {COLOR_MODES.map((m) => (
              <SelectItem key={m} value={m}>
                {COLOR_MODE_LABELS[m]}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>
      <SegmentedControl
        label="Clusters"
        options={CLUSTERING_MODES}
        labels={CLUSTERING_MODE_LABELS}
        value={clustering}
        onChange={setClustering}
      />
    </div>
  )
}

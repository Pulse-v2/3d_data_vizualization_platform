import { ChevronDownIcon, SlidersHorizontalIcon } from 'lucide-react'
import { useId, useState } from 'react'
import { Slider } from '@/components/ui/slider'
import { cn } from '@/lib/utils'
import { OPACITY_RANGE, POINT_SIZE_RANGE, useVisualizationStore } from '@/store/visualizationStore'

/** Matches Tailwind's `sm` breakpoint: below it the panel would cover most of the scene. */
const WIDE_QUERY = '(min-width: 40rem)'

const startsOpen = () =>
  typeof window.matchMedia !== 'function' || window.matchMedia(WIDE_QUERY).matches

/** Point size and opacity, over the 3D view. Collapsed by default on small screens. */
export function PointAppearanceControls() {
  const pointSize = useVisualizationStore((s) => s.pointSize)
  const opacity = useVisualizationStore((s) => s.opacity)
  const setPointSize = useVisualizationStore((s) => s.setPointSize)
  const setOpacity = useVisualizationStore((s) => s.setOpacity)
  const [open, setOpen] = useState(startsOpen)
  const panelId = useId()

  return (
    <div className="flex w-40 flex-col rounded-md bg-background/70 text-xs ring-1 ring-border backdrop-blur-sm">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-muted-foreground hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-none"
      >
        <SlidersHorizontalIcon aria-hidden="true" className="size-3.5" />
        Appearance
        <ChevronDownIcon
          aria-hidden="true"
          className={cn('ml-auto size-3.5 transition-transform', open && 'rotate-180')}
        />
      </button>
      <div id={panelId} hidden={!open} className="flex flex-col gap-2.5 px-2.5 pt-0.5 pb-2">
        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">Point size</span>
          <Slider
            aria-label="Point size"
            min={POINT_SIZE_RANGE[0]}
            max={POINT_SIZE_RANGE[1]}
            step={0.01}
            value={[pointSize]}
            onValueChange={([v]) => v !== undefined && setPointSize(v)}
          />
        </div>
        <div className="flex flex-col gap-1.5">
          <span className="text-muted-foreground">Opacity</span>
          <Slider
            aria-label="Opacity"
            min={OPACITY_RANGE[0]}
            max={OPACITY_RANGE[1]}
            step={0.05}
            value={[opacity]}
            onValueChange={([v]) => v !== undefined && setOpacity(v)}
          />
        </div>
      </div>
    </div>
  )
}

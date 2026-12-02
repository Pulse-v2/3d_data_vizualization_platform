import { CrosshairIcon, RotateCcwIcon } from 'lucide-react'
import type { ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip'
import { useCameraStore } from '@/store/cameraStore'
import { useIsFilteredOut } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'

function ToolButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled?: boolean
  children: ReactNode
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          variant="ghost"
          size="icon-sm"
          aria-label={label}
          onClick={onClick}
          disabled={disabled}
        >
          {children}
        </Button>
      </TooltipTrigger>
      <TooltipContent side="bottom">{label}</TooltipContent>
    </Tooltip>
  )
}

export function CameraToolbar() {
  const selectedId = useSelectionStore((s) => s.selectedId)
  const resetView = useCameraStore((s) => s.resetView)
  const focusOn = useCameraStore((s) => s.focusOn)
  const selectedHidden = useIsFilteredOut(selectedId)

  return (
    <div
      role="toolbar"
      aria-label="Camera"
      className="flex gap-0.5 rounded-md bg-background/70 p-0.5 ring-1 ring-border backdrop-blur-sm"
    >
      <ToolButton label="Reset view" onClick={resetView}>
        <RotateCcwIcon />
      </ToolButton>
      <ToolButton
        label="Focus selected"
        onClick={() => selectedId && focusOn(selectedId)}
        disabled={!selectedId || selectedHidden}
      >
        <CrosshairIcon />
      </ToolButton>
    </div>
  )
}

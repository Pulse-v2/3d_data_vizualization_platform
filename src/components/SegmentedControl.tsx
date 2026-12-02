import { useId } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { cn } from '@/lib/utils'

// The default "on" state (bg-muted) is too close to hover on the dark theme.
export const SEGMENT_ITEM_CLASS =
  'px-2.5 text-muted-foreground data-[state=on]:border-primary/60 data-[state=on]:bg-primary/15 data-[state=on]:text-foreground'

type SegmentedControlProps<T extends string> = {
  label: string
  options: readonly T[]
  labels: Record<T, string>
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Single-choice segmented control with a visible label (a radio group for assistive tech). */
export function SegmentedControl<T extends string>({
  label,
  options,
  labels,
  value,
  onChange,
  className,
}: SegmentedControlProps<T>) {
  const labelId = useId()
  return (
    <div className={cn('flex items-center gap-2', className)}>
      <span id={labelId} className="text-xs text-muted-foreground">
        {label}
      </span>
      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        aria-labelledby={labelId}
        value={value}
        onValueChange={(next) => {
          // Radix reports '' when the active item is clicked again; keep the current choice.
          if (next) onChange(next as T)
        }}
      >
        {options.map((option) => (
          <ToggleGroupItem key={option} value={option} className={SEGMENT_ITEM_CLASS}>
            {labels[option]}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

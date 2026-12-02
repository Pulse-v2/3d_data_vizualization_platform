import { useId } from 'react'
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group'
import { SEGMENT_ITEM_CLASS as ITEM_CLASS } from '@/components/SegmentedControl'
import { cn } from '@/lib/utils'

const ALL = '__all__'

type OptionFilterProps<T extends string> = {
  label: string
  options: readonly T[]
  /** `null` = all options. */
  value: T | null
  onChange: (value: T | null) => void
  /** Optional colour swatch per option (e.g. status colours from the 3D legend). */
  swatches?: Partial<Record<T, string>>
}

/** Single-choice segmented filter with an "All" option. */
export function OptionFilter<T extends string>({
  label,
  options,
  value,
  onChange,
  swatches,
}: OptionFilterProps<T>) {
  const labelId = useId()
  return (
    <div className="flex flex-col gap-2">
      <span id={labelId} className="text-xs font-medium">
        {label}
      </span>
      <ToggleGroup
        type="single"
        size="sm"
        variant="outline"
        spacing={1}
        aria-labelledby={labelId}
        className="flex-wrap"
        value={value ?? ALL}
        onValueChange={(next) => {
          // Radix reports '' when the active item is clicked again; keep the current choice.
          if (!next) return
          onChange(next === ALL ? null : (next as T))
        }}
      >
        <ToggleGroupItem value={ALL} className={ITEM_CLASS}>
          All
        </ToggleGroupItem>
        {options.map((option) => (
          <ToggleGroupItem
            key={option}
            value={option}
            className={cn(ITEM_CLASS, 'gap-1.5 capitalize')}
          >
            {swatches?.[option] && (
              <span
                aria-hidden="true"
                className="size-2 rounded-full"
                style={{ background: swatches[option] }}
              />
            )}
            {option}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </div>
  )
}

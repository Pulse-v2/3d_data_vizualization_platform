import { SearchIcon } from 'lucide-react'
import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { Input } from '@/components/ui/input'
import { useDebouncedValue } from '@/hooks/useDebouncedValue'
import { cn } from '@/lib/utils'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterResult } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { formatInteger } from '@/utils/format'
import { MIN_QUERY_LENGTH, searchDeliveries, type SearchField } from '../lib/searchDeliveries'

/** Keystrokes within this window are batched into one search. */
export const SEARCH_DEBOUNCE_MS = 200

const FIELD_LABELS: Record<SearchField, string> = {
  id: 'ID',
  customer: 'Customer',
  city: 'City',
  country: 'Country',
}

const isTyping = (target: EventTarget | null) =>
  target instanceof HTMLElement &&
  (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName))

/**
 * Global search over the loaded dataset (ARIA combobox). Picking a result selects the
 * delivery, flies the camera to it and opens the details panel. Press `/` to focus.
 */
export function DeliverySearch() {
  const records = useDatasetStore((s) => s.dataset?.records)
  const { mask } = useFilterResult()
  const select = useSelectionStore((s) => s.select)
  const focusOn = useCameraStore((s) => s.focusOn)

  const [query, setQuery] = useState('')
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS)
  const input = useRef<HTMLInputElement>(null)
  const listId = useId()
  const optionId = (i: number) => `${listId}-option-${i}`

  const result = useMemo(
    () => (records ? searchDeliveries(records, debounced) : { matches: [], total: 0 }),
    [records, debounced],
  )
  const searching = query.trim().length >= MIN_QUERY_LENGTH
  const pending = searching && query !== debounced
  const showList = open && searching
  const activeIndex = Math.min(active, Math.max(0, result.matches.length - 1))

  // "/" focuses the search from anywhere that is not a text field.
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key !== '/' || e.ctrlKey || e.metaKey || e.altKey || isTyping(e.target)) return
      e.preventDefault()
      input.current?.focus()
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  function choose(i: number) {
    const match = result.matches[i]
    if (!match) return
    select(match.record.id)
    focusOn(match.record.id)
    setQuery('')
    setOpen(false)
    input.current?.blur()
  }

  return (
    <div className="relative w-full max-w-xs">
      <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input
        ref={input}
        type="search"
        role="combobox"
        aria-label="Search deliveries"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={
          showList && result.matches.length > 0 ? optionId(activeIndex) : undefined
        }
        placeholder="Search id, customer, city…"
        className="h-8 pr-8 pl-8"
        disabled={!records}
        value={query}
        onChange={(e) => {
          setQuery(e.target.value)
          setActive(0)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault()
            setOpen(true)
            const n = result.matches.length
            if (n > 0) setActive((activeIndex + (e.key === 'ArrowDown' ? 1 : n - 1)) % n)
          } else if (e.key === 'Enter') {
            if (showList && !pending) {
              e.preventDefault()
              choose(activeIndex)
            }
          } else if (e.key === 'Escape') {
            // Handled here: the global Escape (clear selection) must not fire as well.
            e.preventDefault()
            if (showList) setOpen(false)
            else setQuery('')
          }
        }}
      />
      {!records ? null : (
        <kbd className="pointer-events-none absolute top-1/2 right-2 hidden -translate-y-1/2 rounded border px-1 font-mono text-[10px] text-muted-foreground sm:block">
          /
        </kbd>
      )}

      <div
        className={cn(
          'absolute top-full right-0 z-50 mt-1 w-[max(100%,min(20rem,calc(100vw-1.5rem)))] overflow-hidden rounded-lg bg-popover text-popover-foreground shadow-lg ring-1 ring-border',
          !showList && 'hidden',
        )}
      >
        <ul
          id={listId}
          role="listbox"
          aria-label="Search results"
          className="max-h-80 overflow-y-auto py-1"
        >
          {result.matches.map((m, i) => {
            const hidden = mask[m.index] === 0
            return (
              <li
                key={m.record.id}
                id={optionId(i)}
                role="option"
                aria-selected={i === activeIndex}
                className={cn(
                  'flex cursor-pointer flex-col gap-0.5 px-3 py-1.5 text-xs',
                  i === activeIndex && 'bg-accent',
                )}
                // Keep focus in the input so the list does not close before the click lands.
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => choose(i)}
              >
                <span className="flex items-center gap-2">
                  <span className="font-mono">{m.record.id}</span>
                  <span className="text-muted-foreground">{FIELD_LABELS[m.field]}</span>
                  {hidden && (
                    <span className="ml-auto rounded bg-muted px-1 text-[10px] text-muted-foreground">
                      Hidden by filters
                    </span>
                  )}
                </span>
                <span className="text-muted-foreground">
                  {m.record.originCity} → {m.record.city}, {m.record.country} · {m.record.customer}
                </span>
              </li>
            )
          })}
        </ul>
        <p role="status" className="border-t px-3 py-1.5 text-xs text-muted-foreground">
          {pending
            ? 'Searching…'
            : result.total === 0
              ? `No deliveries match “${debounced.trim()}”.`
              : result.total > result.matches.length
                ? `${formatInteger(result.total)} matches — showing the first ${result.matches.length}.`
                : `${formatInteger(result.total)} ${result.total === 1 ? 'match' : 'matches'}.`}
        </p>
      </div>
    </div>
  )
}

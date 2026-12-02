import { useId } from 'react'
import { Checkbox } from '@/components/ui/checkbox'
import { useFilterStore } from '@/store/filterStore'

/** Multi-select list of destination countries. Nothing checked = all countries. */
export function CountryFilter({ countries }: { countries: readonly string[] }) {
  const baseId = useId()
  const selected = useFilterStore((s) => s.countries)
  const toggleCountry = useFilterStore((s) => s.toggleCountry)
  const setCountries = useFilterStore((s) => s.setCountries)

  return (
    <div role="group" aria-labelledby={`${baseId}-label`} className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between gap-2">
        <span id={`${baseId}-label`} className="text-xs font-medium">
          Country
        </span>
        {selected.length > 0 ? (
          <button
            type="button"
            className="rounded-sm text-xs text-primary hover:underline focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none"
            onClick={() => setCountries([])}
            aria-label={`Clear countries (${selected.length})`}
          >
            Clear ({selected.length})
          </button>
        ) : (
          <span className="text-xs text-muted-foreground">All</span>
        )}
      </div>
      <ul className="max-h-44 overflow-y-auto rounded-md border px-2.5 py-1.5">
        {countries.map((country, i) => {
          const id = `${baseId}-${i}`
          return (
            <li key={country} className="flex items-center gap-2 py-1">
              <Checkbox
                id={id}
                checked={selected.includes(country)}
                onCheckedChange={() => toggleCountry(country)}
              />
              <label htmlFor={id} className="flex-1 cursor-pointer text-sm">
                {country}
              </label>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

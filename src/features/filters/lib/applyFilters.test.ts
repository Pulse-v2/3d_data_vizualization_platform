import { generateDeliveries } from '@/data/generateDeliveries'
import { DEFAULT_FILTERS, type FilterState } from '@/domain/filters'
import { applyFilters, createFilterPredicate, getCountries } from './applyFilters'

const records = generateDeliveries(2_000, 7)
const withFilters = (patch: Partial<FilterState>): FilterState => ({ ...DEFAULT_FILTERS, ...patch })

/** Records the mask marks as visible. */
const visible = (filters: FilterState) => {
  const { mask } = applyFilters(records, filters)
  return records.filter((_, i) => mask[i] === 1)
}

describe('applyFilters', () => {
  it('keeps everything with the default filters', () => {
    const result = applyFilters(records, DEFAULT_FILTERS)
    expect(result.count).toBe(records.length)
    expect(result.mask.every((v) => v === 1)).toBe(true)
  })

  it('filters by status and vehicle', () => {
    const shown = visible(withFilters({ status: 'pending', vehicle: 'truck' }))
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.every((r) => r.status === 'pending' && r.vehicleType === 'truck')).toBe(true)
    expect(shown.length).toBe(
      records.filter((r) => r.status === 'pending' && r.vehicleType === 'truck').length,
    )
  })

  it('filters by any of the selected countries', () => {
    const shown = visible(withFilters({ countries: ['France', 'Ukraine'] }))
    expect(shown.length).toBeGreaterThan(0)
    expect(new Set(shown.map((r) => r.country))).toEqual(new Set(['France', 'Ukraine']))
  })

  it('applies inclusive numeric bounds and treats null as open', () => {
    const target = records[10]!
    const exact = visible(
      withFilters({
        ranges: { ...DEFAULT_FILTERS.ranges, price: { min: target.price, max: target.price } },
      }),
    )
    expect(exact).toContain(target)

    const longOnly = visible(
      withFilters({ ranges: { ...DEFAULT_FILTERS.ranges, distance: { min: 1_000, max: null } } }),
    )
    expect(longOnly.length).toBeGreaterThan(0)
    expect(longOnly.every((r) => r.distance >= 1_000)).toBe(true)
  })

  it('combines every filter with AND and reports the count', () => {
    const filters = withFilters({
      status: 'completed',
      countries: ['Germany'],
      ranges: { ...DEFAULT_FILTERS.ranges, deliveryTime: { min: null, max: 600 } },
    })
    const result = applyFilters(records, filters)
    const matches = createFilterPredicate(filters)
    expect(result.count).toBeGreaterThan(0)
    expect(result.count).toBe(records.filter(matches).length)
    expect(result.mask.reduce((sum, v) => sum + v, 0)).toBe(result.count)
  })

  it('can match nothing', () => {
    const result = applyFilters(
      records,
      withFilters({ ranges: { ...DEFAULT_FILTERS.ranges, price: { min: 1e9, max: null } } }),
    )
    expect(result.count).toBe(0)
  })
})

describe('getCountries', () => {
  it('lists unique countries alphabetically and caches per records array', () => {
    const countries = getCountries(records)
    expect(countries).toEqual([...new Set(records.map((r) => r.country))].sort())
    expect(getCountries(records)).toBe(countries)
  })
})

import { generateDeliveries } from '@/data/generateDeliveries'
import { countActiveFilters, DEFAULT_FILTERS } from '@/domain/filters'
import { getFilterResult, useFilterStore } from './filterStore'

const initial = useFilterStore.getState()
afterEach(() => useFilterStore.setState(initial, true))

describe('filterStore', () => {
  it('toggles countries and keeps them sorted', () => {
    const { toggleCountry } = useFilterStore.getState()
    toggleCountry('Spain')
    toggleCountry('Austria')
    expect(useFilterStore.getState().countries).toEqual(['Austria', 'Spain'])
    toggleCountry('Spain')
    expect(useFilterStore.getState().countries).toEqual(['Austria'])
  })

  it('ignores range updates that do not change the bounds', () => {
    const { setRange } = useFilterStore.getState()
    setRange('price', { min: 10, max: null })
    const ranges = useFilterStore.getState().ranges
    setRange('price', { min: 10, max: null })
    expect(useFilterStore.getState().ranges).toBe(ranges)
  })

  it('counts active filter groups and resets them', () => {
    const s = useFilterStore.getState()
    s.setStatus('pending')
    s.setVehicle('car')
    s.setRange('distance', { min: null, max: 500 })
    expect(countActiveFilters(useFilterStore.getState())).toBe(3)

    useFilterStore.getState().reset()
    const { status, vehicle, countries, ranges } = useFilterStore.getState()
    expect({ status, vehicle, countries, ranges }).toEqual(DEFAULT_FILTERS)
  })
})

describe('getFilterResult', () => {
  const records = generateDeliveries(200, 3)

  it('reuses the result for the same records and filter values', () => {
    const a = getFilterResult(records, { ...DEFAULT_FILTERS })
    const b = getFilterResult(records, { ...DEFAULT_FILTERS })
    expect(b).toBe(a)
    const c = getFilterResult(records, { ...DEFAULT_FILTERS, status: 'completed' })
    expect(c).not.toBe(a)
    expect(c.count).toBeLessThan(records.length)
  })
})

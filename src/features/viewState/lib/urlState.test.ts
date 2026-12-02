import { DEFAULT_FILTERS, OPEN_RANGE } from '@/domain/filters'
import {
  DEFAULT_URL_STATE,
  hasUrlState,
  mergeQuery,
  parseUrlState,
  serializeUrlState,
  type UrlState,
} from './urlState'
import { sanitizeFilters, sanitizeRange, sanitizeViewSettings } from './sanitize'

const parse = (query: string) => parseUrlState(new URLSearchParams(query))

const shared: UrlState = {
  mode: 'geographic',
  colorMode: 'vehicleType',
  clustering: 'off',
  filters: {
    status: 'completed',
    vehicle: 'van',
    countries: ['Czechia', 'Poland'],
    ranges: {
      price: { min: 100, max: 500.5 },
      distance: { min: null, max: 1200 },
      deliveryTime: { min: 30, max: null },
    },
  },
  selectedId: 'DLV-100042',
  size: 50_000,
}

describe('serializeUrlState', () => {
  it('writes nothing for the default view', () => {
    expect(serializeUrlState(DEFAULT_URL_STATE)).toBe('')
  })

  it('writes readable parameters in a stable order', () => {
    expect(serializeUrlState(shared)).toBe(
      'mode=geographic&color=vehicleType&clusters=off&status=completed&vehicle=van' +
        '&country=Czechia,Poland&price=100..500.5&distance=..1200&time=30..' +
        '&selected=DLV-100042&size=50000',
    )
  })

  it('percent-encodes values that need it', () => {
    const query = serializeUrlState({
      ...DEFAULT_URL_STATE,
      filters: { ...DEFAULT_FILTERS, countries: ['Côte d’Ivoire'] },
    })
    expect(query).toBe('country=C%C3%B4te%20d%E2%80%99Ivoire')
    expect(parse(query).filters.countries).toEqual(['Côte d’Ivoire'])
  })
})

describe('parseUrlState', () => {
  it('round-trips a shared view', () => {
    expect(parse(serializeUrlState(shared))).toEqual(shared)
  })

  it('fills missing parameters with defaults', () => {
    expect(parse('vehicle=truck')).toEqual({
      ...DEFAULT_URL_STATE,
      filters: { ...DEFAULT_FILTERS, vehicle: 'truck' },
    })
  })

  it('ignores invalid values instead of failing', () => {
    expect(
      parse(
        'mode=globe&color=rainbow&clusters=maybe&status=lost&vehicle=boat' +
          '&price=abc&distance=5..x&selected=<script>&size=12345',
      ),
    ).toEqual(DEFAULT_URL_STATE)
  })

  it('orders swapped range bounds and drops empty countries', () => {
    const state = parse('price=500..100&country=Poland,,Austria,Poland')
    expect(state.filters.ranges.price).toEqual({ min: 100, max: 500 })
    expect(state.filters.countries).toEqual(['Austria', 'Poland'])
  })
})

describe('hasUrlState', () => {
  it('only counts the dashboard parameters', () => {
    expect(hasUrlState(new URLSearchParams('mode=time'))).toBe(true)
    expect(hasUrlState(new URLSearchParams('utm_source=x'))).toBe(false)
  })
})

describe('mergeQuery', () => {
  it('replaces the dashboard parameters and keeps others', () => {
    expect(mergeQuery('?mode=time&utm_source=mail&status=pending', shared)).toMatch(
      /^mode=geographic&.*&size=50000&utm_source=mail$/,
    )
    expect(mergeQuery('?mode=time', DEFAULT_URL_STATE)).toBe('')
  })
})

describe('sanitizers', () => {
  it('accept only finite, non-negative range bounds', () => {
    expect(sanitizeRange({ min: -1, max: Infinity })).toBe(OPEN_RANGE)
    expect(sanitizeRange({ min: 2, max: 'x' })).toEqual({ min: 2, max: null })
    expect(sanitizeRange(null)).toBe(OPEN_RANGE)
  })

  it('rebuild filters field by field', () => {
    expect(sanitizeFilters('nope')).toBe(DEFAULT_FILTERS)
    expect(
      sanitizeFilters({ status: 'pending', vehicle: 7, countries: 'Poland', ranges: { price: 5 } }),
    ).toEqual({ ...DEFAULT_FILTERS, status: 'pending' })
  })

  it('clamp numeric view settings to their slider ranges', () => {
    expect(sanitizeViewSettings({ pointSize: 99, opacity: 0, mode: 'time' })).toMatchObject({
      mode: 'time',
      pointSize: 0.3,
      opacity: 0.15,
    })
    expect(sanitizeViewSettings({ pointSize: Number.NaN }).pointSize).toBe(0.08)
  })
})

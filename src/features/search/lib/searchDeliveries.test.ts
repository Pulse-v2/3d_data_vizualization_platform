import { generateDeliveries } from '@/data/generateDeliveries'
import { makeDelivery } from '@/test/helpers'
import { MIN_QUERY_LENGTH, normalize, searchDeliveries } from './searchDeliveries'

const records = [
  makeDelivery({ id: 'DLV-100001', customer: 'Atlas Foods', city: 'Lyon', country: 'France' }),
  makeDelivery({
    id: 'DLV-100002',
    customer: 'Lyonnaise Bakery',
    city: 'Paris',
    country: 'France',
  }),
  makeDelivery({
    id: 'DLV-200010',
    customer: 'Nordwind',
    city: 'Zürich',
    country: 'Switzerland',
    originCity: 'Lyon',
  }),
  makeDelivery({
    id: 'DLV-300003',
    customer: 'Harbor Freight',
    city: 'Kyiv',
    country: 'Ukraine',
    originCity: 'Lviv',
  }),
]
const ids = (query: string) => searchDeliveries(records, query).matches.map((m) => m.record.id)

describe('normalize', () => {
  it('ignores case, accents and surrounding spaces', () => {
    expect(normalize('  Zürich ')).toBe('zurich')
    expect(normalize('KRAKÓW')).toBe('krakow')
  })
})

describe('searchDeliveries', () => {
  it('needs at least two characters', () => {
    expect(MIN_QUERY_LENGTH).toBe(2)
    expect(searchDeliveries(records, 'l')).toEqual({ matches: [], total: 0 })
    expect(searchDeliveries(records, '   ')).toEqual({ matches: [], total: 0 })
  })

  it('finds by full or partial id', () => {
    expect(ids('dlv-200010')).toEqual(['DLV-200010'])
    expect(ids('300003')).toEqual(['DLV-300003'])
  })

  it('finds by customer, city (destination or origin) and country', () => {
    expect(ids('harbor')).toEqual(['DLV-300003'])
    expect(ids('zurich')).toEqual(['DLV-200010'])
    expect(ids('lviv')).toEqual(['DLV-300003'])
    expect(ids('ukraine')).toEqual(['DLV-300003'])
  })

  it('ranks exact matches above prefixes, and reports which field matched', () => {
    // "lyon": exact city of #1, exact origin city of #3, customer prefix of #2.
    const { matches } = searchDeliveries(records, 'lyon')
    expect(matches.map((m) => [m.record.id, m.field])).toEqual([
      ['DLV-100001', 'city'],
      ['DLV-200010', 'city'],
      ['DLV-100002', 'customer'],
    ])
  })

  it('limits results but counts every match', () => {
    const { matches, total } = searchDeliveries(records, 'dlv', 2)
    expect(matches).toHaveLength(2)
    expect(total).toBe(4)
  })

  it('returns nothing for an unknown term', () => {
    expect(searchDeliveries(records, 'atlantis')).toEqual({ matches: [], total: 0 })
  })

  it('searches 100k records quickly once the index is built', () => {
    const data = generateDeliveries(100_000, 1)
    searchDeliveries(data, 'warmup')
    const started = performance.now()
    const { total } = searchDeliveries(data, 'kyiv')
    // Generous bound for slow CI machines; locally this is a few ms.
    expect(performance.now() - started).toBeLessThan(250)
    expect(total).toBeGreaterThan(0)
  })
})

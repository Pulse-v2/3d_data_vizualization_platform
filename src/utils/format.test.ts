import { formatCompact, formatDuration, formatEuro, formatKm } from './format'

describe('format', () => {
  it('formats durations', () => {
    expect(formatDuration(342)).toBe('5h 42m')
    expect(formatDuration(42)).toBe('42m')
    expect(formatDuration(60)).toBe('1h 0m')
  })

  it('formats currency, distance and compact sizes', () => {
    expect(formatEuro(184.4)).toBe('€184')
    expect(formatKm(1421)).toBe('1,421 km')
    expect(formatCompact(100_000)).toBe('100k')
    expect(formatCompact(999)).toBe('999')
  })
})

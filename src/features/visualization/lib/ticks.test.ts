import { linearTicks, logTicks, timeTicks } from './ticks'

describe('linearTicks', () => {
  it('uses 1-2-5 steps inside the range', () => {
    expect(linearTicks(0, 10, 5)).toEqual([0, 2, 4, 6, 8, 10])
    expect(linearTicks(-9.1, 30.5, 5)).toEqual([0, 10, 20, 30])
    expect(linearTicks(38.2, 60.1, 4)).toEqual([40, 50, 60])
  })

  it('avoids floating-point noise', () => {
    expect(linearTicks(0.1, 0.5, 4)).toEqual([0.1, 0.2, 0.3, 0.4, 0.5])
  })

  it('handles a degenerate range', () => {
    expect(linearTicks(3, 3)).toEqual([3])
  })
})

describe('logTicks', () => {
  it('lists 1-2-5 per decade on short ranges', () => {
    expect(logTicks(5, 300)).toEqual([5, 10, 20, 50, 100, 200])
  })

  it('thins to powers of ten on long ranges', () => {
    expect(logTicks(1, 100)).toEqual([1, 10, 100])
    expect(logTicks(3, 20_000)).toEqual([10, 100, 1_000, 10_000])
  })
})

describe('timeTicks', () => {
  it('marks the first day of each month', () => {
    const ticks = timeTicks(Date.UTC(2026, 4, 10), Date.UTC(2026, 9, 31))
    expect(ticks.map((t) => new Date(t).toISOString().slice(0, 10))).toEqual([
      '2026-06-01',
      '2026-07-01',
      '2026-08-01',
      '2026-09-01',
      '2026-10-01',
    ])
  })

  it('falls back to Mondays on short ranges', () => {
    const ticks = timeTicks(Date.UTC(2026, 9, 1), Date.UTC(2026, 9, 20))
    expect(ticks.map((t) => new Date(t).getUTCDay())).toEqual([1, 1, 1])
    expect(new Date(ticks[0]!).toISOString().slice(0, 10)).toBe('2026-10-05')
  })
})

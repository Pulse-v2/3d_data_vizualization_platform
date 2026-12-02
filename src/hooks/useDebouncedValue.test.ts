import { act, renderHook } from '@testing-library/react'
import { useDebouncedValue } from './useDebouncedValue'

beforeEach(() => vi.useFakeTimers())
afterEach(() => vi.useRealTimers())

describe('useDebouncedValue', () => {
  it('updates only after the value has been stable for the delay', () => {
    const { result, rerender } = renderHook(({ v }) => useDebouncedValue(v, 200), {
      initialProps: { v: 'a' },
    })
    rerender({ v: 'ab' })
    act(() => vi.advanceTimersByTime(150))
    rerender({ v: 'abc' })
    act(() => vi.advanceTimersByTime(150))
    expect(result.current).toBe('a')
    act(() => vi.advanceTimersByTime(60))
    expect(result.current).toBe('abc')
  })
})

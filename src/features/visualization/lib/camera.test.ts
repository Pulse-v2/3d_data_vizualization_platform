import { computeFocusPose, DEFAULT_POSE, easeInOutCubic } from './camera'

describe('computeFocusPose', () => {
  it('targets the point and keeps the viewing direction at the given distance', () => {
    const pose = computeFocusPose({ position: [0, 0, 10], target: [0, 0, 0] }, [1, 2, 3], 4)
    expect(pose.target).toEqual([1, 2, 3])
    expect(pose.position).toEqual([1, 2, 7])
  })

  it('works for an oblique view', () => {
    const pose = computeFocusPose(DEFAULT_POSE, [0, 0, 0], 2)
    const [x, y, z] = pose.position
    expect(Math.hypot(x, y, z)).toBeCloseTo(2)
    const [dx, dy, dz] = DEFAULT_POSE.position
    const len = Math.hypot(dx, dy, dz)
    expect(x / 2).toBeCloseTo(dx / len)
    expect(y / 2).toBeCloseTo(dy / len)
    expect(z / 2).toBeCloseTo(dz / len)
  })

  it('falls back to the default direction when camera and target coincide', () => {
    const pose = computeFocusPose({ position: [1, 1, 1], target: [1, 1, 1] }, [0, 0, 0], 3)
    expect(Math.hypot(...pose.position)).toBeCloseTo(3)
  })
})

describe('easeInOutCubic', () => {
  it('starts at 0, ends at 1 and is symmetric around the midpoint', () => {
    expect(easeInOutCubic(0)).toBe(0)
    expect(easeInOutCubic(1)).toBe(1)
    expect(easeInOutCubic(0.5)).toBeCloseTo(0.5)
    expect(easeInOutCubic(0.25) + easeInOutCubic(0.75)).toBeCloseTo(1)
  })
})

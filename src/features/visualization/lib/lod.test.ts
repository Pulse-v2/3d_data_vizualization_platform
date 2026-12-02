import {
  clusterDivisions,
  FRAME_WINDOW,
  FrameBudgetMonitor,
  LOD_HYSTERESIS,
  resolveLod,
} from './lod'

describe('resolveLod', () => {
  it('keeps individual points at the default camera distance in auto mode', () => {
    expect(resolveLod(22.6, 'auto')).toBe('points')
  })

  it('goes from detail to points to finer and coarser clusters as the camera backs off', () => {
    expect([5, 20, 30, 40].map((d) => resolveLod(d, 'auto'))).toEqual([
      'detail',
      'points',
      'clusters-16',
      'clusters-8',
    ])
  })

  it('never clusters when clustering is off, and always clusters when on', () => {
    expect(resolveLod(55, 'off')).toBe('points')
    expect(resolveLod(3, 'off')).toBe('detail')
    expect([3, 20, 50].map((d) => resolveLod(d, 'on'))).toEqual([
      'clusters-32',
      'clusters-16',
      'clusters-8',
    ])
  })

  it('stays on the previous level within the hysteresis margin', () => {
    // The points/clusters-16 edge in auto mode is at 29.
    expect(resolveLod(29 + LOD_HYSTERESIS / 2, 'auto', 'points')).toBe('points')
    expect(resolveLod(29 + LOD_HYSTERESIS * 1.5, 'auto', 'points')).toBe('clusters-16')
    expect(resolveLod(29 - LOD_HYSTERESIS / 2, 'auto', 'clusters-16')).toBe('clusters-16')
    expect(resolveLod(29 - LOD_HYSTERESIS * 1.5, 'auto', 'clusters-16')).toBe('points')
  })

  it('ignores a previous level that the mode does not have', () => {
    expect(resolveLod(20, 'off', 'clusters-8')).toBe('points')
  })
})

describe('clusterDivisions', () => {
  it('reads the grid size of cluster levels', () => {
    expect(clusterDivisions('clusters-16')).toBe(16)
    expect(clusterDivisions('points')).toBeNull()
  })
})

describe('adaptive LOD', () => {
  it('uses clusters at mid range once quality is reduced, points only close up', () => {
    expect(resolveLod(22.6, 'auto', null, true)).toBe('clusters-16')
    expect(resolveLod(5, 'auto', null, true)).toBe('points')
    // Only `auto` adapts; explicit choices are respected.
    expect(resolveLod(22.6, 'off', null, true)).toBe('points')
  })
})

describe('FrameBudgetMonitor', () => {
  it('flags a sustained slowdown only after a full window', () => {
    const m = new FrameBudgetMonitor()
    for (let i = 0; i < FRAME_WINDOW - 1; i++) expect(m.push(40)).toBe(false)
    expect(m.push(40)).toBe(true)
  })

  it('ignores short hitches', () => {
    const m = new FrameBudgetMonitor()
    let flagged = false
    for (let i = 0; i < FRAME_WINDOW * 2; i++) flagged ||= m.push(i % 10 === 0 ? 200 : 16.7)
    expect(flagged).toBe(false)
  })

  it('starts over after a reset', () => {
    const m = new FrameBudgetMonitor()
    for (let i = 0; i < FRAME_WINDOW; i++) m.push(40)
    m.reset()
    expect(m.push(40)).toBe(false)
  })
})

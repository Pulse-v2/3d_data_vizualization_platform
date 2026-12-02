import { OPACITY_RANGE, POINT_SIZE_RANGE, useVisualizationStore } from './visualizationStore'

const initial = useVisualizationStore.getState()
afterEach(() => useVisualizationStore.setState(initial, true))

describe('visualizationStore', () => {
  it('starts on the scatter view, coloured by status, with automatic clustering', () => {
    const { mode, colorMode, clustering, lod } = useVisualizationStore.getState()
    expect({ mode, colorMode, clustering, lod }).toEqual({
      mode: 'scatter',
      colorMode: 'status',
      clustering: 'auto',
      lod: 'points',
    })
  })

  it('clamps point size and opacity to their ranges', () => {
    const { setPointSize, setOpacity } = useVisualizationStore.getState()
    setPointSize(10)
    setOpacity(-1)
    expect(useVisualizationStore.getState().pointSize).toBe(POINT_SIZE_RANGE[1])
    expect(useVisualizationStore.getState().opacity).toBe(OPACITY_RANGE[0])
  })

  it('stores view options and the level of detail reported by the scene', () => {
    const s = useVisualizationStore.getState()
    s.setMode('geographic')
    s.setColorMode('price')
    s.setClustering('on')
    s.reportLod('clusters-8')
    s.reportClusterCount(312)
    expect(useVisualizationStore.getState()).toMatchObject({
      mode: 'geographic',
      colorMode: 'price',
      clustering: 'on',
      lod: 'clusters-8',
      clusterCount: 312,
    })
  })
})

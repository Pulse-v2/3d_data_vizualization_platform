import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { isDatasetSize } from '@/domain/dataset'
import { generateDeliveries } from '@/data/generateDeliveries'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { DatasetStatusBar } from './DatasetStatusBar'

const initial = useDatasetStore.getState()
const initialFilters = useFilterStore.getState()
const initialView = useVisualizationStore.getState()
afterEach(() => {
  useDatasetStore.setState(initial, true)
  useFilterStore.setState(initialFilters, true)
  useVisualizationStore.setState(initialView, true)
})

describe('DatasetStatusBar', () => {
  it('shows placeholders before the dataset loads', () => {
    render(<DatasetStatusBar />)
    expect(screen.getByTestId('record-count')).toHaveTextContent('—')
  })

  it('shows record count, seed and the status legend', () => {
    useDatasetStore.setState({
      status: 'success',
      dataset: {
        id: 'logistics',
        records: generateDeliveries(1_234, 9),
        options: { size: 1_000, seed: 9 },
        loadTimeMs: 12,
      },
    })
    render(<DatasetStatusBar />)
    expect(screen.getByTestId('record-count')).toHaveTextContent('1,234')
    expect(screen.getByText('12 ms')).toBeInTheDocument()
    expect(screen.getByRole('list', { name: 'Point colour legend' })).toHaveTextContent(
      /Completed.*Pending.*Cancelled/,
    )
  })

  it('switches the legend with the colour mode', () => {
    useDatasetStore.setState({
      status: 'success',
      dataset: {
        id: 'logistics',
        records: generateDeliveries(2_000, 9),
        options: { size: 1_000, seed: 9 },
        loadTimeMs: 12,
      },
    })
    useVisualizationStore.getState().setColorMode('country')
    const { rerender } = render(<DatasetStatusBar />)
    const legend = () => screen.getByRole('list', { name: 'Point colour legend' })
    expect(legend().children).toHaveLength(4)
    expect(legend()).toHaveTextContent(/Other \(\d+ countries\)/)

    useVisualizationStore.getState().setColorMode('price')
    rerender(<DatasetStatusBar />)
    expect(legend().children).toHaveLength(6)
    expect(legend().firstElementChild).toHaveTextContent(/^< €[\d,]+$/)
    expect(legend().lastElementChild).toHaveTextContent(/^≥ €[\d,]+$/)
  })

  it('shows how many records pass the filters', () => {
    const records = generateDeliveries(1_000, 9)
    useDatasetStore.setState({
      status: 'success',
      dataset: { id: 'logistics', records, options: { size: 1_000, seed: 9 }, loadTimeMs: 12 },
    })
    useFilterStore.getState().setStatus('cancelled')
    render(<DatasetStatusBar />)
    const cancelled = records.filter((r) => r.status === 'cancelled').length
    expect(screen.getByText('Showing')).toBeInTheDocument()
    expect(screen.getByTestId('record-count')).toHaveTextContent(`${cancelled} of 1,000`)
  })

  it('switches the dataset size (dev tools)', async () => {
    const user = userEvent.setup()
    const load = vi.fn(async () => {})
    useDatasetStore.setState({ load })
    render(<DatasetStatusBar />)
    const sizes = screen.getByRole('radiogroup', { name: 'Dataset size' })
    expect(sizes).toHaveTextContent('1k10k50k100k')
    await user.click(screen.getByRole('radio', { name: '100k' }))
    expect(load).toHaveBeenCalledWith({ size: 100_000 })
    expect(isDatasetSize(100_000)).toBe(true)
    expect(isDatasetSize(12_345)).toBe(false)
  })
})

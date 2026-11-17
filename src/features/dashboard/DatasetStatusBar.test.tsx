import { render, screen } from '@testing-library/react'
import { generateDeliveries } from '@/data/generateDeliveries'
import { useDatasetStore } from '@/store/datasetStore'
import { DatasetStatusBar } from './DatasetStatusBar'

const initial = useDatasetStore.getState()
afterEach(() => useDatasetStore.setState(initial, true))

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
      /completed.*pending.*cancelled/,
    )
  })
})

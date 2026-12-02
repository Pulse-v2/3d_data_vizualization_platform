import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Delivery } from '@/domain/delivery'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import ChartsSection from './ChartsSection'
import { MetricCards } from './MetricCards'

const make = (id: string, patch: Partial<Delivery>): Delivery => ({
  id,
  customer: 'Test',
  originCity: 'Paris',
  city: 'Lyon',
  country: 'France',
  latitude: 0,
  longitude: 0,
  deliveryTime: 120,
  distance: 400,
  price: 100,
  status: 'completed',
  vehicleType: 'van',
  createdAt: '2026-10-14T10:00:00.000Z',
  ...patch,
})

const records = [
  make('DLV-1', {}),
  make('DLV-2', { status: 'pending', price: 300, distance: 800, country: 'Spain' }),
  make('DLV-3', { status: 'cancelled', vehicleType: 'truck', price: 200, deliveryTime: 240 }),
  make('DLV-4', { vehicleType: 'truck', price: 400, distance: 1_200, country: 'Spain' }),
]

const initial = { dataset: useDatasetStore.getState(), filters: useFilterStore.getState() }
beforeEach(() => {
  useDatasetStore.setState({
    status: 'success',
    dataset: { id: 'logistics', records, options: { size: 1_000, seed: 1 }, loadTimeMs: 1 },
  })
})
afterEach(() => {
  useDatasetStore.setState(initial.dataset, true)
  useFilterStore.setState(initial.filters, true)
})

const metric = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).parentElement!.querySelector('dd')!.textContent

describe('MetricCards', () => {
  it('summarises every record without filters', () => {
    render(<MetricCards />)
    expect(metric('Deliveries')).toBe('4')
    expect(metric('Avg distance')).toBe('700 km')
    expect(metric('Avg delivery time')).toBe('2h 30m')
    expect(metric('Avg price')).toBe('€250')
    expect(metric('Completion rate')).toBe('50.0%')
  })

  it('follows the filters and shows the unfiltered total', () => {
    useFilterStore.getState().setVehicle('truck')
    render(<MetricCards />)
    expect(metric('Deliveries')).toBe('2')
    expect(screen.getByText('of 4')).toBeInTheDocument()
    expect(metric('Avg price')).toBe('€300')
  })

  it('shows dashes when nothing matches', () => {
    useFilterStore.getState().setRange('price', { min: 10_000, max: null })
    render(<MetricCards />)
    expect(metric('Deliveries')).toBe('0')
    expect(metric('Avg price')).toBe('—')
    expect(metric('Completion rate')).toBe('—')
  })
})

describe('ChartsSection', () => {
  it('renders a card per chart, each with a table view of the filtered data', async () => {
    const user = userEvent.setup()
    useFilterStore.getState().setCountries(['Spain'])
    render(<ChartsSection />)

    const cards = screen.getAllByTestId('chart-card')
    expect(cards.map((c) => within(c).getByRole('heading').textContent)).toEqual([
      'Deliveries by status',
      'Deliveries over time',
      'Average price by country',
      'Distance vs price',
    ])

    const status = cards[0]!
    await user.click(within(status).getByRole('button', { name: 'Table' }))
    const rows = within(status)
      .getAllByRole('row')
      .map((r) => r.textContent)
    expect(rows).toEqual([
      'StatusDeliveriesShare',
      'Completed150.0%',
      'Pending150.0%',
      'Cancelled00.0%',
    ])
    expect(within(status).getByRole('button', { name: 'Chart' })).toHaveAttribute(
      'aria-pressed',
      'true',
    )

    const country = cards[2]!
    await user.click(within(country).getByRole('button', { name: 'Table' }))
    expect(
      within(country)
        .getAllByRole('row')
        .map((r) => r.textContent),
    ).toEqual(['CountryAvg priceDeliveries', 'Spain€3502'])
  })

  it('shows an empty state instead of charts when nothing matches', () => {
    useFilterStore.getState().setRange('price', { min: 10_000, max: null })
    render(<ChartsSection />)
    expect(screen.getAllByText('No data for the current filters.')).toHaveLength(4)
  })
})

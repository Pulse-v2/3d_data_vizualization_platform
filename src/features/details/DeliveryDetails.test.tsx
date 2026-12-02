import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Delivery } from '@/domain/delivery'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { DeliveryDetails } from './DeliveryDetails'

const delivery: Delivery = {
  id: 'DLV-100231',
  customer: 'Atlas Foods',
  originCity: 'Paris',
  city: 'Lyon',
  country: 'France',
  latitude: 45.76,
  longitude: 4.84,
  deliveryTime: 342,
  distance: 421,
  price: 184.2,
  status: 'completed',
  vehicleType: 'van',
  createdAt: '2026-10-12T14:32:00.000Z',
}

const initial = {
  dataset: useDatasetStore.getState(),
  selection: useSelectionStore.getState(),
  camera: useCameraStore.getState(),
  filters: useFilterStore.getState(),
}

beforeEach(() => {
  useDatasetStore.setState({
    status: 'success',
    dataset: {
      id: 'logistics',
      records: [delivery],
      options: { size: 1_000, seed: 1 },
      loadTimeMs: 1,
    },
  })
})

afterEach(() => {
  useDatasetStore.setState(initial.dataset, true)
  useSelectionStore.setState(initial.selection, true)
  useCameraStore.setState(initial.camera, true)
  useFilterStore.setState(initial.filters, true)
})

describe('DeliveryDetails', () => {
  it('shows an empty state without a selection', () => {
    render(<DeliveryDetails />)
    expect(screen.getByText(/select a delivery/i)).toBeInTheDocument()
  })

  it('shows every field of the selected delivery', () => {
    useSelectionStore.setState({ selectedId: delivery.id })
    render(<DeliveryDetails />)
    const details = screen.getByTestId('delivery-details')

    expect(details).toHaveTextContent('DLV-100231')
    expect(details).toHaveTextContent('Atlas Foods')
    expect(details).toHaveTextContent(/completed/i)
    const field = (label: string) =>
      within(details).getByText(label).closest('div')?.querySelector('dd')?.textContent
    expect(field('Route')).toBe('Paris → Lyon')
    expect(field('Country')).toBe('France')
    expect(field('Distance')).toBe('421 km')
    expect(field('Delivery time')).toBe('5h 42m')
    expect(field('Price')).toBe('€184')
    expect(field('Vehicle')).toBe('van')
    expect(field('Created')).toBe('12 Oct 2026, 14:32 UTC')
  })

  it('falls back to the empty state if the selected id is not in the dataset', () => {
    useSelectionStore.setState({ selectedId: 'DLV-missing' })
    render(<DeliveryDetails />)
    expect(screen.getByText(/select a delivery/i)).toBeInTheDocument()
  })

  it('focuses the camera and clears the selection', async () => {
    const user = userEvent.setup()
    useSelectionStore.setState({ selectedId: delivery.id })
    render(<DeliveryDetails />)

    await user.click(screen.getByRole('button', { name: /focus camera/i }))
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: delivery.id })

    await user.click(screen.getByRole('button', { name: /clear selection/i }))
    expect(useSelectionStore.getState().selectedId).toBeNull()
    expect(screen.getByText(/select a delivery/i)).toBeInTheDocument()
  })

  it('keeps a filtered-out selection but marks it hidden', () => {
    useSelectionStore.setState({ selectedId: delivery.id })
    useFilterStore.getState().setStatus('pending')
    render(<DeliveryDetails />)
    expect(screen.getByTestId('delivery-details')).toHaveTextContent(delivery.id)
    expect(screen.getByRole('status')).toHaveTextContent(/hidden by the current filters/i)
    expect(screen.getByRole('button', { name: /focus camera/i })).toBeDisabled()
  })
})

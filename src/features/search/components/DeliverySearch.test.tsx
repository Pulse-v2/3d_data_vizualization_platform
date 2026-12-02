import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useCameraStore } from '@/store/cameraStore'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { makeDelivery, setDataset } from '@/test/helpers'
import { DeliverySearch } from './DeliverySearch'

const records = [
  makeDelivery({ id: 'DLV-100001', customer: 'Atlas Foods', city: 'Lyon' }),
  makeDelivery({ id: 'DLV-100002', customer: 'Bluehaven', city: 'Lyon', status: 'pending' }),
  makeDelivery({ id: 'DLV-100003', customer: 'Cobalt', city: 'Kyiv', country: 'Ukraine' }),
]

beforeEach(() => setDataset(records))

const box = () => screen.getByRole('combobox', { name: 'Search deliveries' })

describe('DeliverySearch', () => {
  it('is disabled until a dataset is loaded', () => {
    useDatasetStore.setState({ dataset: null, status: 'loading' })
    render(<DeliverySearch />)
    expect(box()).toBeDisabled()
  })

  it('lists debounced matches with the matched field and a count', async () => {
    const user = userEvent.setup()
    render(<DeliverySearch />)
    await user.type(box(), 'lyon')
    expect(box()).toHaveAttribute('aria-expanded', 'true')

    const list = screen.getByRole('listbox', { name: 'Search results' })
    expect(await within(list).findAllByRole('option')).toHaveLength(2)
    expect(within(list).getAllByRole('option')[0]).toHaveTextContent(/^DLV-100001City/)
    expect(screen.getByText('2 matches.')).toBeInTheDocument()
  })

  it('says when nothing matches', async () => {
    const user = userEvent.setup()
    render(<DeliverySearch />)
    await user.type(box(), 'atlantis')
    expect(await screen.findByText('No deliveries match “atlantis”.')).toBeInTheDocument()
  })

  it('selects with the keyboard: arrows move, Enter selects and focuses the camera', async () => {
    const user = userEvent.setup()
    render(<DeliverySearch />)
    await user.type(box(), 'lyon')
    await screen.findAllByRole('option')

    await user.keyboard('{ArrowDown}')
    const options = screen.getAllByRole('option')
    expect(options[1]).toHaveAttribute('aria-selected', 'true')
    expect(box()).toHaveAttribute('aria-activedescendant', options[1]!.id)

    await user.keyboard('{Enter}')
    expect(useSelectionStore.getState().selectedId).toBe('DLV-100002')
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: 'DLV-100002' })
    expect(box()).toHaveValue('')
    expect(box()).toHaveAttribute('aria-expanded', 'false')
  })

  it('selects with a click', async () => {
    const user = userEvent.setup()
    render(<DeliverySearch />)
    await user.type(box(), 'kyiv')
    await user.click(await screen.findByRole('option', { name: /DLV-100003/ }))
    expect(useSelectionStore.getState().selectedId).toBe('DLV-100003')
  })

  it('marks results hidden by the current filters', async () => {
    const user = userEvent.setup()
    useFilterStore.getState().setStatus('completed')
    render(<DeliverySearch />)
    await user.type(box(), 'lyon')
    const [visible, hidden] = await screen.findAllByRole('option')
    expect(visible).not.toHaveTextContent('Hidden by filters')
    expect(hidden).toHaveTextContent('Hidden by filters')
  })

  it('closes on Escape without clearing the selection, then clears the text', async () => {
    const user = userEvent.setup()
    useSelectionStore.getState().select('DLV-100001')
    render(<DeliverySearch />)
    await user.type(box(), 'lyon')
    await screen.findAllByRole('option')

    await user.keyboard('{Escape}')
    expect(box()).toHaveAttribute('aria-expanded', 'false')
    expect(box()).toHaveValue('lyon')
    await user.keyboard('{Escape}')
    expect(box()).toHaveValue('')
    expect(useSelectionStore.getState().selectedId).toBe('DLV-100001')
  })

  it('focuses on "/" unless the user is typing elsewhere', async () => {
    const user = userEvent.setup()
    render(
      <>
        <input aria-label="Other field" />
        <DeliverySearch />
      </>,
    )
    await user.keyboard('/')
    expect(box()).toHaveFocus()

    const other = screen.getByRole('textbox', { name: 'Other field' })
    await user.click(other)
    await user.keyboard('/')
    expect(other).toHaveValue('/')
  })
})

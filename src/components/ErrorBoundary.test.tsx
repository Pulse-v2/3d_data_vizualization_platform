import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { isChunkLoadError } from '@/utils/errors'
import { ErrorBoundary } from './ErrorBoundary'

const state = { broken: true }
function Fragile() {
  if (state.broken) throw new Error('Boom')
  return <p>Working</p>
}

const fallback = ({ error, reset }: { error: Error; reset: () => void }) => (
  <button onClick={reset}>Failed: {error.message}</button>
)

beforeEach(() => {
  state.broken = true
  vi.spyOn(console, 'error').mockImplementation(() => {})
})

describe('ErrorBoundary', () => {
  it('renders the fallback and recovers on reset', async () => {
    const user = userEvent.setup()
    render(
      <ErrorBoundary fallback={fallback}>
        <Fragile />
      </ErrorBoundary>,
    )
    state.broken = false
    await user.click(screen.getByRole('button', { name: 'Failed: Boom' }))
    expect(screen.getByText('Working')).toBeInTheDocument()
  })

  it('resets by itself when a reset key changes', () => {
    const { rerender } = render(
      <ErrorBoundary fallback={fallback} resetKeys={[1]}>
        <Fragile />
      </ErrorBoundary>,
    )
    expect(screen.getByRole('button')).toBeInTheDocument()
    state.broken = false
    rerender(
      <ErrorBoundary fallback={fallback} resetKeys={[2]}>
        <Fragile />
      </ErrorBoundary>,
    )
    expect(screen.getByText('Working')).toBeInTheDocument()
  })
})

describe('isChunkLoadError', () => {
  it('recognises failed dynamic imports across browsers', () => {
    expect(
      isChunkLoadError(new TypeError('Failed to fetch dynamically imported module: /a.js')),
    ).toBe(true)
    expect(isChunkLoadError(new TypeError('Importing a module script failed.'))).toBe(true)
    expect(isChunkLoadError(new Error('Boom'))).toBe(false)
    expect(isChunkLoadError('Failed to fetch dynamically imported module')).toBe(false)
  })
})

import { generateDeliveries } from '@/data/generateDeliveries'
import { getTimestamps } from '@/domain/timestamps'
import type { GenerateRequest, GenerateResponse } from './generateDeliveries.worker'

type Listener = (event: { data?: GenerateResponse }) => void

/** Stand-in for the module worker: answers requests in reverse order, or fails on demand. */
class FakeWorker {
  static instances: FakeWorker[] = []
  static mode: 'answer' | 'fail' = 'answer'
  listeners: Record<string, Listener[]> = {}
  requests: GenerateRequest[] = []
  terminated = false

  constructor() {
    FakeWorker.instances.push(this)
  }
  addEventListener(type: string, listener: Listener) {
    ;(this.listeners[type] ??= []).push(listener)
  }
  postMessage(request: GenerateRequest) {
    this.requests.push(request)
  }
  terminate() {
    this.terminated = true
  }
  /** Replies to every queued request, last first, like the real worker would (async). */
  flush() {
    for (const { id, size, seed } of [...this.requests].reverse()) {
      if (FakeWorker.mode === 'fail') {
        this.listeners.error?.forEach((l) => l({}))
        return
      }
      const records = generateDeliveries(size, seed)
      const timestamps = Float64Array.from(records, (r) => Date.parse(r.createdAt))
      this.listeners.message?.forEach((l) => l({ data: { id, records, timestamps } }))
    }
    this.requests = []
  }
}

// `generateInWorker` keeps its worker in module state: load a fresh copy per test.
async function load() {
  vi.resetModules()
  return (await import('./generateInWorker')).generateInWorker
}

afterEach(() => {
  vi.unstubAllGlobals()
  FakeWorker.instances = []
  FakeWorker.mode = 'answer'
})

describe('generateInWorker', () => {
  it('generates on the main thread when workers are unavailable', async () => {
    vi.stubGlobal('Worker', undefined)
    const generate = await load()
    expect(await generate(50, 7)).toEqual(generateDeliveries(50, 7))
  })

  it('routes concurrent replies to the right requests and primes timestamps', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    const generate = await load()
    const small = generate(10, 1)
    const large = generate(30, 2)
    const worker = FakeWorker.instances[0]!
    expect(FakeWorker.instances).toHaveLength(1)
    worker.flush()

    const [a, b] = await Promise.all([small, large])
    expect(a).toHaveLength(10)
    expect(b).toEqual(generateDeliveries(30, 2))
    // The transferred timestamps are used as-is: no parsing on the main thread.
    expect(getTimestamps(b)[0]).toBe(Date.parse(b[0]!.createdAt))
  })

  it('falls back to the main thread for pending and later requests when the worker fails', async () => {
    vi.stubGlobal('Worker', FakeWorker)
    FakeWorker.mode = 'fail'
    const generate = await load()
    const request = generate(20, 3)
    const worker = FakeWorker.instances[0]!
    worker.flush()

    expect(await request).toEqual(generateDeliveries(20, 3))
    expect(worker.terminated).toBe(true)
    expect(await generate(5, 4)).toEqual(generateDeliveries(5, 4))
    expect(FakeWorker.instances).toHaveLength(1)
  })
})

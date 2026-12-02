import type { Delivery } from '@/domain/delivery'
import { primeTimestamps } from '@/domain/timestamps'
import { generateDeliveries } from './generateDeliveries'
import type { GenerateRequest, GenerateResponse } from './generateDeliveries.worker'

type Pending = { size: number; seed: number; resolve: (records: Delivery[]) => void }

let worker: Worker | null = null
/** Set once the worker failed: every later request runs on the main thread. */
let workerBroken = false
let nextId = 0
const pending = new Map<number, Pending>()

/** Main-thread fallback: same seed, same records. */
const generateHere = ({ size, seed, resolve }: Pending) => resolve(generateDeliveries(size, seed))

function getWorker(): Worker | null {
  if (worker) return worker
  if (workerBroken || typeof Worker === 'undefined') return null
  try {
    worker = new Worker(new URL('./generateDeliveries.worker.ts', import.meta.url), {
      type: 'module',
    })
  } catch {
    workerBroken = true
    return null
  }
  worker.addEventListener('message', (event: MessageEvent<GenerateResponse>) => {
    const { id, records, timestamps } = event.data
    primeTimestamps(records, timestamps)
    pending.get(id)?.resolve(records)
    pending.delete(id)
  })
  // A worker that cannot load (blocked by CSP, failed chunk) or crashes would otherwise
  // leave the dataset loading forever.
  worker.addEventListener('error', () => {
    worker?.terminate()
    worker = null
    workerBroken = true
    pending.forEach(generateHere)
    pending.clear()
  })
  return worker
}

/**
 * Generates deliveries in a Web Worker so the UI keeps animating while 100k records are
 * built. Falls back to the main thread where workers are unavailable or fail (tests, old
 * browsers, strict CSP). Same seed → same records either way.
 */
export function generateInWorker(size: number, seed: number): Promise<Delivery[]> {
  return new Promise((resolve) => {
    const request: Pending = { size, seed, resolve }
    const w = getWorker()
    if (!w) return generateHere(request)
    const id = ++nextId
    pending.set(id, request)
    w.postMessage({ id, size, seed } satisfies GenerateRequest)
  })
}

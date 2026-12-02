/// <reference lib="webworker" />
import { generateDeliveries } from './generateDeliveries'

export type GenerateRequest = { id: number; size: number; seed: number }
export type GenerateResponse = {
  id: number
  records: ReturnType<typeof generateDeliveries>
  /** `createdAt` as epoch ms, transferred (not copied) so the main thread need not parse it. */
  timestamps: Float64Array
}

// Runs the CPU-heavy generation (≈0.5 s at 100k) off the main thread.
addEventListener('message', (event: MessageEvent<GenerateRequest>) => {
  const { id, size, seed } = event.data
  const records = generateDeliveries(size, seed)
  const timestamps = new Float64Array(records.length)
  for (let i = 0; i < records.length; i++) timestamps[i] = Date.parse(records[i]!.createdAt)
  const response: GenerateResponse = { id, records, timestamps }
  postMessage(response, { transfer: [timestamps.buffer] })
})

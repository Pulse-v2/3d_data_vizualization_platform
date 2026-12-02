import { easeInOutCubic } from './camera'

/** Transition lengths, seconds. Every one is instant under `prefers-reduced-motion`. */
export const TRANSITION_DURATIONS = {
  /** Points flying to a new layout (includes the stagger). */
  position: 0.9,
  color: 0.45,
  /** Points shrinking away / growing in when filters change. */
  visibility: 0.35,
  /** Cloud ↔ clusters cross-fade, detail look, selection spotlight. */
  fade: 0.25,
} as const

/** Share of a staggered transition spent waiting for the last item to start (as in GLSL). */
export const STAGGER = 0.35

/** Start delay of item `index`, 0 – `STAGGER`: a golden-ratio sequence, mirrored in GLSL. */
export const staggerDelay = (index: number) => ((index * 0.6180339887) % 1) * STAGGER

/** Eased mix of item `index` at linear `progress`, exactly as `pointVertex.glsl` computes it. */
export function staggeredMix(progress: number, index: number): number {
  const t = Math.min(1, Math.max(0, (progress - staggerDelay(index)) / (1 - STAGGER)))
  return easeInOutCubic(t)
}

/**
 * CPU side of a GPU attribute transition. The shader draws `mix(from, to, m)`; this class
 * owns both arrays (they back the `BufferAttribute`s directly) and the progress.
 *
 * Retargeting mid-flight first bakes what is on screen into `from`, so interrupting a
 * transition never makes points jump.
 */
export class AttributeTransition {
  readonly from: Float32Array
  readonly to: Float32Array
  /** Linear progress, 0 – 1. */
  progress = 1

  readonly itemSize: number
  /** Per-item start delays (positions) or one shared mix (colours, visibility). */
  readonly staggered: boolean

  constructor(initial: ArrayLike<number>, itemSize: number, staggered: boolean) {
    this.from = Float32Array.from(initial)
    this.to = Float32Array.from(initial)
    this.itemSize = itemSize
    this.staggered = staggered
  }

  get running() {
    return this.progress < 1
  }

  /** Value the shader passes as the mix uniform. */
  get uniformValue() {
    return this.staggered ? this.progress : easeInOutCubic(this.progress)
  }

  /** Mix of item `index` as drawn right now. */
  mixAt(index: number) {
    return this.staggered ? staggeredMix(this.progress, index) : easeInOutCubic(this.progress)
  }

  /** Starts moving from what is drawn now towards `next` (or jumps there if `!animate`). */
  retarget(next: ArrayLike<number>, animate: boolean) {
    const { from, to, itemSize } = this
    if (!animate) {
      from.set(next)
    } else if (this.running) {
      const shared = this.staggered ? 0 : easeInOutCubic(this.progress)
      for (let i = 0; i < to.length / itemSize; i++) {
        const m = this.staggered ? staggeredMix(this.progress, i) : shared
        for (let k = i * itemSize; k < (i + 1) * itemSize; k++) {
          from[k] = from[k]! + (to[k]! - from[k]!) * m
        }
      }
    } else {
      from.set(to)
    }
    to.set(next)
    this.progress = animate ? 0 : 1
  }

  /** Advances by `deltaS` seconds of a `durationS` transition; returns whether it is still running. */
  advance(deltaS: number, durationS: number): boolean {
    if (!this.running) return false
    this.progress = durationS <= 0 ? 1 : Math.min(1, this.progress + deltaS / durationS)
    return this.running
  }
}

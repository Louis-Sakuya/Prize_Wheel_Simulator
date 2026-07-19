/** Strong ease-out for late-stage suspense (faster start, long slow finish). */
export function easeOutQuint(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - (1 - x) ** 5
}

export interface SpinControllerOptions {
  from: number
  to: number
  durationMs: number
  onUpdate: (rotation: number, progress: number) => void
  onComplete: (rotation: number) => void
}

/**
 * rAF-driven spin from `from` to `to` with quintic ease-out.
 * Returns a cancel function.
 */
export function startSpin(options: SpinControllerOptions): () => void {
  const { from, to, durationMs, onUpdate, onComplete } = options
  const delta = to - from
  let rafId = 0
  const start = performance.now()
  let cancelled = false

  const frame = (now: number) => {
    if (cancelled) return
    const elapsed = now - start
    const progress = Math.min(1, elapsed / Math.max(1, durationMs))
    const eased = easeOutQuint(progress)
    const rotation = from + delta * eased
    onUpdate(rotation, progress)
    if (progress < 1) {
      rafId = requestAnimationFrame(frame)
    } else {
      onComplete(to)
    }
  }

  rafId = requestAnimationFrame(frame)

  return () => {
    cancelled = true
    cancelAnimationFrame(rafId)
  }
}

export { playTick } from './audio'

export interface FreeSpinOptions {
  from: number
  /** Angular velocity in rad/s */
  velocity?: number
  onUpdate: (rotation: number) => void
}

/**
 * Continuous free spin until cancelled (for manual-stop prize wheel).
 */
export function startFreeSpin(options: FreeSpinOptions): () => void {
  const velocity = options.velocity ?? 14
  let rotation = options.from
  let last = performance.now()
  let rafId = 0
  let cancelled = false

  const frame = (now: number) => {
    if (cancelled) return
    const dt = Math.min(0.05, (now - last) / 1000)
    last = now
    rotation += velocity * dt
    options.onUpdate(rotation)
    rafId = requestAnimationFrame(frame)
  }

  rafId = requestAnimationFrame(frame)

  return () => {
    cancelled = true
    cancelAnimationFrame(rafId)
  }
}

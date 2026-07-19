/** Strong ease-out for late-stage suspense (faster start, long slow finish). */
export function easeOutQuint(t: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - (1 - x) ** 5
}

/** Ease-out with tunable power: higher → longer visible crawl at the end. */
export function easeOutPow(t: number, power: number): number {
  const x = Math.min(1, Math.max(0, t))
  return 1 - (1 - x) ** power
}

/** Default free-spin speed (rad/s); stop deceleration starts from this. */
export const PRIZE_FREE_SPIN_VELOCITY = 16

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

export interface DecelerateSpinOptions {
  from: number
  to: number
  /** Angular velocity at t=0 (rad/s), should match free-spin speed. */
  initialVelocity: number
  /**
   * Ease-out power. Position = easeOutPow(t, power).
   * Initial ω = power * Δθ / T → T = power * Δθ / ω₀.
   * 3 ≈ physical; 4–5 = longer, more obvious final crawl.
   */
  power?: number
  onUpdate: (rotation: number, progress: number) => void
  onComplete: (rotation: number) => void
}

/**
 * Decelerate from `initialVelocity` down to a stop on `to`.
 * Avoids the “speed up then stop” feel of a fresh ease-out spin.
 */
export function startDecelerateSpin(options: DecelerateSpinOptions): () => void {
  const {
    from,
    to,
    initialVelocity,
    power = 4,
    onUpdate,
    onComplete,
  } = options
  const delta = to - from
  const v0 = Math.max(0.5, initialVelocity)
  // Match ω(0) = v0: d(ease)/dt|_0 = power / T  ⇒  ω0 = power * delta / T
  const durationMs = Math.min(
    22000,
    Math.max(3500, ((power * Math.max(delta, 0.01)) / v0) * 1000),
  )

  let rafId = 0
  const start = performance.now()
  let cancelled = false

  const frame = (now: number) => {
    if (cancelled) return
    const elapsed = now - start
    const progress = Math.min(1, elapsed / durationMs)
    const eased = easeOutPow(progress, power)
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
  const velocity = options.velocity ?? PRIZE_FREE_SPIN_VELOCITY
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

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

/** Short click via Web Audio API (no asset files). */
export function playTick(muted: boolean): void {
  if (muted) return
  try {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new Ctx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 880
    gain.gain.value = 0.04
    osc.connect(gain)
    gain.connect(ctx.destination)
    const t = ctx.currentTime
    osc.start(t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.04)
    osc.stop(t + 0.05)
    osc.onended = () => {
      void ctx.close()
    }
  } catch {
    // Ignore audio failures (autoplay policy, etc.)
  }
}

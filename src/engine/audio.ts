let sharedCtx: AudioContext | null = null
let lastTickAt = 0

/** Minimum gap between wheel ticks — prevents audio jank with many sectors. */
const TICK_COOLDOWN_MS = 48

function getSharedAudioContext(): AudioContext | null {
  try {
    if (sharedCtx && sharedCtx.state !== 'closed') {
      if (sharedCtx.state === 'suspended') {
        void sharedCtx.resume()
      }
      return sharedCtx
    }
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    sharedCtx = new Ctx()
    return sharedCtx
  } catch {
    return null
  }
}

/**
 * Short wheel tick. Reuses one AudioContext and rate-limits plays
 * so dense sector crossings stay smooth.
 * @returns whether a tick was actually scheduled
 */
export function playTick(muted: boolean): boolean {
  if (muted) return false
  const now = performance.now()
  if (now - lastTickAt < TICK_COOLDOWN_MS) return false
  lastTickAt = now

  const ctx = getSharedAudioContext()
  if (!ctx) return false
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 880
    gain.gain.value = 0.035
    osc.connect(gain)
    gain.connect(ctx.destination)
    const t = ctx.currentTime
    osc.start(t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.035)
    osc.stop(t + 0.04)
    return true
  } catch {
    return false
  }
}

/** Rising fanfare for special-prize reveal. */
export function playGrandFanfare(muted: boolean): void {
  if (muted) return
  const ctx = getSharedAudioContext()
  if (!ctx) return
  try {
    const t0 = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine'
      osc.frequency.value = freq
      const start = t0 + i * 0.12
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(0.12, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.5)
    })
    const shimmer = ctx.createOscillator()
    const sGain = ctx.createGain()
    shimmer.type = 'sine'
    shimmer.frequency.value = 1318.5
    sGain.gain.setValueAtTime(0.0001, t0 + 0.35)
    sGain.gain.exponentialRampToValueAtTime(0.06, t0 + 0.5)
    sGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4)
    shimmer.connect(sGain)
    sGain.connect(ctx.destination)
    shimmer.start(t0 + 0.35)
    shimmer.stop(t0 + 1.45)
  } catch {
    // ignore
  }
}

import { getAudioSettings, scaleGain } from './audioSettings'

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

function isSilent(): boolean {
  const { muted, volume } = getAudioSettings()
  return muted || volume <= 0
}

/**
 * Short wheel tick. Reuses one AudioContext and rate-limits plays
 * so dense sector crossings stay smooth.
 * @returns whether a tick was actually scheduled
 */
export function playTick(mutedOverride?: boolean): boolean {
  if (mutedOverride === true || isSilent()) return false
  const now = performance.now()
  if (now - lastTickAt < TICK_COOLDOWN_MS) return false
  lastTickAt = now

  const ctx = getSharedAudioContext()
  if (!ctx) return false
  const level = scaleGain(0.035)
  if (level <= 0) return false
  try {
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'square'
    osc.frequency.value = 880
    gain.gain.value = level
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

/** Single low kick / drum hit for suspense beds, routed through `out`. */
function playKickHit(ctx: AudioContext, when: number, out: AudioNode): void {
  const kickLevel = scaleGain(0.22)
  const clickLevel = scaleGain(0.06)
  if (kickLevel <= 0 && clickLevel <= 0) return

  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  osc.type = 'sine'
  osc.frequency.setValueAtTime(140, when)
  osc.frequency.exponentialRampToValueAtTime(45, when + 0.12)
  gain.gain.setValueAtTime(0.0001, when)
  gain.gain.exponentialRampToValueAtTime(Math.max(0.0001, kickLevel), when + 0.008)
  gain.gain.exponentialRampToValueAtTime(0.0001, when + 0.22)
  osc.connect(gain)
  gain.connect(out)
  osc.start(when)
  osc.stop(when + 0.25)

  const click = ctx.createOscillator()
  const cGain = ctx.createGain()
  click.type = 'triangle'
  click.frequency.value = 220
  cGain.gain.setValueAtTime(0.0001, when)
  cGain.gain.exponentialRampToValueAtTime(Math.max(0.0001, clickLevel), when + 0.004)
  cGain.gain.exponentialRampToValueAtTime(0.0001, when + 0.05)
  click.connect(cGain)
  cGain.connect(out)
  click.start(when)
  click.stop(when + 0.06)
}

/**
 * Suspense drum bed for grand-prize spin: starts spacious, accelerates, then eases.
 * Returns a cancel function that instantly mutes remaining hits.
 */
export function startSuspenseDrums(
  durationMs: number,
  mutedOverride?: boolean,
): () => void {
  if (mutedOverride === true || isSilent()) return () => {}
  const ctx = getSharedAudioContext()
  if (!ctx) return () => {}

  const master = ctx.createGain()
  // Base master was tuned to 3 at default volume; scale with slider.
  master.gain.value = scaleGain(3)
  master.connect(ctx.destination)

  const t0 = ctx.currentTime
  const totalSec = Math.max(2, durationMs / 1000)
  const endSec = totalSec * 0.92

  const beats: number[] = []
  let t = 0.05
  let interval = 0.62
  while (t < endSec) {
    beats.push(t)
    const progress = t / endSec
    if (progress < 0.7) {
      interval = Math.max(0.14, interval * 0.9)
    } else {
      interval = Math.min(0.38, interval * 1.08)
    }
    t += interval
  }

  try {
    for (const beat of beats) {
      playKickHit(ctx, t0 + beat, master)
    }
  } catch {
    // ignore schedule failures
  }

  return () => {
    try {
      const now = ctx.currentTime
      master.gain.cancelScheduledValues(now)
      master.gain.setValueAtTime(master.gain.value, now)
      master.gain.linearRampToValueAtTime(0, now + 0.05)
    } catch {
      // ignore
    }
  }
}

/** Rising fanfare for special-prize reveal. */
export function playGrandFanfare(mutedOverride?: boolean): void {
  if (mutedOverride === true || isSilent()) return
  const ctx = getSharedAudioContext()
  if (!ctx) return
  try {
    const t0 = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    const noteLevel = scaleGain(0.12)
    const shimmerLevel = scaleGain(0.06)
    if (noteLevel <= 0) return

    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = i === notes.length - 1 ? 'triangle' : 'sine'
      osc.frequency.value = freq
      const start = t0 + i * 0.12
      gain.gain.setValueAtTime(0.0001, start)
      gain.gain.exponentialRampToValueAtTime(noteLevel, start + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.45)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(start)
      osc.stop(start + 0.5)
    })
    if (shimmerLevel <= 0) return
    const shimmer = ctx.createOscillator()
    const sGain = ctx.createGain()
    shimmer.type = 'sine'
    shimmer.frequency.value = 1318.5
    sGain.gain.setValueAtTime(0.0001, t0 + 0.35)
    sGain.gain.exponentialRampToValueAtTime(shimmerLevel, t0 + 0.5)
    sGain.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.4)
    shimmer.connect(sGain)
    sGain.connect(ctx.destination)
    shimmer.start(t0 + 0.35)
    shimmer.stop(t0 + 1.45)
  } catch {
    // ignore
  }
}

/** Single source of truth for wheel / pointer geometry. */

/** Full circle. */
export const TWO_PI = Math.PI * 2

/**
 * Pointer is fixed at screen-top.
 * Sector angles are measured clockwise from that same top (0 rad).
 * Keep at 0 unless the visual pointer is offset.
 */
export const POINTER_OFFSET = 0

/** Extra full spins before landing (scaled by duration at call sites). */
export const BASE_SPINS = 10

/** Keep landing point away from sector edges (fraction of sector width). */
export const EDGE_PADDING_RATIO = 0.08

export const MIN_SPIN_DURATION_MS = 10000
export const MAX_SPIN_DURATION_MS = 32000
export const DEFAULT_SPIN_DURATION_MS = 20000

/** Longer duration → more full rotations for a convincing slowdown. */
export function spinsForDuration(durationMs: number): number {
  const t = Math.min(
    1,
    Math.max(0, (durationMs - MIN_SPIN_DURATION_MS) / (MAX_SPIN_DURATION_MS - MIN_SPIN_DURATION_MS)),
  )
  return Math.round(20 + t * 8) // 4 … 10
}

export function randomIntInclusive(
  min: number,
  max: number,
  random: () => number = Math.random,
): number {
  const lo = Math.ceil(min)
  const hi = Math.floor(max)
  if (hi < lo) return lo
  return lo + Math.floor(random() * (hi - lo + 1))
}

/** Stronger [0,1) sample for draws (falls back to Math.random). */
export function randomUnit(): number {
  try {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1)
      crypto.getRandomValues(buf)
      return buf[0]! / 0x100000000
    }
  } catch {
    // fall through
  }
  return Math.random()
}

export interface SpinSample {
  extraSpins: number
  durationMs: number
}

/**
 * Per-spin jitter for visual variety (does not affect prize probability).
 * - extraSpins: base from duration ± random offset, min 3
 * - durationMs: base × [0.85, 1.15), clamped to min/max
 */
export function sampleSpinParams(
  baseDurationMs: number,
  random: () => number = Math.random,
): SpinSample {
  const baseSpins = spinsForDuration(baseDurationMs)
  const extraSpins = Math.max(3, baseSpins + randomIntInclusive(-1, 10, random))
  const durationMs = Math.min(
    MAX_SPIN_DURATION_MS,
    Math.max(
      MIN_SPIN_DURATION_MS,
      Math.round(baseDurationMs * (0.85 + random() * 0.3)),
    ),
  )
  return { extraSpins, durationMs }
}

export function normalizeAngle(radians: number): number {
  let a = radians % TWO_PI
  if (a < 0) a += TWO_PI
  return a
}

/**
 * Convert wheel-local clockwise-from-top angle to Canvas arc angle
 * (0 at 3 o'clock, increasing counterclockwise).
 */
export function toCanvasAngle(wheelAngle: number): number {
  return -Math.PI / 2 + wheelAngle
}

/**
 * Local wheel angle currently under the fixed top pointer,
 * given current clockwise rotation of the wheel.
 */
export function localAngleUnderPointer(rotation: number): number {
  return normalizeAngle(-rotation - POINTER_OFFSET)
}

/**
 * Pick a natural landing angle inside a sector, then compute final rotation
 * so that angle ends under the pointer after BASE_SPINS extra turns.
 */
export function computeTargetRotation(
  angleStart: number,
  angleEnd: number,
  currentRotation: number,
  random: () => number = Math.random,
  extraSpins: number = BASE_SPINS,
): { targetLocal: number; finalRotation: number } {
  const span = angleEnd - angleStart
  const pad = span * EDGE_PADDING_RATIO
  const lo = angleStart + pad
  const hi = Math.max(lo, angleEnd - pad)
  const targetLocal = lo + random() * (hi - lo)

  // R ≡ -θ - POINTER_OFFSET (mod 2π): bring targetLocal under the pointer.
  const base = normalizeAngle(-targetLocal - POINTER_OFFSET)
  const currentMod = normalizeAngle(currentRotation)
  let delta = base - currentMod
  if (delta <= 0) delta += TWO_PI

  const finalRotation = currentRotation + delta + Math.max(1, extraSpins) * TWO_PI
  return { targetLocal, finalRotation }
}

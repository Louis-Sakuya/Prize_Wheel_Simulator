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
export const BASE_SPINS = 5

/** Keep landing point away from sector edges (fraction of sector width). */
export const EDGE_PADDING_RATIO = 0.08

export const MIN_SPIN_DURATION_MS = 3000
export const MAX_SPIN_DURATION_MS = 12000
export const DEFAULT_SPIN_DURATION_MS = 10000

/** Longer duration → more full rotations for a convincing slowdown. */
export function spinsForDuration(durationMs: number): number {
  const t = Math.min(
    1,
    Math.max(0, (durationMs - MIN_SPIN_DURATION_MS) / (MAX_SPIN_DURATION_MS - MIN_SPIN_DURATION_MS)),
  )
  return Math.round(4 + t * 6) // 4 … 10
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

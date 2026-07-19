import type { PrizeInput, PrizeItem, ProbabilityMode } from '../types/prize'
import { TWO_PI } from './angles'

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/** Evenly spaced candidate indices for `count` units on a ring of size `n`. */
function idealRingPositions(n: number, count: number, offset: number): number[] {
  const positions: number[] = []
  for (let i = 0; i < count; i++) {
    positions.push((Math.floor((i * n) / count) + offset) % n)
  }
  return positions
}

/**
 * Map ideal targets onto currently empty slots (nearest empty, circular).
 * Returns null only if not enough empty slots remain.
 */
function resolveToEmptySlots(
  slots: Array<PrizeInput | null>,
  targets: number[],
): number[] | null {
  const n = slots.length
  const used = new Set<number>()
  const resolved: number[] = []

  for (const target of targets) {
    let found = -1
    for (let dist = 0; dist < n; dist++) {
      const candidates =
        dist === 0
          ? [target]
          : [(target - dist + n) % n, (target + dist) % n]
      for (const pos of candidates) {
        if (slots[pos] == null && !used.has(pos)) {
          found = pos
          break
        }
      }
      if (found >= 0) break
    }
    if (found < 0) return null
    used.add(found)
    resolved.push(found)
  }
  return resolved
}

/** Count same-source adjacencies on a circular wheel (including wrap-around). */
function countSameAdjacencies(slots: Array<PrizeInput | null>): number {
  const n = slots.length
  if (n < 2) return 0
  let count = 0
  for (let i = 0; i < n; i++) {
    const a = slots[i]
    const b = slots[(i + 1) % n]
    if (a && b && a.id === b.id) count += 1
  }
  return count
}

/**
 * Score a candidate placement: fewer same-id adjacencies and more even gaps win.
 * Higher is better.
 */
function scorePlacement(
  slots: Array<PrizeInput | null>,
  positions: number[],
  sourceId: string,
): number {
  const n = slots.length
  let adj = 0
  const sorted = [...positions].sort((a, b) => a - b)

  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!
    const b = sorted[(i + 1) % sorted.length]!
    const gap = i < sorted.length - 1 ? b - a : b + n - a
    if (gap === 1) adj += 1
  }

  for (const pos of positions) {
    const prev = slots[(pos - 1 + n) % n]
    const next = slots[(pos + 1) % n]
    if (prev?.id === sourceId) adj += 1
    if (next?.id === sourceId) adj += 1
  }

  const gaps: number[] = []
  for (let i = 0; i < sorted.length; i++) {
    const a = sorted[i]!
    const b = sorted[(i + 1) % sorted.length]!
    gaps.push(i < sorted.length - 1 ? b - a : b + n - a)
  }
  const mean = n / sorted.length
  const variance = gaps.reduce((sum, gap) => sum + (gap - mean) ** 2, 0)

  return -adj * 1000 - variance
}

/**
 * Local swaps to further reduce same-prize adjacencies after initial placement.
 */
function improveAdjacencies(slots: PrizeInput[]): void {
  const n = slots.length
  if (n < 3) return

  let improved = true
  while (improved) {
    improved = false
    const baseline = countSameAdjacencies(slots)
    if (baseline === 0) return

    for (let i = 0; i < n; i++) {
      for (let j = i + 1; j < n; j++) {
        if (slots[i]!.id === slots[j]!.id) continue
        const a = slots[i]!
        const b = slots[j]!
        slots[i] = b
        slots[j] = a
        const next = countSameAdjacencies(slots)
        if (next < baseline) {
          improved = true
          break
        }
        slots[i] = a
        slots[j] = b
      }
      if (improved) break
    }
  }
}

/**
 * Split prizes into unit slices and arrange them on a circle so the same
 * prize is spaced as evenly as possible and same-type neighbors are minimized.
 * Example: A×3, B×2, C×1 → A,C,A,B,A,B (0 same-type adjacencies).
 */
function distributeUnits(items: PrizeInput[]): PrizeInput[] {
  const groups = items
    .map((item) => ({
      item,
      count: Math.max(0, Math.round(Number(item.probability) || 0)),
    }))
    .filter((g) => g.count > 0)

  const n = groups.reduce((sum, g) => sum + g.count, 0)
  if (n === 0) return []

  const slots: Array<PrizeInput | null> = Array.from({ length: n }, () => null)

  // Place denser prizes first so rarer ones fill the gaps.
  const ordered = [...groups].sort((a, b) => b.count - a.count)

  for (const group of ordered) {
    const sourceId = group.item.id!
    let bestScore = Number.NEGATIVE_INFINITY
    let bestPositions: number[] | null = null

    for (let offset = 0; offset < n; offset++) {
      const targets = idealRingPositions(n, group.count, offset)
      const resolved = resolveToEmptySlots(slots, targets)
      if (!resolved) continue
      const score = scorePlacement(slots, resolved, sourceId)
      if (score > bestScore) {
        bestScore = score
        bestPositions = resolved
      }
    }

    const positions =
      bestPositions ??
      slots
        .map((slot, index) => (slot == null ? index : -1))
        .filter((index) => index >= 0)
        .slice(0, group.count)

    for (const pos of positions) {
      slots[pos] = group.item
    }
  }

  const filled = slots.map((slot, index) => {
    if (!slot) {
      throw new Error(`distributeUnits: empty slot at ${index}`)
    }
    return slot
  })

  improveAdjacencies(filled)
  return filled
}

/**
 * Normalize weights by mode, then attach cumulative wheel angles [0, 2π).
 * Custom mode: split each prize into unit slices and distribute evenly;
 * same sourceId shares one logical prize (stock / color).
 */
export function preparePrizes(
  items: PrizeInput[],
  mode: ProbabilityMode,
): PrizeItem[] {
  if (items.length === 0) return []

  if (mode === 'equal') {
    const n = items.length
    return items.map((item, index) => {
      const id = item.id ?? createId()
      return {
        id,
        sourceId: id,
        name: item.name,
        probability: Number(item.probability) || 0,
        normalized: 1 / n,
        parentNormalized: 1 / n,
        angleStart: (index / n) * TWO_PI,
        angleEnd: ((index + 1) / n) * TWO_PI,
      }
    })
  }

  // Custom: one equal-sized slice per quantity unit, evenly spaced on the ring
  const withIds = items.map((item) => ({
    ...item,
    id: item.id ?? createId(),
    probability: Math.max(0, Math.round(Number(item.probability) || 0)),
  }))
  const totalUnits = withIds.reduce((s, i) => s + i.probability, 0)
  if (totalUnits <= 0) {
    return preparePrizes(items, 'equal')
  }

  const parentShare = new Map<string, number>()
  for (const item of withIds) {
    parentShare.set(item.id!, item.probability / totalUnits)
  }

  const units = distributeUnits(withIds)
  const slice = 1 / units.length

  return units.map((item, index) => {
    const sourceId = item.id!
    return {
      id: `${sourceId}#${index}`,
      sourceId,
      name: item.name,
      probability: item.probability,
      normalized: slice,
      parentNormalized: parentShare.get(sourceId) ?? slice,
      angleStart: index * slice * TWO_PI,
      angleEnd: (index + 1) * slice * TWO_PI,
    }
  })
}

/**
 * Cumulative interval selection: r ∈ [0, 1) → prize index.
 */
export function selectPrizeIndex(
  prizes: PrizeItem[],
  random: () => number = Math.random,
): number {
  if (prizes.length === 0) return -1
  const r = random()
  let cumulative = 0
  for (let i = 0; i < prizes.length; i++) {
    cumulative += prizes[i]!.normalized
    if (r < cumulative) return i
  }
  return prizes.length - 1
}

export function selectPrize(
  prizes: PrizeItem[],
  random: () => number = Math.random,
): PrizeItem | null {
  const index = selectPrizeIndex(prizes, random)
  return index < 0 ? null : prizes[index]!
}

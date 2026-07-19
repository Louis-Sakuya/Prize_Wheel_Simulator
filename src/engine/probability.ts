import type { PrizeInput, PrizeItem, ProbabilityMode } from '../types/prize'
import { TWO_PI } from './angles'

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

/**
 * Normalize weights by mode, then attach cumulative wheel angles [0, 2π).
 */
export function preparePrizes(
  items: PrizeInput[],
  mode: ProbabilityMode,
): PrizeItem[] {
  if (items.length === 0) return []

  const weights =
    mode === 'equal'
      ? items.map(() => 1)
      : items.map((item) => Math.max(0, Number(item.probability) || 0))

  const sum = weights.reduce((a, b) => a + b, 0)
  const safeWeights = sum <= 0 ? items.map(() => 1) : weights
  const safeSum = safeWeights.reduce((a, b) => a + b, 0)

  let cursor = 0
  return items.map((item, index) => {
    const normalized = safeWeights[index]! / safeSum
    const angleStart = cursor * TWO_PI
    cursor += normalized
    const angleEnd = index === items.length - 1 ? TWO_PI : cursor * TWO_PI

    return {
      id: item.id ?? createId(),
      name: item.name,
      probability: Number(item.probability) || 0,
      normalized,
      angleStart,
      angleEnd,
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

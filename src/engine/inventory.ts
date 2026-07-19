import type { PrizeInput } from '../types/prize'

/** Decrement winner stock by 1; remove entry when quantity hits 0. */
export function consumePrizeStock(
  prizes: PrizeInput[],
  winnerId: string,
): PrizeInput[] {
  return prizes
    .map((p) => {
      if (p.id !== winnerId) return p
      return { ...p, probability: Math.max(0, (Number(p.probability) || 0) - 1) }
    })
    .filter((p) => (Number(p.probability) || 0) > 0)
}

export function totalPrizeStock(prizes: PrizeInput[]): number {
  return prizes.reduce((sum, p) => sum + Math.max(0, Number(p.probability) || 0), 0)
}

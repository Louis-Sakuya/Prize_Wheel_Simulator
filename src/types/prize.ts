export type ProbabilityMode = 'equal' | 'custom'

export interface PrizeItem {
  id: string
  /**
   * Logical prize id for stock / color grouping.
   * When custom weights are split into unit slices, many slices share one sourceId.
   */
  sourceId: string
  name: string
  /** Remaining quantity / weight. */
  probability: number
  /** Normalized share of this sector slice in [0, 1]. */
  normalized: number
  /** Parent prize total share (for history display). */
  parentNormalized: number
  /** Wheel-local angle start (radians, 0 = top, clockwise). */
  angleStart: number
  /** Wheel-local angle end (radians, 0 = top, clockwise). */
  angleEnd: number
}

export interface PrizeInput {
  id?: string
  name: string
  /** Remaining stock count; also used as custom-mode weight. */
  probability: number
}

export interface NameInput {
  id?: string
  name: string
}

export interface Preset {
  presetId: string
  presetName: string
  items: PrizeInput[]
  /** 套用时的概率模式；缺省为 custom（按数量加权） */
  mode?: ProbabilityMode
  /**
   * 抽中后是否扣减库存（减 1，到 0 移除）。
   * true / 缺省：减库存；false：不减，可反复抽到同一奖项。
   */
  consumeStock?: boolean
}

export interface NamePreset {
  presetId: string
  presetName: string
  items: NameInput[]
}

export interface HistoryEntry {
  id: string
  time: number
  prizeId: string
  prizeName: string
  personName: string
  /** Display percent after normalization, e.g. 12.5 */
  probabilityPercent: number
}

export interface PersistedState {
  prizes: PrizeInput[]
  names: NameInput[]
  history: HistoryEntry[]
  probabilityMode: ProbabilityMode
  /** 当前是否在抽中后扣减库存 */
  consumeStock: boolean
  muted: boolean
  spinDurationMs: number
}

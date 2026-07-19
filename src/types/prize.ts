export type ProbabilityMode = 'equal' | 'custom'

export interface PrizeItem {
  id: string
  name: string
  /** Remaining quantity / weight. */
  probability: number
  /** Normalized share in [0, 1] after processing. */
  normalized: number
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
  muted: boolean
  spinDurationMs: number
}

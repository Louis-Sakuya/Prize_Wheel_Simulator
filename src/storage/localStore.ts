import {
  DEFAULT_NAMES,
  DEFAULT_PRIZES,
} from '../data/presets'
import {
  DEFAULT_SPIN_DURATION_MS,
  MAX_SPIN_DURATION_MS,
  MIN_SPIN_DURATION_MS,
} from '../engine/angles'
import type {
  HistoryEntry,
  NameInput,
  PersistedState,
  PrizeInput,
  ProbabilityMode,
} from '../types/prize'

const STORAGE_KEY = 'prize-wheel-simulator-v2'

const DEFAULT_STATE: PersistedState = {
  prizes: DEFAULT_PRIZES.map((item, i) => ({
    ...item,
    id: `default-prize-${i}`,
  })),
  names: DEFAULT_NAMES.map((item, i) => ({
    ...item,
    id: `default-name-${i}`,
  })),
  history: [],
  probabilityMode: 'custom',
  consumeStock: true,
  muted: false,
  spinDurationMs: DEFAULT_SPIN_DURATION_MS,
}

function isPrizeInput(value: unknown): value is PrizeInput {
  if (!value || typeof value !== 'object') return false
  const v = value as PrizeInput
  return typeof v.name === 'string' && typeof v.probability === 'number'
}

function isNameInput(value: unknown): value is NameInput {
  if (!value || typeof value !== 'object') return false
  const v = value as NameInput
  return typeof v.name === 'string'
}

function isHistoryEntry(value: unknown): value is HistoryEntry {
  if (!value || typeof value !== 'object') return false
  const v = value as HistoryEntry
  return (
    typeof v.id === 'string' &&
    typeof v.time === 'number' &&
    typeof v.prizeName === 'string' &&
    typeof v.personName === 'string' &&
    typeof v.probabilityPercent === 'number'
  )
}

function clampDuration(ms: unknown): number {
  const n = typeof ms === 'number' && Number.isFinite(ms) ? ms : DEFAULT_SPIN_DURATION_MS
  return Math.min(MAX_SPIN_DURATION_MS, Math.max(MIN_SPIN_DURATION_MS, Math.round(n)))
}

export function loadState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem('prize-wheel-simulator-v1')
    if (!raw) return structuredClone(DEFAULT_STATE)
    const parsed = JSON.parse(raw) as Partial<PersistedState> & { prizes?: PrizeInput[] }
    const prizes = Array.isArray(parsed.prizes)
      ? parsed.prizes.filter(isPrizeInput).map((p) => ({
          ...p,
          probability: Math.max(1, Math.round(Number(p.probability) || 1)),
        }))
      : DEFAULT_STATE.prizes
    const names = Array.isArray(parsed.names)
      ? parsed.names.filter(isNameInput)
      : DEFAULT_STATE.names
    const history = Array.isArray(parsed.history)
      ? parsed.history
          .map((h) => {
            const entry = h as HistoryEntry & { personName?: string }
            if (!isHistoryEntry({ ...entry, personName: entry.personName ?? '' })) return null
            return {
              ...entry,
              personName: entry.personName || '（未记名）',
            }
          })
          .filter((h): h is HistoryEntry => h !== null)
      : []
    const probabilityMode: ProbabilityMode =
      parsed.probabilityMode === 'equal' || parsed.probabilityMode === 'custom'
        ? parsed.probabilityMode
        : 'custom'
    return {
      prizes: prizes.length > 0 ? prizes : DEFAULT_STATE.prizes,
      names: names.length > 0 ? names : DEFAULT_STATE.names,
      history,
      probabilityMode,
      consumeStock: parsed.consumeStock !== false,
      muted: Boolean(parsed.muted),
      spinDurationMs: clampDuration(parsed.spinDurationMs),
    }
  } catch {
    return structuredClone(DEFAULT_STATE)
  }
}

export function saveState(state: PersistedState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    // Quota / private mode — ignore
  }
}

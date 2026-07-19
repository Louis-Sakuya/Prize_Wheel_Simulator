import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  type ReactNode,
} from 'react'
import { BUILTIN_PRESETS, NAME_PRESETS } from '../data/presets'
import {
  computeTargetRotation,
  DEFAULT_SPIN_DURATION_MS,
  localAngleUnderPointer,
  MAX_SPIN_DURATION_MS,
  MIN_SPIN_DURATION_MS,
  normalizeAngle,
  randomIntInclusive,
  randomUnit,
  sampleSpinParams,
} from '../engine/angles'
import { consumePrizeStock, totalPrizeStock } from '../engine/inventory'
import { preparePrizes, selectPrizeIndex } from '../engine/probability'
import { playTick } from '../engine/audio'
import {
  PRIZE_FREE_SPIN_VELOCITY,
  startDecelerateSpin,
  startFreeSpin,
  startSpin,
} from '../engine/spin'
import { loadState, saveState } from '../storage/localStore'
import type {
  HistoryEntry,
  NameInput,
  PrizeInput,
  PrizeItem,
  ProbabilityMode,
} from '../types/prize'

interface WheelState {
  prizeInputs: PrizeInput[]
  nameInputs: NameInput[]
  probabilityMode: ProbabilityMode
  /** 抽中后是否扣减库存 */
  consumeStock: boolean
  history: HistoryEntry[]
  muted: boolean
  spinDurationMs: number
  pendingPerson: NameInput | null
  prizeSpinning: boolean
  /** Prize wheel is in free-spin awaiting manual stop. */
  prizeFreeSpinning: boolean
  nameSpinning: boolean
  prizeRotation: number
  nameRotation: number
  prizePointerNudge: number
  namePointerNudge: number
  lastWinner: PrizeItem | null
  lastPersonName: string | null
  showWinModal: boolean
  showNameModal: boolean
  /** Debug: allow drawing another name while pendingPerson is set. */
  debugAllowNameRedraw: boolean
}

type Action =
  | { type: 'SET_MODE'; mode: ProbabilityMode }
  | { type: 'ADD_PRIZE'; name: string; quantity: number }
  | { type: 'UPDATE_PRIZE'; id: string; name: string; quantity: number }
  | { type: 'REMOVE_PRIZE'; id: string }
  | { type: 'APPLY_PRESET'; presetId: string }
  | { type: 'ADD_NAME'; name: string }
  | { type: 'UPDATE_NAME'; id: string; name: string }
  | { type: 'REMOVE_NAME'; id: string }
  | { type: 'APPLY_NAME_PRESET'; presetId: string }
  | { type: 'SET_MUTED'; muted: boolean }
  | { type: 'SET_SPIN_DURATION'; ms: number }
  | { type: 'SET_PRIZE_SPINNING'; spinning: boolean; free?: boolean }
  | { type: 'SET_NAME_SPINNING'; spinning: boolean }
  | { type: 'SET_PRIZE_ROTATION'; rotation: number }
  | { type: 'SET_NAME_ROTATION'; rotation: number }
  | { type: 'SET_PRIZE_POINTER_NUDGE'; nudge: number }
  | { type: 'SET_NAME_POINTER_NUDGE'; nudge: number }
  | { type: 'NAME_SPIN_DONE'; person: NameInput; remaining: NameInput[] }
  | {
      type: 'PRIZE_SPIN_DONE'
      winner: PrizeItem
      personName: string
      nextPrizes: PrizeInput[]
      historyEntry: HistoryEntry
    }
  | { type: 'CLEAR_PENDING_PERSON' }
  | { type: 'CLOSE_MODAL' }
  | { type: 'CLOSE_NAME_MODAL' }
  | { type: 'CLEAR_HISTORY' }
  | { type: 'SET_DEBUG_ALLOW_NAME_REDRAW'; enabled: boolean }

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `id-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function anySpinning(state: WheelState): boolean {
  return state.prizeSpinning || state.nameSpinning
}

function reducer(state: WheelState, action: Action): WheelState {
  switch (action.type) {
    case 'SET_MODE':
      if (anySpinning(state)) return state
      return { ...state, probabilityMode: action.mode }
    case 'ADD_PRIZE': {
      if (anySpinning(state)) return state
      const next: PrizeInput = {
        id: createId(),
        name: action.name.trim() || '未命名奖品',
        probability: Math.max(1, Math.round(action.quantity)),
      }
      return { ...state, prizeInputs: [...state.prizeInputs, next] }
    }
    case 'UPDATE_PRIZE': {
      if (anySpinning(state)) return state
      return {
        ...state,
        prizeInputs: state.prizeInputs.map((p) =>
          p.id === action.id
            ? {
                ...p,
                name: action.name.trim() || p.name,
                probability: Math.max(1, Math.round(action.quantity)),
              }
            : p,
        ),
      }
    }
    case 'REMOVE_PRIZE': {
      if (anySpinning(state)) return state
      return {
        ...state,
        prizeInputs: state.prizeInputs.filter((p) => p.id !== action.id),
      }
    }
    case 'APPLY_PRESET': {
      if (anySpinning(state)) return state
      const preset = BUILTIN_PRESETS.find((p) => p.presetId === action.presetId)
      if (!preset) return state
      return {
        ...state,
        prizeInputs: preset.items.map((item) => ({
          ...item,
          id: createId(),
          probability: Math.max(1, Math.round(item.probability)),
        })),
        // 预设可声明 mode；未声明则默认按数量加权
        probabilityMode: preset.mode ?? 'custom',
        // 缺省扣减库存；consumeStock: false 表示抽中不减
        consumeStock: preset.consumeStock !== false,
      }
    }
    case 'ADD_NAME': {
      if (anySpinning(state)) return state
      const next: NameInput = {
        id: createId(),
        name: action.name.trim() || '未命名',
      }
      return { ...state, nameInputs: [...state.nameInputs, next] }
    }
    case 'UPDATE_NAME': {
      if (anySpinning(state)) return state
      return {
        ...state,
        nameInputs: state.nameInputs.map((n) =>
          n.id === action.id ? { ...n, name: action.name.trim() || n.name } : n,
        ),
      }
    }
    case 'REMOVE_NAME': {
      if (anySpinning(state)) return state
      return {
        ...state,
        nameInputs: state.nameInputs.filter((n) => n.id !== action.id),
        pendingPerson:
          state.pendingPerson?.id === action.id ? null : state.pendingPerson,
      }
    }
    case 'APPLY_NAME_PRESET': {
      if (anySpinning(state)) return state
      const preset = NAME_PRESETS.find((p) => p.presetId === action.presetId)
      if (!preset) return state
      return {
        ...state,
        nameInputs: preset.items.map((item) => ({
          ...item,
          id: createId(),
        })),
        pendingPerson: null,
      }
    }
    case 'SET_MUTED':
      return { ...state, muted: action.muted }
    case 'SET_SPIN_DURATION':
      return {
        ...state,
        spinDurationMs: Math.min(
          MAX_SPIN_DURATION_MS,
          Math.max(MIN_SPIN_DURATION_MS, action.ms),
        ),
      }
    case 'SET_PRIZE_SPINNING':
      return {
        ...state,
        prizeSpinning: action.spinning,
        prizeFreeSpinning: action.spinning ? Boolean(action.free) : false,
      }
    case 'SET_NAME_SPINNING':
      return { ...state, nameSpinning: action.spinning }
    case 'SET_PRIZE_ROTATION':
      return { ...state, prizeRotation: action.rotation }
    case 'SET_NAME_ROTATION':
      return { ...state, nameRotation: action.rotation }
    case 'SET_PRIZE_POINTER_NUDGE':
      return { ...state, prizePointerNudge: action.nudge }
    case 'SET_NAME_POINTER_NUDGE':
      return { ...state, namePointerNudge: action.nudge }
    case 'NAME_SPIN_DONE':
      return {
        ...state,
        nameSpinning: false,
        nameInputs: action.remaining,
        pendingPerson: action.person,
        showNameModal: true,
        namePointerNudge: 0,
      }
    case 'PRIZE_SPIN_DONE':
      return {
        ...state,
        prizeSpinning: false,
        prizeFreeSpinning: false,
        prizeInputs: action.nextPrizes,
        pendingPerson: null,
        lastWinner: action.winner,
        lastPersonName: action.personName,
        showWinModal: true,
        showNameModal: false,
        history: [action.historyEntry, ...state.history].slice(0, 100),
        prizePointerNudge: 0,
      }
    case 'CLEAR_PENDING_PERSON':
      return { ...state, pendingPerson: null }
    case 'CLOSE_MODAL':
      return { ...state, showWinModal: false }
    case 'CLOSE_NAME_MODAL':
      return { ...state, showNameModal: false }
    case 'CLEAR_HISTORY':
      return { ...state, history: [] }
    case 'SET_DEBUG_ALLOW_NAME_REDRAW':
      return { ...state, debugAllowNameRedraw: action.enabled }
    default:
      return state
  }
}

interface WheelContextValue {
  state: WheelState
  prizes: PrizeItem[]
  nameSectors: PrizeItem[]
  totalStock: number
  canSpinPrize: boolean
  canStopPrize: boolean
  canSpinName: boolean
  addPrize: (name: string, quantity: number) => void
  updatePrize: (id: string, name: string, quantity: number) => void
  removePrize: (id: string) => void
  setMode: (mode: ProbabilityMode) => void
  applyPreset: (presetId: string) => void
  addName: (name: string) => void
  updateName: (id: string, name: string) => void
  removeName: (id: string) => void
  applyNamePreset: (presetId: string) => void
  setMuted: (muted: boolean) => void
  setSpinDuration: (ms: number) => void
  setDebugAllowNameRedraw: (enabled: boolean) => void
  /** Start free-spin (awaiting manual stop). */
  spinPrize: () => void
  /** Manual stop → decelerate + random extra spins + fair pick. */
  stopPrize: () => void
  spinName: () => void
  closeModal: () => void
  closeNameModal: () => void
  clearHistory: () => void
}

const WheelContext = createContext<WheelContextValue | null>(null)

function createInitialState(): WheelState {
  const saved = loadState()
  return {
    prizeInputs: saved.prizes,
    nameInputs: saved.names,
    probabilityMode: saved.probabilityMode,
    consumeStock: saved.consumeStock !== false,
    history: saved.history,
    muted: saved.muted,
    spinDurationMs: saved.spinDurationMs ?? DEFAULT_SPIN_DURATION_MS,
    pendingPerson: null,
    prizeSpinning: false,
    prizeFreeSpinning: false,
    nameSpinning: false,
    prizeRotation: 0,
    nameRotation: 0,
    prizePointerNudge: 0,
    namePointerNudge: 0,
    lastWinner: null,
    lastPersonName: null,
    showWinModal: false,
    showNameModal: false,
    debugAllowNameRedraw: false,
  }
}

function findSectorIndex(list: PrizeItem[], local: number): number {
  if (list.length === 0) return -1
  for (let i = 0; i < list.length; i++) {
    if (local >= list[i]!.angleStart && local < list[i]!.angleEnd) return i
  }
  return list.length - 1
}

export function WheelProvider({ children }: { children: ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, createInitialState)
  const cancelPrizeRef = useRef<(() => void) | null>(null)
  const cancelNameRef = useRef<(() => void) | null>(null)
  const lastPrizeBoundaryRef = useRef(-1)
  const lastNameBoundaryRef = useRef(-1)
  const mutedRef = useRef(state.muted)
  const prizeRotationRef = useRef(state.prizeRotation)
  const nameRotationRef = useRef(state.nameRotation)
  const durationRef = useRef(state.spinDurationMs)
  const pendingRef = useRef(state.pendingPerson)
  const consumeStockRef = useRef(state.consumeStock)

  useEffect(() => {
    mutedRef.current = state.muted
  }, [state.muted])
  useEffect(() => {
    prizeRotationRef.current = state.prizeRotation
  }, [state.prizeRotation])
  useEffect(() => {
    nameRotationRef.current = state.nameRotation
  }, [state.nameRotation])
  useEffect(() => {
    durationRef.current = state.spinDurationMs
  }, [state.spinDurationMs])
  useEffect(() => {
    pendingRef.current = state.pendingPerson
  }, [state.pendingPerson])
  useEffect(() => {
    consumeStockRef.current = state.consumeStock
  }, [state.consumeStock])

  useEffect(() => {
    saveState({
      prizes: state.prizeInputs,
      names: state.nameInputs,
      history: state.history,
      probabilityMode: state.probabilityMode,
      consumeStock: state.consumeStock,
      muted: state.muted,
      spinDurationMs: state.spinDurationMs,
    })
  }, [
    state.prizeInputs,
    state.nameInputs,
    state.history,
    state.probabilityMode,
    state.consumeStock,
    state.muted,
    state.spinDurationMs,
  ])

  const prizes = useMemo(
    () => preparePrizes(state.prizeInputs, state.probabilityMode),
    [state.prizeInputs, state.probabilityMode],
  )

  const nameSectors = useMemo(
    () =>
      preparePrizes(
        state.nameInputs.map((n) => ({
          id: n.id,
          name: n.name,
          probability: 1,
        })),
        'equal',
      ),
    [state.nameInputs],
  )

  const prizesRef = useRef(prizes)
  const namesRef = useRef(nameSectors)
  const nameInputsRef = useRef(state.nameInputs)
  const prizeInputsRef = useRef(state.prizeInputs)

  useEffect(() => {
    prizesRef.current = prizes
  }, [prizes])
  useEffect(() => {
    namesRef.current = nameSectors
  }, [nameSectors])
  useEffect(() => {
    nameInputsRef.current = state.nameInputs
  }, [state.nameInputs])
  useEffect(() => {
    prizeInputsRef.current = state.prizeInputs
  }, [state.prizeInputs])

  const totalStock = useMemo(
    () => totalPrizeStock(state.prizeInputs),
    [state.prizeInputs],
  )

  const busy = state.prizeSpinning || state.nameSpinning
  const canSpinName =
    state.nameInputs.length >= 1 &&
    !busy &&
    (!state.pendingPerson || state.debugAllowNameRedraw)
  const canSpinPrize =
    prizes.length >= 1 &&
    totalStock >= 1 &&
    !!state.pendingPerson &&
    !busy
  const canStopPrize = state.prizeFreeSpinning

  const spinName = useCallback(() => {
    const sectors = namesRef.current
    const inputs = nameInputsRef.current
    if (sectors.length < 1 || state.prizeSpinning || state.nameSpinning) return
    if (pendingRef.current && !state.debugAllowNameRedraw) return

    const index = selectPrizeIndex(sectors)
    const winnerSector = sectors[index]
    if (!winnerSector) return
    const person = inputs.find((n) => n.id === winnerSector.id)
    if (!person?.id) return

    const { extraSpins, durationMs } = sampleSpinParams(durationRef.current)
    const { finalRotation } = computeTargetRotation(
      winnerSector.angleStart,
      winnerSector.angleEnd,
      nameRotationRef.current,
      Math.random,
      extraSpins,
    )

    dispatch({ type: 'SET_NAME_SPINNING', spinning: true })
    lastNameBoundaryRef.current = -1
    cancelNameRef.current?.()

    cancelNameRef.current = startSpin({
      from: nameRotationRef.current,
      to: finalRotation,
      durationMs,
      onUpdate: (rotation) => {
        dispatch({ type: 'SET_NAME_ROTATION', rotation })
        const local = localAngleUnderPointer(rotation)
        const boundaryIndex = findSectorIndex(namesRef.current, local)
        if (
          lastNameBoundaryRef.current !== -1 &&
          lastNameBoundaryRef.current !== boundaryIndex
        ) {
          if (playTick()) {
            dispatch({ type: 'SET_NAME_POINTER_NUDGE', nudge: 10 })
            window.setTimeout(() => {
              dispatch({ type: 'SET_NAME_POINTER_NUDGE', nudge: 0 })
            }, 60)
          }
        }
        lastNameBoundaryRef.current = boundaryIndex
      },
      onComplete: (rotation) => {
        dispatch({ type: 'SET_NAME_ROTATION', rotation: normalizeAngle(rotation) })
        const remaining = nameInputsRef.current.filter((n) => n.id !== person.id)
        dispatch({ type: 'NAME_SPIN_DONE', person, remaining })
        cancelNameRef.current = null
      },
    })
  }, [state.prizeSpinning, state.nameSpinning, state.debugAllowNameRedraw])

  /** Start continuous free-spin; wait for stopPrize(). */
  const spinPrize = useCallback(() => {
    const currentPrizes = prizesRef.current
    const person = pendingRef.current
    if (
      currentPrizes.length < 1 ||
      !person ||
      state.prizeSpinning ||
      state.nameSpinning
    ) {
      return
    }

    dispatch({ type: 'SET_PRIZE_SPINNING', spinning: true, free: true })
    lastPrizeBoundaryRef.current = -1
    cancelPrizeRef.current?.()

    cancelPrizeRef.current = startFreeSpin({
      from: prizeRotationRef.current,
      velocity: PRIZE_FREE_SPIN_VELOCITY,
      onUpdate: (rotation) => {
        dispatch({ type: 'SET_PRIZE_ROTATION', rotation })
        const local = localAngleUnderPointer(rotation)
        const boundaryIndex = findSectorIndex(prizesRef.current, local)
        if (
          lastPrizeBoundaryRef.current !== -1 &&
          lastPrizeBoundaryRef.current !== boundaryIndex
        ) {
          if (playTick()) {
            dispatch({ type: 'SET_PRIZE_POINTER_NUDGE', nudge: 10 })
            window.setTimeout(() => {
              dispatch({ type: 'SET_PRIZE_POINTER_NUDGE', nudge: 0 })
            }, 60)
          }
        }
        lastPrizeBoundaryRef.current = boundaryIndex
      },
    })
  }, [state.prizeSpinning, state.nameSpinning])

  /** Manual stop: fair pick + decelerate with extra random spins. */
  const stopPrize = useCallback(() => {
    if (!state.prizeFreeSpinning) return
    const currentPrizes = prizesRef.current
    const person = pendingRef.current
    if (currentPrizes.length < 1 || !person) return

    cancelPrizeRef.current?.()
    cancelPrizeRef.current = null

    const index = selectPrizeIndex(currentPrizes, randomUnit)
    const winner = currentPrizes[index]
    if (!winner) return

    // Extra revolutions after stop; duration is derived so start speed
    // matches free-spin (no sudden acceleration).
    const extraSpins = randomIntInclusive(5, 9, randomUnit)

    const { finalRotation } = computeTargetRotation(
      winner.angleStart,
      winner.angleEnd,
      prizeRotationRef.current,
      randomUnit,
      extraSpins,
    )

    // Leave prizeSpinning true, exit free-spin phase
    dispatch({ type: 'SET_PRIZE_SPINNING', spinning: true, free: false })
    lastPrizeBoundaryRef.current = -1

    cancelPrizeRef.current = startDecelerateSpin({
      from: prizeRotationRef.current,
      to: finalRotation,
      initialVelocity: PRIZE_FREE_SPIN_VELOCITY,
      power: 5,
      onUpdate: (rotation) => {
        dispatch({ type: 'SET_PRIZE_ROTATION', rotation })
        const local = localAngleUnderPointer(rotation)
        const boundaryIndex = findSectorIndex(prizesRef.current, local)
        if (
          lastPrizeBoundaryRef.current !== -1 &&
          lastPrizeBoundaryRef.current !== boundaryIndex
        ) {
          if (playTick()) {
            dispatch({ type: 'SET_PRIZE_POINTER_NUDGE', nudge: 10 })
            window.setTimeout(() => {
              dispatch({ type: 'SET_PRIZE_POINTER_NUDGE', nudge: 0 })
            }, 60)
          }
        }
        lastPrizeBoundaryRef.current = boundaryIndex
      },
      onComplete: (rotation) => {
        dispatch({ type: 'SET_PRIZE_ROTATION', rotation: normalizeAngle(rotation) })
        const stockId = winner.sourceId || winner.id
        const nextPrizes = consumeStockRef.current
          ? consumePrizeStock(prizeInputsRef.current, stockId)
          : prizeInputsRef.current
        const share = winner.parentNormalized ?? winner.normalized
        const entry: HistoryEntry = {
          id: createId(),
          time: Date.now(),
          prizeId: stockId,
          prizeName: winner.name,
          personName: person.name,
          probabilityPercent: Math.round(share * 1000) / 10,
        }
        dispatch({
          type: 'PRIZE_SPIN_DONE',
          winner,
          personName: person.name,
          nextPrizes,
          historyEntry: entry,
        })
        cancelPrizeRef.current = null
      },
    })
  }, [state.prizeFreeSpinning])

  useEffect(() => {
    return () => {
      cancelPrizeRef.current?.()
      cancelNameRef.current?.()
    }
  }, [])

  const value = useMemo<WheelContextValue>(
    () => ({
      state,
      prizes,
      nameSectors,
      totalStock,
      canSpinPrize,
      canStopPrize,
      canSpinName,
      addPrize: (name, quantity) =>
        dispatch({ type: 'ADD_PRIZE', name, quantity }),
      updatePrize: (id, name, quantity) =>
        dispatch({ type: 'UPDATE_PRIZE', id, name, quantity }),
      removePrize: (id) => dispatch({ type: 'REMOVE_PRIZE', id }),
      setMode: (mode) => dispatch({ type: 'SET_MODE', mode }),
      applyPreset: (presetId) => dispatch({ type: 'APPLY_PRESET', presetId }),
      addName: (name) => dispatch({ type: 'ADD_NAME', name }),
      updateName: (id, name) => dispatch({ type: 'UPDATE_NAME', id, name }),
      removeName: (id) => dispatch({ type: 'REMOVE_NAME', id }),
      applyNamePreset: (presetId) =>
        dispatch({ type: 'APPLY_NAME_PRESET', presetId }),
      setMuted: (muted) => dispatch({ type: 'SET_MUTED', muted }),
      setSpinDuration: (ms) => dispatch({ type: 'SET_SPIN_DURATION', ms }),
      setDebugAllowNameRedraw: (enabled) =>
        dispatch({ type: 'SET_DEBUG_ALLOW_NAME_REDRAW', enabled }),
      spinPrize,
      stopPrize,
      spinName,
      closeModal: () => dispatch({ type: 'CLOSE_MODAL' }),
      closeNameModal: () => dispatch({ type: 'CLOSE_NAME_MODAL' }),
      clearHistory: () => dispatch({ type: 'CLEAR_HISTORY' }),
    }),
    [
      state,
      prizes,
      nameSectors,
      totalStock,
      canSpinPrize,
      canStopPrize,
      canSpinName,
      spinPrize,
      stopPrize,
      spinName,
    ],
  )

  return <WheelContext.Provider value={value}>{children}</WheelContext.Provider>
}

export function useWheel(): WheelContextValue {
  const ctx = useContext(WheelContext)
  if (!ctx) throw new Error('useWheel must be used within WheelProvider')
  return ctx
}

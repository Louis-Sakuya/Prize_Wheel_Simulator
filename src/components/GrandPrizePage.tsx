import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import { NAME_PRESETS } from '../data/presets'
import {
  computeTargetRotation,
  localAngleUnderPointer,
  normalizeAngle,
  randomIntInclusive,
  randomUnit,
  sampleSpinParams,
  TWO_PI,
} from '../engine/angles'
import { playTick, startSuspenseDrums } from '../engine/audio'
import { preparePrizes, selectPrizeIndex } from '../engine/probability'
import { startSpin } from '../engine/spin'
import type { NameInput } from '../types/prize'
import { CollapsibleSettings } from './CollapsibleSettings'
import { GrandPrizeModal } from './GrandPrizeModal'
import { NAME_COLORS, WheelView } from './WheelCanvas'

const STORAGE_KEY = 'prize-wheel-grand-names-v1'

function createId(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) {
    return crypto.randomUUID()
  }
  return `g-${Date.now()}-${Math.random().toString(36).slice(2, 9)}`
}

function loadNames(): NameInput[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      return NAME_PRESETS[0]!.items.map((item) => ({
        ...item,
        id: createId(),
      }))
    }
    const parsed = JSON.parse(raw) as NameInput[]
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return NAME_PRESETS[0]!.items.map((item) => ({
        ...item,
        id: createId(),
      }))
    }
    return parsed
      .filter((n) => n && typeof n.name === 'string')
      .map((n) => ({ id: n.id || createId(), name: n.name }))
  } catch {
    return NAME_PRESETS[0]!.items.map((item) => ({
      ...item,
      id: createId(),
    }))
  }
}

interface GrandPrizePageProps {
  onBack: () => void
}

function randomWheelAngle(): number {
  return randomUnit() * TWO_PI
}

export function GrandPrizePage({ onBack }: GrandPrizePageProps) {
  const [names, setNames] = useState<NameInput[]>(loadNames)
  // 随机初始角，避免每次进入都从同一位置开始
  const [rotation, setRotation] = useState(randomWheelAngle)
  const [pointerNudge, setPointerNudge] = useState(0)
  const [spinning, setSpinning] = useState(false)
  const [muted, setMuted] = useState(false)
  const [winnerName, setWinnerName] = useState<string | null>(null)
  const [addValue, setAddValue] = useState('')

  const cancelRef = useRef<(() => void) | null>(null)
  const stopDrumsRef = useRef<(() => void) | null>(null)
  const rotationRef = useRef(0)
  const lastBoundaryRef = useRef(-1)
  const namesRef = useRef(names)
  const mutedRef = useRef(muted)

  useEffect(() => {
    rotationRef.current = rotation
  }, [rotation])
  useEffect(() => {
    namesRef.current = names
  }, [names])
  useEffect(() => {
    mutedRef.current = muted
  }, [muted])

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(names))
    } catch {
      // ignore
    }
  }, [names])

  useEffect(() => {
    return () => {
      cancelRef.current?.()
      stopDrumsRef.current?.()
    }
  }, [])

  const sectors = useMemo(
    () =>
      preparePrizes(
        names.map((n) => ({ id: n.id, name: n.name, probability: 1 })),
        'equal',
      ),
    [names],
  )
  const sectorsRef = useRef(sectors)
  useEffect(() => {
    sectorsRef.current = sectors
  }, [sectors])

  const canSpin = names.length >= 1 && !spinning

  const spin = useCallback(() => {
    const list = sectorsRef.current
    if (list.length < 1 || spinning) return

    // 先按平分概率锁定得主（与初始角度无关，每人机会均等）
    const index = selectPrizeIndex(list, randomUnit)
    const sector = list[index]
    if (!sector) return

    const sampled = sampleSpinParams(8000, randomUnit)
    // 固定多转 10 圈 + 按名单人数再随机 0..(n-1) 圈，路径充分打散
    const rosterBonus = randomIntInclusive(0, Math.max(0, list.length - 1), randomUnit)
    const pathJitter = randomIntInclusive(0, 5, randomUnit)
    const extraSpins = sampled.extraSpins + 10 + rosterBonus + pathJitter
    const durationMs = Math.min(18000, sampled.durationMs + 4500 + rosterBonus * 180)

    const { finalRotation } = computeTargetRotation(
      sector.angleStart,
      sector.angleEnd,
      rotationRef.current,
      randomUnit,
      extraSpins,
    )

    setSpinning(true)
    lastBoundaryRef.current = -1
    cancelRef.current?.()
    stopDrumsRef.current?.()
    stopDrumsRef.current = startSuspenseDrums(durationMs, mutedRef.current)

    cancelRef.current = startSpin({
      from: rotationRef.current,
      to: finalRotation,
      durationMs,
      onUpdate: (r) => {
        setRotation(r)
        const local = localAngleUnderPointer(r)
        const current = sectorsRef.current
        let boundary = current.length - 1
        for (let i = 0; i < current.length; i++) {
          if (local >= current[i]!.angleStart && local < current[i]!.angleEnd) {
            boundary = i
            break
          }
        }
        if (lastBoundaryRef.current !== -1 && lastBoundaryRef.current !== boundary) {
          if (playTick(mutedRef.current)) {
            setPointerNudge(10)
            window.setTimeout(() => setPointerNudge(0), 60)
          }
        }
        lastBoundaryRef.current = boundary
      },
      onComplete: (r) => {
        stopDrumsRef.current?.()
        stopDrumsRef.current = null
        setRotation(normalizeAngle(r))
        setSpinning(false)
        // 不减员：名单保持不变
        setWinnerName(sector.name)
        cancelRef.current = null
      },
    })
  }, [spinning])

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    if (!addValue.trim() || spinning) return
    setNames((prev) => [...prev, { id: createId(), name: addValue.trim() }])
    setAddValue('')
  }

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1100px] flex-col px-3 py-4 sm:px-6 sm:py-6">
      <header className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.3em] sm:text-xs"
            style={{ color: '#e8a23a' }}
          >
            Exclusive Draw
          </p>
          <h1 className="brand mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            特等奖专场
          </h1>
          <p className="mt-1 text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
            平分概率 · 抽中不减员 · 可反复抽取
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setMuted((m) => !m)}
            className="rounded-xl px-3 py-2 text-sm font-semibold"
            style={{ background: 'var(--bg-elevated)' }}
          >
            {muted ? '音效：关' : '音效：开'}
          </button>
          <button
            type="button"
            onClick={onBack}
            disabled={spinning}
            className="rounded-xl px-4 py-2 text-sm font-bold text-[#1a1210]"
            style={{ background: 'var(--accent)' }}
          >
            返回主界面
          </button>
        </div>
      </header>

      <main
        className="flex flex-1 flex-col rounded-3xl p-5 sm:p-8"
        style={{
          background:
            'linear-gradient(180deg, rgba(58,42,18,0.9), rgba(26,18,16,0.85))',
          border: '1px solid rgba(240, 215, 168, 0.28)',
          boxShadow: '0 0 48px rgba(232, 162, 58, 0.12)',
        }}
      >
        <div className="mx-auto flex w-full max-w-xl flex-1 flex-col gap-4">
          <div className="flex min-h-0 flex-1 flex-col justify-center">
            <WheelView
              items={sectors}
              rotation={rotation}
              pointerNudge={pointerNudge}
              maxSize={620}
              colors={NAME_COLORS}
            />
          </div>

          <button
            type="button"
            onClick={spin}
            disabled={!canSpin}
            className="w-full rounded-2xl px-4 py-4 text-xl font-extrabold tracking-wide text-[#1a1210] transition hover:brightness-110 active:scale-[0.98] disabled:active:scale-100"
            style={{
              background: 'linear-gradient(135deg, #f0d7a8, #e8a23a, #c9a227)',
              boxShadow: '0 10px 32px rgba(232, 162, 58, 0.35)',
            }}
          >
            {spinning ? '揭晓中…' : '抽取特等奖得主'}
          </button>

          <p className="text-center text-xs" style={{ color: 'var(--text-muted)' }}>
            当前名单 {names.length} 人
          </p>

          <CollapsibleSettings title="名单设置">
            <div>
              <label className="mb-2 block text-sm font-semibold">人名预设</label>
              <div className="flex flex-wrap gap-2">
                {NAME_PRESETS.map((preset) => (
                  <button
                    key={preset.presetId}
                    type="button"
                    disabled={spinning}
                    onClick={() => {
                      setNames(
                        preset.items.map((item) => ({
                          ...item,
                          id: createId(),
                        })),
                      )
                      // 换名单时打乱轮盘起点，避免视觉上总从同一扇区开始
                      const angle = randomWheelAngle()
                      setRotation(angle)
                      rotationRef.current = angle
                    }}
                    className="rounded-lg px-3 py-1.5 text-sm font-medium transition hover:brightness-110"
                    style={{ background: 'var(--bg-panel)' }}
                  >
                    {preset.presetName}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={onAdd} className="flex gap-2">
              <input
                value={addValue}
                onChange={(e) => setAddValue(e.target.value)}
                disabled={spinning}
                placeholder="添加人名"
                className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#1a1210]/60 px-3 py-2 text-sm outline-none ring-amber-400/40 focus:ring-2"
              />
              <button
                type="submit"
                disabled={spinning || !addValue.trim()}
                className="rounded-lg px-3 py-2 text-sm font-bold text-[#1a1210]"
                style={{ background: 'var(--accent)' }}
              >
                添加
              </button>
            </form>

            <ul className="flex max-h-52 flex-col gap-1.5 overflow-y-auto pr-1">
              {names.map((person) => (
                <li
                  key={person.id}
                  className="flex items-center gap-2 rounded-lg px-2 py-1.5"
                  style={{ background: 'var(--bg-panel)' }}
                >
                  <input
                    value={person.name}
                    disabled={spinning}
                    onChange={(e) =>
                      setNames((prev) =>
                        prev.map((n) =>
                          n.id === person.id ? { ...n, name: e.target.value } : n,
                        ),
                      )
                    }
                    className="min-w-0 flex-1 rounded border border-white/10 bg-[#1a1210]/50 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                  />
                  <button
                    type="button"
                    disabled={spinning || names.length <= 1}
                    onClick={() =>
                      setNames((prev) => prev.filter((n) => n.id !== person.id))
                    }
                    className="rounded px-2 py-1 text-xs font-semibold text-red-200 hover:bg-red-500/20"
                  >
                    删除
                  </button>
                </li>
              ))}
            </ul>
          </CollapsibleSettings>
        </div>
      </main>

      {winnerName && (
        <GrandPrizeModal
          name={winnerName}
          muted={muted}
          onClose={() => setWinnerName(null)}
        />
      )}
    </div>
  )
}

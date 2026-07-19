import { useState, type FormEvent } from 'react'
import { BUILTIN_PRESETS } from '../data/presets'
import { useWheel } from '../state/WheelContext'
import { AudioSettingsButton } from './AudioSettingsButton'
import { CollapsibleSettings } from './CollapsibleSettings'
import { DEFAULT_COLORS, WheelView } from './WheelCanvas'

export function ControlPanel() {
  const {
    state,
    prizes,
    totalStock,
    canSpinPrize,
    canStopPrize,
    addPrize,
    updatePrize,
    removePrize,
    setMode,
    applyPreset,
    spinPrize,
    stopPrize,
  } = useWheel()

  const [name, setName] = useState('')
  const [quantity, setQuantity] = useState(1)
  const busy = state.prizeSpinning || state.nameSpinning
  const decelerating = state.prizeSpinning && !state.prizeFreeSpinning

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addPrize(name, quantity)
    setName('')
    setQuantity(1)
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">奖品轮盘</h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            {state.consumeStock
              ? '抽中减库存 · 到 0 移除'
              : '抽中不减库存 · 可重复中奖'}
          </p>
        </div>
        <p className="shrink-0 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          {state.consumeStock ? (
            <>
              库存{' '}
              <span className="font-bold" style={{ color: 'var(--accent)' }}>
                {totalStock}
              </span>
            </>
          ) : (
            <span className="font-semibold" style={{ color: '#5ba8d8' }}>
              不减库存
            </span>
          )}
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
        <WheelView
          items={prizes}
          rotation={state.prizeRotation}
          pointerNudge={state.prizePointerNudge}
          maxSize={400}
          colors={DEFAULT_COLORS}
          showQuantity={
            state.consumeStock && state.probabilityMode === 'equal'
          }
        />
      </div>

      {state.prizeInputs.length > 0 &&
        (state.consumeStock || state.probabilityMode === 'custom') && (
        <div
          className="flex flex-wrap gap-1.5 rounded-xl px-2.5 py-2"
          style={{ background: 'rgba(26, 18, 16, 0.45)' }}
        >
          {state.prizeInputs.map((prize) => (
            <span
              key={prize.id}
              className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold"
              style={{ background: 'var(--bg-elevated)' }}
              title={prize.name}
            >
              <span className="max-w-[7rem] truncate">{prize.name}</span>
              <span className="tabular-nums" style={{ color: 'var(--accent)' }}>
                ×{prize.probability}
              </span>
            </span>
          ))}
          <span
            className="ml-auto self-center text-xs tabular-nums"
            style={{ color: 'var(--text-muted)' }}
          >
            合计 {totalStock} 份
          </span>
        </div>
      )}

      {state.prizeFreeSpinning ? (
        <button
          type="button"
          onClick={stopPrize}
          disabled={!canStopPrize}
          className="w-full shrink-0 rounded-xl px-4 py-2.5 text-base font-extrabold tracking-wide text-[#1a1210] shadow-lg transition hover:brightness-110 active:scale-[0.98]"
          style={{
            background: 'linear-gradient(135deg, #ff6b3d, #d94f3d)',
          }}
        >
          停止
        </button>
      ) : (
        <button
          type="button"
          onClick={spinPrize}
          disabled={!canSpinPrize}
          className="w-full shrink-0 rounded-xl px-4 py-2.5 text-base font-extrabold tracking-wide text-[#1a1210] shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:active:scale-100"
          style={{
            background: 'linear-gradient(135deg, var(--accent), var(--accent-hot))',
          }}
        >
          {decelerating ? '减速开奖中…' : '开始抽奖'}
        </button>
      )}

      {state.prizeFreeSpinning && (
        <p className="text-center text-sm text-amber-200">
          转动中 — 点击「停止」后减速并随机开奖
        </p>
      )}
      {!state.pendingPerson && !state.prizeSpinning && (
        <p className="text-center text-sm text-amber-300">请先抽取人名，再抽奖品</p>
      )}
      {totalStock < 1 && (
        <p className="text-center text-sm text-amber-300">奖品库存已空，请展开设置添加</p>
      )}

      <div className="shrink-0">
      <CollapsibleSettings title="奖品设置">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-sm font-semibold">概率模式</span>
          <div className="flex overflow-hidden rounded-lg border border-white/10">
            <button
              type="button"
              disabled={busy}
              onClick={() => setMode('equal')}
              className="px-3 py-1.5 text-sm font-semibold transition"
              style={{
                background:
                  state.probabilityMode === 'equal' ? 'var(--accent)' : 'transparent',
                color: state.probabilityMode === 'equal' ? '#1a1210' : 'var(--text)',
              }}
            >
              平分
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setMode('custom')}
              className="px-3 py-1.5 text-sm font-semibold transition"
              style={{
                background:
                  state.probabilityMode === 'custom' ? 'var(--accent)' : 'transparent',
                color: state.probabilityMode === 'custom' ? '#1a1210' : 'var(--text)',
              }}
            >
              按数量
            </button>
          </div>
          <div className="ml-auto">
            <AudioSettingsButton />
          </div>
        </div>

        <div>
          <label className="mb-2 block text-sm font-semibold">套用预设</label>
          <div className="flex flex-wrap gap-2">
            {BUILTIN_PRESETS.map((preset) => (
              <button
                key={preset.presetId}
                type="button"
                disabled={busy}
                onClick={() => applyPreset(preset.presetId)}
                className="rounded-lg px-3 py-1.5 text-sm font-medium transition hover:brightness-110"
                style={{ background: 'var(--bg-panel)' }}
              >
                {preset.presetName}
              </button>
            ))}
          </div>
        </div>

        <form onSubmit={onAdd} className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label className="flex flex-1 flex-col gap-1 text-sm">
            <span className="font-semibold">奖品名称</span>
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={busy}
              placeholder="例如：蓝牙音箱"
              className="rounded-lg border border-white/10 bg-[#1a1210]/60 px-3 py-2 outline-none ring-amber-400/40 focus:ring-2"
            />
          </label>
          <label className="flex w-full flex-col gap-1 text-sm sm:w-28">
            <span className="font-semibold">数量</span>
            <input
              type="number"
              min={1}
              step={1}
              value={quantity}
              onChange={(e) => setQuantity(Number(e.target.value))}
              disabled={busy}
              className="rounded-lg border border-white/10 bg-[#1a1210]/60 px-3 py-2 outline-none ring-amber-400/40 focus:ring-2"
            />
          </label>
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="rounded-lg px-4 py-2 text-sm font-bold text-[#1a1210]"
            style={{ background: 'var(--accent)' }}
          >
            添加
          </button>
        </form>

        <ul className="flex max-h-52 flex-col gap-2 overflow-y-auto pr-1">
          {state.prizeInputs.map((input) => {
            const share =
              state.probabilityMode === 'equal'
                ? 1 / Math.max(1, state.prizeInputs.length)
                : (Number(input.probability) || 0) / Math.max(1, totalStock)
            return (
              <li
                key={input.id}
                className="flex flex-col gap-2 rounded-xl p-3 sm:flex-row sm:items-center"
                style={{ background: 'var(--bg-panel)' }}
              >
                <input
                  value={input.name}
                  disabled={busy}
                  onChange={(e) =>
                    updatePrize(input.id!, e.target.value, input.probability)
                  }
                  className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#1a1210]/50 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                />
                <div className="flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    step={1}
                    value={input.probability}
                    disabled={busy}
                    onChange={(e) =>
                      updatePrize(input.id!, input.name, Number(e.target.value))
                    }
                    className="w-20 rounded-lg border border-white/10 bg-[#1a1210]/50 px-2 py-1.5 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
                    title="剩余数量"
                  />
                  <span
                    className="w-14 text-right text-xs font-semibold tabular-nums"
                    style={{ color: 'var(--accent)' }}
                    title="归一化后占比"
                  >
                    {(share * 100).toFixed(1)}%
                  </span>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => removePrize(input.id!)}
                    className="rounded-lg px-2 py-1.5 text-xs font-semibold text-red-200 hover:bg-red-500/20"
                  >
                    删除
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </CollapsibleSettings>
      </div>
    </section>
  )
}

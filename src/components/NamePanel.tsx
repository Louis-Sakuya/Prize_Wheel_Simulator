import { useState, type FormEvent } from 'react'
import { NAME_PRESETS } from '../data/presets'
import { useWheel } from '../state/WheelContext'
import { CollapsibleSettings } from './CollapsibleSettings'
import { NAME_COLORS, WheelView } from './WheelCanvas'

export function NamePanel() {
  const {
    state,
    nameSectors,
    canSpinName,
    addName,
    updateName,
    removeName,
    applyNamePreset,
    spinName,
    setDebugAllowNameRedraw,
  } = useWheel()

  const [name, setName] = useState('')
  const busy = state.prizeSpinning || state.nameSpinning

  const onAdd = (e: FormEvent) => {
    e.preventDefault()
    if (!name.trim()) return
    addName(name)
    setName('')
  }

  return (
    <section className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-end justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">人名轮盘</h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            平分 · 抽中移除 · 先抽人再抽奖
          </p>
        </div>
        <p className="shrink-0 text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
          剩余 {state.nameInputs.length} 人
        </p>
      </div>

      <div className="flex min-h-0 flex-1 flex-col justify-center">
        <WheelView
          items={nameSectors}
          rotation={state.nameRotation}
          pointerNudge={state.namePointerNudge}
          maxSize={400}
          colors={NAME_COLORS}
        />
      </div>

      <button
        type="button"
        onClick={spinName}
        disabled={!canSpinName}
        className="w-full shrink-0 rounded-xl px-4 py-2.5 text-base font-extrabold tracking-wide text-[#1a1210] shadow-lg transition hover:brightness-110 active:scale-[0.98] disabled:active:scale-100"
        style={{
          background: 'linear-gradient(135deg, #5ba8d8, #3d6bb3)',
        }}
      >
        {state.nameSpinning
          ? '抽取中…'
          : state.pendingPerson && !state.debugAllowNameRedraw
            ? '等待抽奖…'
            : '抽取人名'}
      </button>

      {state.pendingPerson && (
        <div
          className="rounded-xl px-3 py-2 text-center text-sm"
          style={{
            background: 'rgba(232, 162, 58, 0.15)',
            border: '1px solid rgba(232, 162, 58, 0.35)',
          }}
        >
          待配对：
          <span className="text-base font-bold" style={{ color: 'var(--accent)' }}>
            {state.pendingPerson.name}
          </span>
          {!state.debugAllowNameRedraw && (
            <span className="mt-0.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
              抽奖完成前无法再次抽取人名
            </span>
          )}
        </div>
      )}

      <div className="shrink-0">
      <CollapsibleSettings title="人名设置">
        <label className="flex cursor-pointer items-center justify-between gap-3 rounded-lg px-3 py-2 text-sm"
          style={{ background: 'var(--bg-panel)' }}
        >
          <span>
            <span className="font-semibold">Debug：允许重复抽人名</span>
            <span className="mt-0.5 block text-xs" style={{ color: 'var(--text-muted)' }}>
              开启后，待配对状态下仍可再次抽取人名
            </span>
          </span>
          <input
            type="checkbox"
            checked={state.debugAllowNameRedraw}
            onChange={(e) => setDebugAllowNameRedraw(e.target.checked)}
            className="h-4 w-4 accent-amber-400"
          />
        </label>

        <div>
          <label className="mb-2 block text-sm font-semibold">人名预设</label>
          <div className="flex flex-wrap gap-2">
            {NAME_PRESETS.map((preset) => (
              <button
                key={preset.presetId}
                type="button"
                disabled={busy}
                onClick={() => applyNamePreset(preset.presetId)}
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
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={busy}
            placeholder="添加人名"
            className="min-w-0 flex-1 rounded-lg border border-white/10 bg-[#1a1210]/60 px-3 py-2 text-sm outline-none ring-amber-400/40 focus:ring-2"
          />
          <button
            type="submit"
            disabled={busy || !name.trim()}
            className="rounded-lg px-3 py-2 text-sm font-bold text-[#1a1210]"
            style={{ background: 'var(--accent)' }}
          >
            添加
          </button>
        </form>

        <ul className="flex max-h-44 flex-col gap-1.5 overflow-y-auto pr-1">
          {state.nameInputs.map((person) => (
            <li
              key={person.id}
              className="flex items-center gap-2 rounded-lg px-2 py-1.5"
              style={{ background: 'var(--bg-panel)' }}
            >
              <input
                value={person.name}
                disabled={busy}
                onChange={(e) => updateName(person.id!, e.target.value)}
                className="min-w-0 flex-1 rounded border border-white/10 bg-[#1a1210]/50 px-2 py-1 text-sm outline-none focus:ring-2 focus:ring-amber-400/40"
              />
              <button
                type="button"
                disabled={busy}
                onClick={() => removeName(person.id!)}
                className="rounded px-2 py-1 text-xs font-semibold text-red-200 hover:bg-red-500/20"
              >
                删除
              </button>
            </li>
          ))}
        </ul>
      </CollapsibleSettings>
      </div>
    </section>
  )
}

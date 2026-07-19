import { useState } from 'react'
import { useWheel } from '../state/WheelContext'

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(ts)
  } catch {
    return new Date(ts).toLocaleString()
  }
}

export function HistoryPanel() {
  const { state, clearHistory } = useWheel()
  const busy = state.prizeSpinning || state.nameSpinning
  const [open, setOpen] = useState(false)

  return (
    <section
      className="rounded-2xl"
      style={{
        background: 'rgba(42, 28, 24, 0.9)',
        border: '1px solid rgba(240, 215, 168, 0.12)',
      }}
    >
      <div className="flex items-center justify-between gap-2 px-4 py-3">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="flex items-center gap-2 text-left"
          aria-expanded={open}
        >
          <h2 className="text-lg font-bold tracking-tight">中奖记录</h2>
          <span className="text-xs tabular-nums" style={{ color: 'var(--text-muted)' }}>
            ({state.history.length})
          </span>
          <span
            className="text-xs transition-transform duration-200"
            style={{
              color: 'var(--text-muted)',
              transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
            }}
            aria-hidden
          >
            ▼
          </span>
        </button>
        <button
          type="button"
          onClick={clearHistory}
          disabled={state.history.length === 0 || busy}
          className="rounded-lg px-2.5 py-1 text-xs font-semibold"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
        >
          清空
        </button>
      </div>

      {open && (
        <div className="border-t border-white/10 px-4 pb-4 pt-3">
          {state.history.length === 0 ? (
            <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
              暂无记录。先抽人名，再抽奖品后会一并写入。
            </p>
          ) : (
            <ul className="flex max-h-48 flex-col gap-2 overflow-y-auto pr-1 sm:max-h-56">
              {state.history.map((entry) => (
                <li
                  key={entry.id}
                  className="flex items-start justify-between gap-3 rounded-xl px-3 py-2 text-sm"
                  style={{ background: 'var(--bg-elevated)' }}
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">
                      <span style={{ color: 'var(--accent)' }}>{entry.personName}</span>
                      <span className="mx-1.5 opacity-40">·</span>
                      {entry.prizeName}
                    </p>
                    <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
                      {formatTime(entry.time)}
                    </p>
                  </div>
                  <span
                    className="shrink-0 text-xs font-bold tabular-nums"
                    style={{ color: 'var(--accent)' }}
                  >
                    {entry.probabilityPercent}%
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  )
}

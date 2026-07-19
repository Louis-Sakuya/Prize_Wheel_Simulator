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

  return (
    <section className="flex h-full min-h-0 flex-col gap-3">
      <div className="flex items-center justify-between gap-2">
        <div>
          <h2 className="text-lg font-bold tracking-tight sm:text-xl">中奖记录</h2>
          <p className="mt-0.5 text-xs" style={{ color: 'var(--text-muted)' }}>
            共 {state.history.length} 条
          </p>
        </div>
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

      {state.history.length === 0 ? (
        <p className="text-sm" style={{ color: 'var(--text-muted)' }}>
          暂无记录。先抽人名，再抽奖品后会一并写入。
        </p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto pr-1">
          {state.history.map((entry) => (
            <li
              key={entry.id}
              className="rounded-xl px-3 py-2 text-sm"
              style={{ background: 'var(--bg-elevated)' }}
            >
              <p className="font-semibold leading-snug">
                <span style={{ color: 'var(--accent)' }}>{entry.personName}</span>
                <span className="mx-1 opacity-40">·</span>
                <span className="break-all">{entry.prizeName}</span>
              </p>
              <div
                className="mt-1 flex items-center justify-between gap-2 text-xs"
                style={{ color: 'var(--text-muted)' }}
              >
                <span>{formatTime(entry.time)}</span>
                <span className="font-bold tabular-nums" style={{ color: 'var(--accent)' }}>
                  {entry.probabilityPercent}%
                </span>
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}

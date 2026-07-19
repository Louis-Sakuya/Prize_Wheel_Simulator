import { useWheel } from '../state/WheelContext'

function formatTime(ts: number): string {
  try {
    return new Intl.DateTimeFormat('zh-CN', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    }).format(ts)
  } catch {
    return new Date(ts).toLocaleTimeString()
  }
}

export function HistoryPanel() {
  const { state, clearHistory } = useWheel()
  const busy = state.prizeSpinning || state.nameSpinning

  return (
    <section className="flex h-full min-h-0 flex-col gap-2">
      <div className="flex shrink-0 items-center justify-between gap-1.5">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight">中奖记录</h2>
          <p className="text-[11px] leading-tight" style={{ color: 'var(--text-muted)' }}>
            共 {state.history.length} 条
          </p>
        </div>
        <button
          type="button"
          onClick={clearHistory}
          disabled={state.history.length === 0 || busy}
          className="shrink-0 rounded-md px-2 py-0.5 text-[11px] font-semibold"
          style={{ background: 'var(--bg-elevated)', color: 'var(--text-muted)' }}
        >
          清空
        </button>
      </div>

      {state.history.length === 0 ? (
        <p className="text-xs leading-relaxed" style={{ color: 'var(--text-muted)' }}>
          暂无记录。先抽人再抽奖后写入。
        </p>
      ) : (
        <ul className="flex min-h-0 flex-1 flex-col gap-1.5 overflow-y-auto overscroll-contain pr-0.5">
          {state.history.map((entry) => (
            <li
              key={entry.id}
              className="rounded-lg px-2 py-1.5 text-xs"
              style={{ background: 'var(--bg-elevated)' }}
            >
              <p className="leading-snug">
                <span className="font-semibold" style={{ color: 'var(--accent)' }}>
                  {entry.personName}
                </span>
                <span className="mx-0.5 opacity-40">·</span>
                <span className="break-all font-medium">{entry.prizeName}</span>
              </p>
              <div
                className="mt-0.5 flex items-center justify-between gap-1 text-[10px] leading-none"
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

import { useState } from 'react'
import { ControlPanel } from './components/ControlPanel'
import { GrandPrizePage } from './components/GrandPrizePage'
import { HistoryPanel } from './components/HistoryPanel'
import { NameModal } from './components/NameModal'
import { NamePanel } from './components/NamePanel'
import { WinModal } from './components/WinModal'
import { WheelProvider } from './state/WheelContext'

type View = 'main' | 'grand'

function MainShell({ onOpenGrand }: { onOpenGrand: () => void }) {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1440px] flex-col px-3 py-3 sm:px-4 sm:py-4 lg:px-5">
      <header className="mb-3 flex flex-wrap items-end justify-between gap-2 sm:mb-4">
        <div>
          <p
            className="text-sm font-semibold tracking-wide sm:text-base"
            style={{ color: 'var(--accent)' }}
          >
            2026吕安卿生日宴 祝爷爷生日快乐
          </p>
          <h1 className="brand mt-0.5 text-2xl font-extrabold tracking-tight sm:text-3xl">
            幸运大转盘
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <p className="max-w-xs text-xs" style={{ color: 'var(--text-muted)' }}>
            左侧抽人 · 中间配对奖品 · 右侧记录
          </p>
          <button
            type="button"
            onClick={onOpenGrand}
            className="rounded-xl px-3.5 py-2 text-sm font-extrabold text-[#1a1210] transition hover:brightness-110"
            style={{
              background: 'linear-gradient(135deg, #f0d7a8, #e8a23a, #c9a227)',
              boxShadow: '0 6px 20px rgba(232, 162, 58, 0.35)',
            }}
          >
            特等奖专场
          </button>
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 items-stretch gap-3 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_200px] xl:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_220px] lg:gap-4 lg:min-h-0">
        <div
          className="flex min-h-[52vh] flex-col rounded-2xl p-3 sm:p-4 lg:min-h-[calc(100vh-7.5rem)] lg:overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(45,55,72,0.75), rgba(26,18,16,0.65))',
            border: '1px solid rgba(91, 168, 216, 0.2)',
          }}
        >
          <NamePanel />
        </div>

        <div
          className="flex min-h-[52vh] flex-col rounded-2xl p-3 sm:p-4 lg:min-h-[calc(100vh-7.5rem)] lg:overflow-hidden"
          style={{
            background:
              'linear-gradient(180deg, rgba(58,40,34,0.85), rgba(26,18,16,0.65))',
            border: '1px solid rgba(240, 215, 168, 0.15)',
          }}
        >
          <ControlPanel />
        </div>

        <div
          className="flex max-h-[36vh] flex-col rounded-2xl p-3 sm:p-4 lg:max-h-none lg:min-h-[calc(100vh-7.5rem)] lg:overflow-hidden"
          style={{
            background: 'rgba(42, 28, 24, 0.9)',
            border: '1px solid rgba(240, 215, 168, 0.12)',
          }}
        >
          <HistoryPanel />
        </div>
      </main>

      <NameModal />
      <WinModal />
    </div>
  )
}

export default function App() {
  const [view, setView] = useState<View>('main')

  if (view === 'grand') {
    return <GrandPrizePage onBack={() => setView('main')} />
  }

  return (
    <WheelProvider>
      <MainShell onOpenGrand={() => setView('grand')} />
    </WheelProvider>
  )
}

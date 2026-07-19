import { ControlPanel } from './components/ControlPanel'
import { HistoryPanel } from './components/HistoryPanel'
import { NameModal } from './components/NameModal'
import { NamePanel } from './components/NamePanel'
import { WinModal } from './components/WinModal'
import { WheelProvider } from './state/WheelContext'

function AppShell() {
  return (
    <div className="mx-auto flex min-h-screen w-full max-w-[1700px] flex-col px-3 py-4 sm:px-5 sm:py-6 lg:px-6">
      <header className="mb-4 flex flex-wrap items-end justify-between gap-2 sm:mb-5">
        <div>
          <p
            className="text-[10px] font-semibold uppercase tracking-[0.25em] sm:text-xs"
            style={{ color: 'var(--accent)' }}
          >
            Live Event Tool
          </p>
          <h1 className="brand mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
            Prize Wheel
          </h1>
        </div>
        <p className="max-w-md text-xs sm:text-sm" style={{ color: 'var(--text-muted)' }}>
          左侧抽人 · 中间配对奖品 · 右侧记录
        </p>
      </header>

      <main className="grid flex-1 grid-cols-1 items-stretch gap-4 lg:grid-cols-[1fr_1fr_240px] xl:grid-cols-[1fr_1fr_260px] lg:gap-5">
        <div
          className="flex min-h-[60vh] flex-col rounded-3xl p-4 sm:p-5 lg:min-h-[calc(100vh-9rem)]"
          style={{
            background:
              'linear-gradient(180deg, rgba(45,55,72,0.75), rgba(26,18,16,0.65))',
            border: '1px solid rgba(91, 168, 216, 0.2)',
          }}
        >
          <NamePanel />
        </div>

        <div
          className="flex min-h-[60vh] flex-col rounded-3xl p-4 sm:p-5 lg:min-h-[calc(100vh-9rem)]"
          style={{
            background:
              'linear-gradient(180deg, rgba(58,40,34,0.85), rgba(26,18,16,0.65))',
            border: '1px solid rgba(240, 215, 168, 0.15)',
          }}
        >
          <ControlPanel />
        </div>

        <div
          className="flex max-h-[40vh] flex-col rounded-3xl p-4 sm:p-5 lg:max-h-none lg:min-h-[calc(100vh-9rem)]"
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
  return (
    <WheelProvider>
      <AppShell />
    </WheelProvider>
  )
}

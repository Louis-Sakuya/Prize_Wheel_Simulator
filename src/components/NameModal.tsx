import { useWheel } from '../state/WheelContext'

export function NameModal() {
  const { state, closeNameModal } = useWheel()

  if (!state.showNameModal || !state.pendingPerson) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="name-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        aria-label="关闭弹窗"
        onClick={closeNameModal}
      />
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-3xl px-8 py-10 shadow-2xl sm:px-12 sm:py-12"
        style={{
          background:
            'linear-gradient(160deg, #2a3548 0%, #1e2838 55%, #141a22 100%)',
          border: '1px solid rgba(91, 168, 216, 0.4)',
        }}
      >
        <div className="relative z-10 text-center">
          <p
            className="text-base font-semibold uppercase tracking-[0.28em] sm:text-lg"
            style={{ color: '#5ba8d8' }}
          >
            抽中人员
          </p>
          <h2
            id="name-title"
            className="brand mt-6 text-4xl font-extrabold leading-tight sm:text-5xl"
            style={{ color: '#f7efe6' }}
          >
            {state.pendingPerson.name}
          </h2>
          <p className="mt-4 text-base sm:text-lg" style={{ color: 'var(--text-muted)' }}>
            请继续转动右侧奖品轮盘完成配对
          </p>
          <button
            type="button"
            onClick={closeNameModal}
            className="mt-8 rounded-2xl px-10 py-3.5 text-lg font-bold text-[#1a1210] sm:text-xl"
            style={{
              background: 'linear-gradient(135deg, #5ba8d8, #3d6bb3)',
            }}
          >
            继续抽奖
          </button>
        </div>
      </div>
    </div>
  )
}

import { useEffect, useRef } from 'react'
import { useWheel } from '../state/WheelContext'

interface Particle {
  x: number
  y: number
  vx: number
  vy: number
  color: string
  life: number
  size: number
  rotation: number
  spin: number
}

const PARTICLE_COLORS = ['#e8a23a', '#ff6b3d', '#2f8f7a', '#f0d7a8', '#d94f3d', '#3d6bb3']

export function WinModal() {
  const { state, closeModal } = useWheel()
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    if (!state.showWinModal) return
    const canvas = canvasRef.current
    if (!canvas) return

    const parent = canvas.parentElement
    const w = parent?.clientWidth ?? 520
    const h = parent?.clientHeight ?? 360
    const dpr = window.devicePixelRatio || 1
    canvas.width = w * dpr
    canvas.height = h * dpr
    canvas.style.width = `${w}px`
    canvas.style.height = `${h}px`

    const ctx = canvas.getContext('2d')
    if (!ctx) return
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

    const particles: Particle[] = Array.from({ length: 100 }, () => {
      const angle = Math.random() * Math.PI * 2
      const speed = 3 + Math.random() * 8
      return {
        x: w / 2,
        y: h * 0.35,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 4,
        color: PARTICLE_COLORS[Math.floor(Math.random() * PARTICLE_COLORS.length)]!,
        life: 1,
        size: 5 + Math.random() * 6,
        rotation: Math.random() * Math.PI,
        spin: (Math.random() - 0.5) * 0.3,
      }
    })

    let raf = 0
    let alive = true

    const tick = () => {
      if (!alive) return
      ctx.clearRect(0, 0, w, h)
      let anyAlive = false
      for (const p of particles) {
        if (p.life <= 0) continue
        anyAlive = true
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.15
        p.life -= 0.012
        p.rotation += p.spin
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.globalAlpha = Math.max(0, p.life)
        ctx.fillStyle = p.color
        ctx.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2)
        ctx.restore()
      }
      if (anyAlive) raf = requestAnimationFrame(tick)
    }

    raf = requestAnimationFrame(tick)
    return () => {
      alive = false
      cancelAnimationFrame(raf)
    }
  }, [state.showWinModal, state.lastWinner?.id, state.lastPersonName])

  if (!state.showWinModal || !state.lastWinner) return null

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="win-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/65 backdrop-blur-sm"
        aria-label="关闭弹窗"
        onClick={closeModal}
      />
      <div
        className="relative w-full max-w-xl overflow-hidden rounded-3xl px-8 py-10 shadow-2xl sm:px-12 sm:py-12"
        style={{
          background:
            'linear-gradient(160deg, #3a2822 0%, #2a1c18 55%, #1a1210 100%)',
          border: '1px solid rgba(240, 215, 168, 0.35)',
        }}
      >
        <canvas
          ref={canvasRef}
          className="pointer-events-none absolute inset-0 h-full w-full"
          aria-hidden
        />
        <div className="relative z-10 text-center">
          <p
            className="text-base font-semibold uppercase tracking-[0.28em] sm:text-lg"
            style={{ color: 'var(--accent)' }}
          >
            恭喜中奖
          </p>
          {state.lastPersonName && (
            <p
              className="mt-5 text-3xl font-extrabold sm:text-4xl"
              style={{ color: '#5ba8d8' }}
            >
              {state.lastPersonName}
            </p>
          )}
          <h2
            id="win-title"
            className="brand mt-3 text-4xl font-extrabold leading-tight sm:text-5xl"
          >
            {state.lastWinner.name}
          </h2>
          <p className="mt-4 text-base sm:text-lg" style={{ color: 'var(--text-muted)' }}>
            本次概率占比{' '}
            <span className="text-xl font-bold sm:text-2xl" style={{ color: 'var(--accent)' }}>
              {(state.lastWinner.normalized * 100).toFixed(1)}%
            </span>
          </p>
          <button
            type="button"
            onClick={closeModal}
            className="mt-8 rounded-2xl px-10 py-3.5 text-lg font-bold text-[#1a1210] sm:text-xl"
            style={{
              background: 'linear-gradient(135deg, var(--accent), var(--accent-hot))',
            }}
          >
            太棒了
          </button>
        </div>
      </div>
    </div>
  )
}

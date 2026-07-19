import { useEffect, useRef } from 'react'
import { playGrandFanfare } from '../engine/audio'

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
  kind: 'ribbon' | 'spark'
}

const GOLD_PALETTE = [
  '#f0d7a8',
  '#e8a23a',
  '#ffd700',
  '#fff4cc',
  '#c9a227',
  '#ff6b3d',
  '#ffffff',
  '#ffe08a',
]

const FIREWORKS_MS = 10000

interface GrandPrizeModalProps {
  name: string
  muted: boolean
  onClose: () => void
}

export function GrandPrizeModal({ name, muted, onClose }: GrandPrizeModalProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    playGrandFanfare(muted)
  }, [name, muted])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const dpr = window.devicePixelRatio || 1
    let w = window.innerWidth
    let h = window.innerHeight

    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
      canvas.width = w * dpr
      canvas.height = h * dpr
      canvas.style.width = `${w}px`
      canvas.style.height = `${h}px`
      const ctx = canvas.getContext('2d')
      if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    }
    resize()
    window.addEventListener('resize', resize)

    const ctx = canvas.getContext('2d')
    if (!ctx) {
      window.removeEventListener('resize', resize)
      return
    }

    const particles: Particle[] = []
    const startedAt = performance.now()

    const burst = (cx: number, cy: number, count: number) => {
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * Math.PI * 2
        const speed = 2.5 + Math.random() * 11
        const spark = Math.random() > 0.5
        particles.push({
          x: cx,
          y: cy,
          vx: Math.cos(angle) * speed,
          vy: Math.sin(angle) * speed - (spark ? 3 : 6),
          color: GOLD_PALETTE[Math.floor(Math.random() * GOLD_PALETTE.length)]!,
          life: 0.85 + Math.random() * 0.35,
          size: spark ? 2 + Math.random() * 3 : 5 + Math.random() * 8,
          rotation: Math.random() * Math.PI,
          spin: (Math.random() - 0.5) * 0.45,
          kind: spark ? 'spark' : 'ribbon',
        })
      }
    }

    const randomBurst = () => {
      burst(w * (0.15 + Math.random() * 0.7), h * (0.15 + Math.random() * 0.55), 45 + Math.floor(Math.random() * 40))
    }

    // Opening volley
    burst(w * 0.5, h * 0.35, 100)
    burst(w * 0.2, h * 0.5, 55)
    burst(w * 0.8, h * 0.5, 55)

    let raf = 0
    let alive = true
    let lastBurstAt = 0

    const tick = (now: number) => {
      if (!alive) return
      const elapsed = now - startedAt
      const stillShow = elapsed < FIREWORKS_MS

      // Continuous bursts for ~10s
      if (stillShow && now - lastBurstAt > 280 + Math.random() * 220) {
        randomBurst()
        if (Math.random() > 0.45) randomBurst()
        lastBurstAt = now
      }

      ctx.clearRect(0, 0, w, h)

      // Keep updating while particles remain, or until fireworks window ends
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!
        p.x += p.vx
        p.y += p.vy
        p.vy += 0.11
        p.vx *= 0.996
        p.life -= p.kind === 'spark' ? 0.014 : 0.008
        p.rotation += p.spin
        if (p.life <= 0) {
          particles.splice(i, 1)
          continue
        }
        ctx.save()
        ctx.translate(p.x, p.y)
        ctx.rotate(p.rotation)
        ctx.globalAlpha = Math.max(0, Math.min(1, p.life))
        ctx.fillStyle = p.color
        if (p.kind === 'spark') {
          ctx.beginPath()
          ctx.arc(0, 0, p.size, 0, Math.PI * 2)
          ctx.fill()
        } else {
          ctx.fillRect(-p.size / 2, -p.size / 5, p.size, p.size / 2.5)
        }
        ctx.restore()
      }

      if (stillShow || particles.length > 0) {
        raf = requestAnimationFrame(tick)
      }
    }

    raf = requestAnimationFrame(tick)

    return () => {
      alive = false
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [name])

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="grand-title"
    >
      <button
        type="button"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        aria-label="关闭弹窗"
        onClick={onClose}
      />

      {/* Full-screen fireworks layer */}
      <canvas
        ref={canvasRef}
        className="pointer-events-none absolute inset-0 z-[61] h-full w-full"
        aria-hidden
      />

      <div
        className="relative z-[62] w-full max-w-2xl overflow-hidden rounded-[2rem] px-8 py-12 shadow-2xl sm:px-14 sm:py-14"
        style={{
          background:
            'linear-gradient(165deg, rgba(58,42,18,0.92) 0%, rgba(26,18,16,0.94) 40%, rgba(15,12,8,0.96) 100%)',
          border: '2px solid rgba(240, 215, 168, 0.55)',
          boxShadow:
            '0 0 60px rgba(232, 162, 58, 0.35), inset 0 0 40px rgba(240, 215, 168, 0.08)',
        }}
      >
        <div className="relative z-10 text-center">
          <p
            className="text-sm font-semibold uppercase tracking-[0.4em] sm:text-base"
            style={{ color: '#e8a23a' }}
          >
            Grand Prize
          </p>
          <p
            className="brand mt-3 text-2xl font-extrabold tracking-wide sm:text-3xl"
            style={{
              background: 'linear-gradient(90deg, #f0d7a8, #ffd700, #e8a23a)',
              WebkitBackgroundClip: 'text',
              WebkitTextFillColor: 'transparent',
              backgroundClip: 'text',
            }}
          >
            特等奖得主
          </p>
          <h2
            id="grand-title"
            className="brand mt-6 text-5xl font-extrabold leading-tight sm:text-6xl"
            style={{
              color: '#fffaf0',
              textShadow: '0 0 28px rgba(232, 162, 58, 0.55)',
            }}
          >
            {name}
          </h2>
          <p className="mt-5 text-base sm:text-lg" style={{ color: '#c4a99a' }}>
            荣获本场最高荣誉
          </p>
          <button
            type="button"
            onClick={onClose}
            className="mt-10 rounded-2xl px-12 py-4 text-lg font-bold text-[#1a1210] sm:text-xl"
            style={{
              background: 'linear-gradient(135deg, #f0d7a8, #e8a23a, #c9a227)',
              boxShadow: '0 8px 28px rgba(232, 162, 58, 0.4)',
            }}
          >
            荣耀加冕
          </button>
        </div>
      </div>
    </div>
  )
}

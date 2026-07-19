import { useEffect, useRef, useState } from 'react'
import { toCanvasAngle } from '../engine/angles'
import { assignColorsBySourceId, assignSectorColors } from '../engine/sectorColors'
import type { PrizeItem } from '../types/prize'

/** Visually distinct sector palette (prize wheel). */
const DEFAULT_COLORS = [
  '#d94f3d',
  '#2f8f7a',
  '#e8a23a',
  '#3d6bb3',
  '#c45c26',
  '#5a9e4b',
  '#b33d6b',
  '#2a7c8c',
  '#8b6914',
  '#d4783a',
  '#1f6b5c',
  '#6d5a8f',
]

/** Visually distinct sector palette (name wheel). */
const NAME_COLORS = [
  '#3d6bb3',
  '#2f8f7a',
  '#c47a3a',
  '#8b5a9e',
  '#d94f3d',
  '#4a8f6a',
  '#d4a017',
  '#2a7c8c',
  '#b33d6b',
  '#5a7f3a',
  '#c45c26',
  '#4f6fa8',
]

export function drawWheel(
  ctx: CanvasRenderingContext2D,
  prizes: PrizeItem[],
  size: number,
  colors: string[] = DEFAULT_COLORS,
  showQuantity = false,
): void {
  const dpr = window.devicePixelRatio || 1
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
  ctx.clearRect(0, 0, size, size)

  const cx = size / 2
  const cy = size / 2
  const radius = size / 2 - 8

  ctx.beginPath()
  ctx.arc(cx, cy, radius + 4, 0, Math.PI * 2)
  ctx.fillStyle = '#f0d7a8'
  ctx.fill()

  if (prizes.length === 0) {
    ctx.beginPath()
    ctx.arc(cx, cy, radius, 0, Math.PI * 2)
    ctx.fillStyle = '#3a2822'
    ctx.fill()
    ctx.fillStyle = '#c4a99a'
    ctx.font = '600 16px Outfit, sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText('暂无项目', cx, cy)
    return
  }

  const hasSharedSources = prizes.some(
    (p, i) => prizes.findIndex((q) => q.sourceId === p.sourceId) !== i,
  )
  const sectorColors = hasSharedSources
    ? assignColorsBySourceId(
        prizes.map((p) => p.sourceId),
        colors,
      )
    : assignSectorColors(prizes.length, colors)

  const sectorCount = prizes.length
  // Global scale: more slices → smaller base type (keeps labels inside the rim).
  const countScale = Math.min(1, 10 / (6 + sectorCount * 0.55))
  const baseFontCap = Math.max(8, Math.min(22, radius * 0.055 * (0.85 + countScale)))

  prizes.forEach((prize, index) => {
    const start = toCanvasAngle(prize.angleStart)
    const end = toCanvasAngle(prize.angleEnd)

    ctx.beginPath()
    ctx.moveTo(cx, cy)
    ctx.arc(cx, cy, radius, start, end, false)
    ctx.closePath()
    ctx.fillStyle = sectorColors[index]!
    ctx.fill()
    ctx.strokeStyle = 'rgba(26, 18, 16, 0.35)'
    ctx.lineWidth = Math.max(1, 2 * countScale)
    ctx.stroke()

    const sectorAngle = prize.angleEnd - prize.angleStart
    // Skip labels on extremely thin slices (unreadable / will overflow).
    if (sectorAngle * radius < 10) return

    const mid = (prize.angleStart + prize.angleEnd) / 2
    const canvasMid = toCanvasAngle(mid)

    // Text sits along the radius; keep outer edge inside the rim.
    const rimPad = Math.max(6, radius * 0.05)
    const maxWidth = Math.min(
      radius * (0.28 + 0.14 * countScale),
      radius - rimPad - radius * 0.2,
    )
    const labelRadius = Math.min(
      radius * (0.58 + 0.08 * countScale),
      radius - rimPad - maxWidth * 0.5,
    )

    // Tangential budget ≈ arc length at label radius.
    const arcLen = sectorAngle * labelRadius
    const maxFontByArc = arcLen * 0.72
    const minFont = sectorCount > 36 ? 6 : sectorCount > 20 ? 7 : 8
    let fontSize = Math.min(
      baseFontCap,
      maxFontByArc,
      Math.max(minFont, sectorAngle * radius * 0.22 * countScale),
    )
    fontSize = Math.max(minFont, fontSize)

    ctx.save()
    // Clip to wheel so no glyph can paint past the rim.
    ctx.beginPath()
    ctx.arc(cx, cy, radius - 1, 0, Math.PI * 2)
    ctx.clip()

    ctx.translate(cx, cy)
    ctx.rotate(canvasMid)
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillStyle = '#fffaf3'
    ctx.shadowColor = 'rgba(0,0,0,0.45)'
    ctx.shadowBlur = fontSize < 10 ? 2 : 4

    ctx.font = `700 ${fontSize}px Outfit, sans-serif`

    // Split unit slices: label name only (stock shown in panel)
    const qtySuffix =
      showQuantity && !hasSharedSources && prize.probability > 0
        ? ` ×${prize.probability}`
        : ''
    let text = `${prize.name}${qtySuffix}`
    while (ctx.measureText(text).width > maxWidth && fontSize > minFont) {
      fontSize -= 0.5
      ctx.font = `700 ${fontSize}px Outfit, sans-serif`
    }
    if (ctx.measureText(text).width > maxWidth) {
      const suffix = qtySuffix
      let base = prize.name
      while (
        ctx.measureText(`${base}…${suffix}`).width > maxWidth &&
        base.length > 1
      ) {
        base = base.slice(0, -1)
      }
      text = base.length > 0 ? `${base}…${suffix}` : suffix.trim()
    }

    // Still too wide at min font → drop label rather than overflow.
    if (text && ctx.measureText(text).width <= maxWidth * 1.02) {
      ctx.fillText(text, labelRadius, 0)
    }
    ctx.restore()
  })

  ctx.beginPath()
  ctx.arc(cx, cy, radius * 0.12, 0, Math.PI * 2)
  ctx.fillStyle = '#1a1210'
  ctx.fill()
  ctx.strokeStyle = '#f0d7a8'
  ctx.lineWidth = 3
  ctx.stroke()
}

interface WheelViewProps {
  items: PrizeItem[]
  rotation: number
  pointerNudge: number
  /** Preferred max diameter; actual size follows container width. */
  maxSize?: number
  colors?: string[]
  /** Show remaining stock as "×N" on each sector label. */
  showQuantity?: boolean
}

export function WheelView({
  items,
  rotation,
  pointerNudge,
  maxSize = 400,
  colors = DEFAULT_COLORS,
  showQuantity = false,
}: WheelViewProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState(Math.min(360, maxSize))

  useEffect(() => {
    const host = hostRef.current
    if (!host) return

    const update = () => {
      const w = host.clientWidth
      const parent = host.parentElement
      // Cap by flex parent height so wheels fit 14" laptop viewports (~768–900px).
      const availableH = parent?.clientHeight
        ? parent.clientHeight - 36
        : window.innerHeight * 0.42
      const next = Math.max(
        200,
        Math.min(maxSize, Math.floor(w), Math.floor(availableH)),
      )
      setSize(next)
    }

    update()
    const ro = new ResizeObserver(update)
    ro.observe(host)
    if (host.parentElement) ro.observe(host.parentElement)
    window.addEventListener('resize', update)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', update)
    }
  }, [maxSize])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const dpr = window.devicePixelRatio || 1
    canvas.width = size * dpr
    canvas.height = size * dpr
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawWheel(ctx, items, size, colors, showQuantity)
  }, [items, size, colors, showQuantity])

  return (
    <div ref={hostRef} className="relative mx-auto w-full">
      <div
        className="absolute left-1/2 top-0 z-10"
        style={{
          transform: `translateX(-50%) translateY(-4px) rotate(${pointerNudge}deg)`,
          transition: pointerNudge === 0 ? 'transform 120ms ease-out' : 'none',
        }}
        aria-hidden
      >
        <div
          className="h-0 w-0 border-l-[14px] border-r-[14px] border-t-[28px] border-l-transparent border-r-transparent"
          style={{ borderTopColor: 'var(--accent-hot)' }}
        />
        <div
          className="mx-auto -mt-1 h-3 w-3 rounded-full"
          style={{ background: 'var(--accent)' }}
        />
      </div>

      <div
        className="mx-auto mt-6 aspect-square"
        style={{
          width: size,
          maxWidth: '100%',
          transform: `rotate(${rotation}rad)`,
          willChange: 'transform',
        }}
      >
        <canvas
          ref={canvasRef}
          className="h-full w-full drop-shadow-2xl"
          style={{ width: size, height: size, maxWidth: '100%' }}
        />
      </div>
    </div>
  )
}

export { NAME_COLORS, DEFAULT_COLORS }

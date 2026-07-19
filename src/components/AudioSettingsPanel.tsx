import { useEffect, useState } from 'react'
import {
  DEFAULT_VOLUME,
  getAudioSettings,
  setAudioMuted,
  setMasterVolume,
} from '../engine/audioSettings'
import { playTick } from '../engine/audio'

interface AudioSettingsPanelProps {
  open: boolean
  onClose: () => void
}

export function AudioSettingsPanel({ open, onClose }: AudioSettingsPanelProps) {
  const [volume, setVolume] = useState(() => getAudioSettings().volume)
  const [muted, setMuted] = useState(() => getAudioSettings().muted)

  useEffect(() => {
    if (!open) return
    const s = getAudioSettings()
    setVolume(s.volume)
    setMuted(s.muted)
  }, [open])

  if (!open) return null

  const percent = Math.round(volume * 100)

  const onVolumeChange = (next: number) => {
    setVolume(next)
    setMasterVolume(next)
    if (next > 0 && muted) {
      setMuted(false)
      setAudioMuted(false)
    }
  }

  const onToggleMute = () => {
    const next = !muted
    setMuted(next)
    setAudioMuted(next)
  }

  const onPreview = () => {
    playTick(false)
  }

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4" role="dialog" aria-modal="true">
      <button
        type="button"
        className="absolute inset-0 bg-black/55 backdrop-blur-sm"
        aria-label="关闭音效设置"
        onClick={onClose}
      />
      <div
        className="relative z-10 w-full max-w-sm rounded-2xl p-5 shadow-2xl"
        style={{
          background: 'linear-gradient(165deg, #3a2822 0%, #2a1c18 55%, #1a1210 100%)',
          border: '1px solid rgba(240, 215, 168, 0.3)',
        }}
      >
        <div className="mb-4 flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold tracking-tight">音效设置</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg px-2 py-1 text-sm"
            style={{ color: 'var(--text-muted)', background: 'var(--bg-elevated)' }}
          >
            关闭
          </button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex items-center justify-between gap-2">
            <span className="text-sm font-semibold">音量</span>
            <span className="text-sm tabular-nums" style={{ color: 'var(--accent)' }}>
              {percent}%
            </span>
          </div>

          <input
            type="range"
            min={0}
            max={100}
            step={1}
            value={percent}
            onChange={(e) => onVolumeChange(Number(e.target.value) / 100)}
            className="w-full accent-[#e8a23a]"
            aria-label="音效音量"
          />

          <div
            className="flex justify-between text-[11px]"
            style={{ color: 'var(--text-muted)' }}
          >
            <span>静音</span>
            <span>默认 {Math.round(DEFAULT_VOLUME * 100)}%</span>
            <span>最大</span>
          </div>

          <p className="text-xs" style={{ color: 'var(--text-muted)' }}>
            滑条中点为默认音量，可向左减小、向右增大。
          </p>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={onToggleMute}
              className="flex-1 rounded-xl px-3 py-2.5 text-sm font-bold"
              style={{
                background: muted ? 'var(--bg-elevated)' : 'var(--accent)',
                color: muted ? 'var(--text)' : '#1a1210',
              }}
            >
              {muted ? '已静音' : '音效开启'}
            </button>
            <button
              type="button"
              onClick={onPreview}
              disabled={muted || volume <= 0}
              className="rounded-xl px-3 py-2.5 text-sm font-semibold"
              style={{ background: 'var(--bg-elevated)' }}
            >
              试听
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}

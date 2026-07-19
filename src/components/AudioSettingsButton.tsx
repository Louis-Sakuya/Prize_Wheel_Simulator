import { useState } from 'react'
import { AudioSettingsPanel } from './AudioSettingsPanel'

export function AudioSettingsButton({ className = '' }: { className?: string }) {
  const [open, setOpen] = useState(false)

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`rounded-lg px-3 py-1.5 text-sm font-semibold transition hover:brightness-110 ${className}`}
        style={{ background: 'var(--bg-panel)' }}
      >
        音效设置
      </button>
      <AudioSettingsPanel open={open} onClose={() => setOpen(false)} />
    </>
  )
}

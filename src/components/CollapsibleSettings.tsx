import { useState, type ReactNode } from 'react'

interface CollapsibleSettingsProps {
  title?: string
  defaultOpen?: boolean
  children: ReactNode
}

export function CollapsibleSettings({
  title = '自定义设置',
  defaultOpen = false,
  children,
}: CollapsibleSettingsProps) {
  const [open, setOpen] = useState(defaultOpen)

  return (
    <div
      className="rounded-xl"
      style={{
        background: 'var(--bg-elevated)',
        border: '1px solid rgba(240, 215, 168, 0.12)',
      }}
    >
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center justify-between gap-2 px-3 py-2.5 text-left text-sm font-semibold"
        aria-expanded={open}
      >
        <span>{title}</span>
        <span
          className="inline-block text-xs transition-transform duration-200"
          style={{
            color: 'var(--text-muted)',
            transform: open ? 'rotate(180deg)' : 'rotate(0deg)',
          }}
          aria-hidden
        >
          ▼
        </span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-t border-white/10 px-3 pb-3 pt-3">
          {children}
        </div>
      )}
    </div>
  )
}

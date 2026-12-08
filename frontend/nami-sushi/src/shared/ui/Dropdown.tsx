import { useRef, type ReactNode } from 'react'
import { ChevronDown } from 'lucide-react'

export default function Dropdown({ label, children }: { label: string; children: ReactNode }) {
  const details = useRef<HTMLDetailsElement>(null)
  const summary = useRef<HTMLElement>(null)
  return (
    <details
      className="relative"
      ref={details}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' && event.currentTarget.open) {
          event.currentTarget.open = false
          summary.current?.focus()
        }
      }}
    >
      <summary
        ref={summary}
        className="flex min-h-11 list-none items-center gap-1.5 text-sm text-muted hover:text-ink"
      >
        {label}
        <ChevronDown size={15} aria-hidden />
      </summary>
      <div
        className="absolute top-full right-0 z-10 grid min-w-40 gap-1 border border-line bg-surface p-3 shadow-panel"
        onClick={(event) => {
          if (event.target instanceof Element && event.target.closest('a') && details.current)
            details.current.open = false
        }}
      >
        {children}
      </div>
    </details>
  )
}

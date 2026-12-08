import type { ReactNode } from 'react'
import { shell } from './primitives'

export function Page({
  title,
  intro,
  children,
  eyebrow,
}: {
  title: string
  intro?: string
  children: ReactNode
  eyebrow?: string
}) {
  return (
    <div className={`${shell} grid gap-7 py-9 sm:py-14`}>
      <header className="grid gap-3">
        {eyebrow && <p className="text-xs font-bold tracking-widest text-accent">{eyebrow}</p>}
        <h1 tabIndex={-1} className="break-words font-serif text-4xl sm:text-5xl">
          {title}
        </h1>
        {intro && <p className="max-w-2xl text-sm leading-relaxed text-muted">{intro}</p>}
      </header>
      {children}
    </div>
  )
}

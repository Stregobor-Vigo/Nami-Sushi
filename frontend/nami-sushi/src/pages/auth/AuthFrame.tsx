import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import Brand from '../../widgets/Brand'
import { Card, textLink } from '../../shared/ui/primitives'

export default function AuthFrame({
  title,
  intro,
  children,
  footer,
}: {
  title: string
  intro: string
  children: ReactNode
  footer: ReactNode
}) {
  return (
    <main className="auth-background grid min-h-dvh place-items-center px-5 py-9">
      <Card className="w-full max-w-md rounded-panel p-5 shadow-panel sm:p-11">
        <Brand />
        <h1 className="mt-8 text-3xl font-bold">{title}</h1>
        <p className="mt-3 mb-6 text-sm text-muted">{intro}</p>
        {children}
        <div className="mt-6 text-center text-sm text-muted">{footer}</div>
        <Link className={`${textLink} mt-4 flex justify-center text-sm`} to="/">
          Вернуться на главную
        </Link>
      </Card>
    </main>
  )
}

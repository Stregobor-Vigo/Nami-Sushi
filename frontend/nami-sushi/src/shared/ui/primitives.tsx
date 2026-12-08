import { useEffect, useId, useRef, useState } from 'react'
import type {
  ButtonHTMLAttributes,
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react'
import { AlertCircle, ArrowLeft, ArrowRight, ImageOff, LoaderCircle, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { formatPrice, isImageUrl, statusLabels, validQuantity } from '../lib/values'
import { normalizeError } from '../api/errors'
import type { OrderStatus } from '../api/contracts'

const button =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-sm px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-50'
export const primaryLink = `${button} bg-action text-white hover:bg-action-hover`
export const secondaryLink = `${button} border border-field-line text-ink hover:bg-raised`
export const textLink =
  'inline-flex min-h-6 items-center gap-2 text-accent underline-offset-4 hover:underline'
export const shell = 'mx-auto w-full max-w-shell px-5 sm:px-8 lg:px-16'
const field =
  'min-h-11 w-full min-w-0 rounded-md border border-field-line bg-raised px-3 py-2 text-base text-ink placeholder:text-muted disabled:opacity-60'
const variants = {
  primary: 'bg-action text-white hover:bg-action-hover',
  secondary: 'border border-field-line text-ink hover:bg-raised',
  ghost: 'text-accent hover:bg-raised',
  danger: 'border border-danger/65 text-danger hover:bg-danger/10',
}

export function Button({
  variant = 'primary',
  busy = false,
  className = '',
  children,
  disabled,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof variants; busy?: boolean }) {
  return (
    <button
      {...props}
      type={type}
      disabled={disabled || busy}
      aria-busy={busy}
      className={`${button} ${variants[variant]} ${className}`}
    >
      {busy && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {children}
    </button>
  )
}
export function IconButton({ className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement>) {
  return <Button variant="secondary" {...props} className={`min-w-11 px-2 ${className}`} />
}
export function Input({ className = '', ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return <input {...props} className={`${field} ${className}`} />
}
export function Textarea({
  className = '',
  ...props
}: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea rows={3} {...props} className={`${field} ${className}`} />
}
export function Select({ className = '', ...props }: SelectHTMLAttributes<HTMLSelectElement>) {
  return <select {...props} className={`${field} ${className}`} />
}
export function Checkbox({ children, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <label className="flex min-h-11 items-center gap-3 text-sm">
      <input {...props} type="checkbox" className="size-5 accent-accent" />
      {children}
    </label>
  )
}
export function FormField({
  label,
  error,
  id,
  children,
}: {
  label: string
  error?: string
  id: string
  children: ReactNode
}) {
  return (
    <div className="grid gap-2">
      <label htmlFor={id} className="text-sm font-semibold">
        {label}
      </label>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </div>
  )
}
export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <div className={`min-w-0 border border-line bg-surface ${className}`}>{children}</div>
}
export function Badge({
  children,
  tone = 'accent',
}: {
  children: ReactNode
  tone?: 'accent' | 'success' | 'muted'
}) {
  const color = {
    accent: 'bg-accent/10 text-accent',
    success: 'bg-success/10 text-success',
    muted: 'bg-raised text-muted',
  }
  return (
    <span className={`inline-flex rounded-sm px-2 py-1 text-xs font-semibold ${color[tone]}`}>
      {children}
    </span>
  )
}
export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return (
    <Badge tone={status === 'CANCELLED' ? 'muted' : status === 'COMPLETED' ? 'success' : 'accent'}>
      {statusLabels[status]}
    </Badge>
  )
}
export function Alert({
  children,
  tone = 'error',
}: {
  children: ReactNode
  tone?: 'error' | 'notice' | 'success'
}) {
  const color = {
    error: 'border-danger/40 bg-danger/10 text-danger',
    notice: 'border-warning/40 bg-warning/10 text-warning',
    success: 'border-success/40 bg-success/10 text-success',
  }
  return (
    <div
      role={tone === 'error' ? 'alert' : 'status'}
      className={`flex gap-2 rounded-md border p-3 text-sm ${color[tone]}`}
    >
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 break-words">{children}</div>
    </div>
  )
}
export function MutationError({ error, conflict }: { error: unknown; conflict?: string }) {
  if (!error) return null
  const failure = normalizeError(error)
  return failure.kind === 'abort' ? null : (
    <Alert>{failure.status === 409 && conflict ? conflict : failure.message}</Alert>
  )
}
export function ErrorState({ error, retry }: { error: unknown; retry?: () => unknown }) {
  const failure = normalizeError(error)
  if (failure.status === 404)
    return (
      <EmptyState
        title="Страница или ресурс не найдены"
        action={
          <Link to="/catalog" className={textLink}>
            Перейти в меню
          </Link>
        }
      />
    )
  if (failure.status === 403)
    return (
      <EmptyState
        title="Доступ запрещён"
        description={failure.message}
        action={
          <Link to="/" className={textLink}>
            На главную
          </Link>
        }
      />
    )
  return (
    <div className="grid justify-items-start gap-4">
      <Alert>{failure.message}</Alert>
      {retry && (
        <Button variant="secondary" onClick={retry}>
          Повторить
        </Button>
      )}
    </div>
  )
}
export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description?: string
  action?: ReactNode
}) {
  return (
    <div className="grid justify-items-center gap-3 border border-line bg-surface px-5 py-12 text-center">
      <h2 className="font-serif text-2xl">{title}</h2>
      {description && <p className="max-w-md text-sm text-muted">{description}</p>}
      {action}
    </div>
  )
}
export function Spinner({ label = 'Загрузка…' }: { label?: string }) {
  return (
    <p role="status" className="flex items-center gap-2 text-sm text-muted">
      <LoaderCircle aria-hidden className="size-4 animate-spin" />
      {label}
    </p>
  )
}
export function Skeleton({ cards = 3 }: { cards?: number }) {
  return (
    <div
      role="status"
      aria-label="Загрузка…"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3"
    >
      {Array.from({ length: cards }, (_, index) => (
        <div
          key={index}
          aria-hidden="true"
          className="h-56 animate-pulse border border-line bg-surface"
        />
      ))}
    </div>
  )
}
export function Pagination({
  page,
  total,
  onChange,
}: {
  page: number
  total: number
  onChange: (page: number) => void
}) {
  if (total <= 1 && page === 0) return null
  return (
    <nav aria-label="Страницы" className="flex items-center gap-3">
      <IconButton
        aria-label="Предыдущая страница"
        disabled={page === 0}
        onClick={() => onChange(page >= total ? Math.max(0, total - 1) : page - 1)}
      >
        <ArrowLeft aria-hidden size={18} />
      </IconButton>
      <span className="text-sm text-muted">
        {page + 1} / {Math.max(1, total)}
      </span>
      <IconButton
        aria-label="Следующая страница"
        disabled={page + 1 >= total}
        onClick={() => onChange(page + 1)}
      >
        <ArrowRight aria-hidden size={18} />
      </IconButton>
    </nav>
  )
}
export function PriceDisplay({ value }: { value: number }) {
  return <strong className="font-semibold tabular-nums">{formatPrice(value)}</strong>
}
export function ImageWithFallback({
  src,
  alt,
  priority = false,
  className = '',
}: {
  src: string
  alt: string
  priority?: boolean
  className?: string
}) {
  const [failedSrc, setFailedSrc] = useState('')
  return isImageUrl(src) && failedSrc !== src ? (
    <img
      src={src}
      alt={alt}
      loading={priority ? 'eager' : 'lazy'}
      fetchPriority={priority ? 'high' : undefined}
      decoding="async"
      referrerPolicy="no-referrer"
      className={`size-full object-cover ${className}`}
      onError={() => setFailedSrc(src)}
    />
  ) : (
    <div
      role="img"
      aria-label={`${alt}: изображение недоступно`}
      className="grid size-full place-items-center bg-raised text-muted"
    >
      <ImageOff aria-hidden size={32} />
    </div>
  )
}
export function QuantitySelector({
  value,
  onChange,
  disabled = false,
  name = 'Количество',
}: {
  value: number
  onChange: (value: number) => void
  disabled?: boolean
  name?: string
}) {
  return (
    <div className="inline-flex items-center gap-1" role="group" aria-label={name}>
      <IconButton
        aria-label={`Уменьшить: ${name}`}
        disabled={disabled || !validQuantity(value - 1)}
        onClick={() => onChange(value - 1)}
      >
        −
      </IconButton>
      <output className="w-8 text-center tabular-nums" aria-label={name}>
        {value}
      </output>
      <IconButton
        aria-label={`Увеличить: ${name}`}
        disabled={disabled || !validQuantity(value + 1)}
        onClick={() => onChange(value + 1)}
      >
        +
      </IconButton>
    </div>
  )
}

export function Dialog({
  title,
  children,
  onClose,
  drawer = false,
  busy = false,
}: {
  title: string
  children: ReactNode
  onClose: () => void
  drawer?: boolean
  busy?: boolean
}) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()
  useEffect(() => {
    const dialog = ref.current
    const previousFocus = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (previousFocus instanceof HTMLElement) {
        requestAnimationFrame(() => {
          if (previousFocus.isConnected && document.activeElement === document.body) {
            previousFocus.focus()
          }
        })
      }
    }
  }, [])
  const placement = drawer
    ? 'fixed inset-y-0 right-0 left-auto m-0 h-dvh max-h-none max-w-[90vw]'
    : 'm-auto max-h-[85dvh] max-w-[calc(100%-2rem)] rounded-panel'
  return (
    <dialog
      ref={ref}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        if (!busy) onClose()
      }}
      className={`${placement} w-full overflow-y-auto border border-line bg-surface p-5 text-ink shadow-panel backdrop:bg-black/65 sm:w-md sm:p-7`}
    >
      <div className="mb-5 flex items-center justify-between gap-3">
        <h2 id={titleId} className="font-serif text-2xl">
          {title}
        </h2>
        <IconButton aria-label="Закрыть" disabled={busy} onClick={onClose}>
          <X aria-hidden size={18} />
        </IconButton>
      </div>
      {children}
    </dialog>
  )
}
export function ConfirmDialog({
  title,
  description,
  confirmLabel,
  busy,
  error,
  conflict,
  onConfirm,
  onClose,
}: {
  title: string
  description: string
  confirmLabel: string
  busy: boolean
  error?: unknown
  conflict?: string
  onConfirm: () => void
  onClose: () => void
}) {
  return (
    <Dialog title={title} onClose={onClose} busy={busy}>
      <div className="grid gap-4">
        <p className="text-sm text-muted">{description}</p>
        <MutationError error={error} />
        {conflict && <Alert>{conflict}</Alert>}
        <div className="flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={onClose} disabled={busy}>
            Назад
          </Button>
          <Button variant="danger" onClick={onConfirm} busy={busy}>
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}
export function RadioGroup({
  legend,
  children,
  error,
  id,
}: {
  legend: string
  children: ReactNode
  error?: string
  id: string
}) {
  return (
    <fieldset className="grid gap-2" aria-describedby={error ? `${id}-error` : undefined}>
      <legend className="mb-2 text-sm font-semibold">{legend}</legend>
      {children}
      {error && (
        <p id={`${id}-error`} role="alert" className="text-sm text-danger">
          {error}
        </p>
      )}
    </fieldset>
  )
}

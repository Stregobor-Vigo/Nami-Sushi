import { useEffect } from 'react'
import { X } from 'lucide-react'
import { IconButton } from './primitives'

import { notify, useNotice } from './toast-store'

export function Toast() {
  const { message, sequence } = useNotice()
  useEffect(() => {
    if (!message) return
    const timer = setTimeout(() => notify(''), 4000)
    return () => clearTimeout(timer)
  }, [message, sequence])
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-3 bottom-3 z-30 flex justify-end"
    >
      {message && (
        <div className="pointer-events-auto flex max-w-sm items-center gap-3 rounded-md border border-line bg-raised px-3 py-2 shadow-panel">
          <p className="text-sm">{message}</p>
          <IconButton aria-label="Закрыть уведомление" onClick={() => notify('')}>
            <X size={16} aria-hidden />
          </IconButton>
        </div>
      )}
    </div>
  )
}

import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'
import { queryClient } from '../shared/api/query'
import { changeSession } from '../shared/api/session'
import { notify } from '../shared/ui/toast-store'
import { server } from './fixtures'

beforeAll(() => {
  server.listen({ onUnhandledFrame: 'error' })
  window.scrollTo = vi.fn()
  if (!HTMLDialogElement.prototype.showModal) {
    HTMLDialogElement.prototype.showModal = function () {
      this.open = true
    }
    HTMLDialogElement.prototype.close = function () {
      this.open = false
    }
  }
})
afterEach(() => {
  cleanup()
  changeSession(null)
  queryClient.clear()
  notify('')
  server.resetHandlers()
})
afterAll(() => server.close())

import { fireEvent, render, screen } from '@testing-library/react'
import { QueryClientProvider } from '@tanstack/react-query'
import { MemoryRouter } from 'react-router-dom'
import App from '../App'
import { keys, queryClient } from '../shared/api/query'
import { changeSession, useSessionStore } from '../shared/api/session'
import { admin, user } from './fixtures'
import userEvent from '@testing-library/user-event'

import TestLocation from './TestLocation'

export function renderPath(path: string, role?: 'user' | 'admin', restore = false) {
  if (role) {
    changeSession(`fixture-${role}`)
    if (!restore)
      queryClient.setQueryData(
        keys.profile(useSessionStore.getState().generation),
        role === 'admin' ? admin : user,
      )
  }
  return {
    events: userEvent.setup(),
    ...render(
      <QueryClientProvider client={queryClient}>
        <MemoryRouter initialEntries={[path]}>
          <App />
          <TestLocation />
        </MemoryRouter>
      </QueryClientProvider>,
    ),
  }
}
export function fill(label: string | RegExp, value: string) {
  const input = screen.getByLabelText(label, { exact: typeof label === 'string' })
  fireEvent.change(input, { target: { value } })
  return input
}

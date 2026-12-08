import { create } from 'zustand'
import { keys, queryClient } from './query'

const storageKey = 'nami.session'
interface SessionState {
  token: string | null
  generation: number
  expired: boolean
}

function restore(): string | null {
  try {
    globalThis.localStorage?.removeItem('accessToken')
    globalThis.localStorage?.removeItem('nami-auth')
    return globalThis.sessionStorage?.getItem(storageKey) ?? null
  } catch {
    return null
  }
}

export const useSessionStore = create<SessionState>(() => ({
  token: restore(),
  generation: 0,
  expired: false,
}))

export function changeSession(token: string | null, expired = false) {
  void queryClient.cancelQueries({ queryKey: keys.privateRoot })
  queryClient.removeQueries({ queryKey: keys.privateRoot })
  queryClient.getMutationCache().clear()
  try {
    if (token) globalThis.sessionStorage?.setItem(storageKey, token)
    else globalThis.sessionStorage?.removeItem(storageKey)
  } catch {
    // Session remains available in memory when storage is blocked.
  }
  useSessionStore.setState((state) => ({ token, expired, generation: state.generation + 1 }))
}

export function expireSession(generation: number) {
  const state = useSessionStore.getState()
  if (state.token && state.generation === generation) changeSession(null, true)
}

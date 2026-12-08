import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { keys, queryClient } from '../../shared/api/query'
import { changeSession, useSessionStore } from '../../shared/api/session'
import type { LoginRequest } from '../../shared/api/contracts'

export function useSession() {
  const { generation, token, expired } = useSessionStore()
  const profile = useQuery({
    queryKey: token ? keys.profile(generation) : ['public', 'anonymous-profile'],
    queryFn: ({ signal }) => api.profile(signal),
    enabled: Boolean(token),
  })
  const user = token ? profile.data : undefined
  return {
    token,
    expired,
    user,
    profile,
    scope: user ? { userId: user.id, generation } : undefined,
  }
}

export async function signIn(data: LoginRequest) {
  const { token, user } = await api.login(data)
  changeSession(token)
  queryClient.setQueryData(keys.profile(useSessionStore.getState().generation), user)
}

export function signOut() {
  changeSession(null)
}

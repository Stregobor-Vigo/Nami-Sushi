import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import { keys, queryClient, type Scope } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'

export const useAddresses = (scope: Scope) =>
  useQuery({
    queryKey: keys.addresses(scope),
    queryFn: ({ signal }) => api.addresses(signal),
  })
export const useAddress = (scope: Scope, id: number) =>
  useQuery({
    queryKey: keys.address(scope, id),
    queryFn: ({ signal }) => api.address(id, signal),
  })
export function refreshAddresses(scope: Scope) {
  if (scope.generation === useSessionStore.getState().generation) {
    return queryClient.invalidateQueries({ queryKey: keys.addresses(scope) })
  }
}

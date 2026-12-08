import { useQuery } from '@tanstack/react-query'
import { api, type PageParams } from '../../shared/api/client'
import type { OrderResponseDto } from '../../shared/api/contracts'
import { keys, queryClient, type Scope } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'

export const useOrders = (scope: Scope, params: PageParams, admin: boolean) =>
  useQuery({
    queryKey: keys.orders(scope, params, admin),
    queryFn: ({ signal }) => (admin ? api.adminOrders(params, signal) : api.orders(params, signal)),
  })
export const useOrder = (scope: Scope, id: number, admin: boolean) =>
  useQuery({
    queryKey: keys.order(scope, id, admin),
    queryFn: ({ signal }) => (admin ? api.adminOrder(id, signal) : api.order(id, signal)),
  })

export async function refreshOrder(scope: Scope, order: OrderResponseDto, admin = false) {
  const generation = scope.generation
  if (useSessionStore.getState().generation !== generation) return
  const key = keys.order(scope, order.id, admin)
  await queryClient.cancelQueries({ queryKey: key })
  if (useSessionStore.getState().generation !== generation) return
  queryClient.setQueryData(key, order)
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: [...keys.ordersRoot(scope, admin), 'list'] }),
    queryClient.invalidateQueries({ queryKey: keys.ordersRoot(scope, !admin) }),
  ])
}

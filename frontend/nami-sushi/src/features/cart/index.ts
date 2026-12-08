import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import type { CartResponseDto } from '../../shared/api/contracts'
import { keys, queryClient, type Scope } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'
import { notify } from '../../shared/ui/toast-store'

const anonymous = ['public', 'anonymous-cart'] as const
export const useCart = (scope?: Scope) =>
  useQuery({
    queryKey: scope ? keys.cartRoot(scope) : anonymous,
    queryFn: ({ signal }) => api.cart(signal),
    enabled: Boolean(scope),
  })
type CartAction =
  | { type: 'add'; productId: number; quantity: number }
  | { type: 'update'; id: number; quantity: number }
  | { type: 'delete'; id: number }
  | { type: 'clear' }

export function useCartMutation(scope?: Scope) {
  const key = scope ? keys.cartRoot(scope) : anonymous
  const current = () => scope?.generation === useSessionStore.getState().generation
  return useMutation<CartResponseDto | void, unknown, CartAction>({
    scope: { id: `cart-${scope?.generation}` },
    mutationFn: (action) => {
      if (!current()) return Promise.resolve()
      switch (action.type) {
        case 'add':
          return api.addItem({ productId: action.productId, quantity: action.quantity })
        case 'update':
          return api.updateItem(action.id, { quantity: action.quantity })
        case 'delete':
          return api.deleteItem(action.id)
        case 'clear':
          return api.clearCart()
      }
    },
    onMutate: () => queryClient.cancelQueries({ queryKey: key }),
    onSuccess: async (result, action) => {
      if (!current()) return
      if (result) queryClient.setQueryData(key, result)
      else await queryClient.invalidateQueries({ queryKey: key })
      if (!current()) return
      if (action.type === 'add') notify('Товар добавлен в корзину.')
      if (action.type === 'delete') notify('Позиция удалена.')
      if (action.type === 'clear') notify('Корзина очищена.')
    },
    onError: () => {
      if (current()) return queryClient.invalidateQueries({ queryKey: key })
    },
  })
}

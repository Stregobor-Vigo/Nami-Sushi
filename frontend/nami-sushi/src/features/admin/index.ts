import { keys, queryClient, type Scope } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'

export async function refreshInventory(scope: Scope, id?: number) {
  const allowed = scope.generation === useSessionStore.getState().generation
  if (!allowed) return
  await Promise.all([
    queryClient.invalidateQueries({ queryKey: keys.categories }),
    queryClient.invalidateQueries({ queryKey: keys.productsRoot }),
    queryClient.invalidateQueries({
      queryKey: id === undefined ? ['public', 'product'] : keys.product(id),
    }),
    queryClient.invalidateQueries({ queryKey: keys.cartRoot(scope) }),
  ])
}

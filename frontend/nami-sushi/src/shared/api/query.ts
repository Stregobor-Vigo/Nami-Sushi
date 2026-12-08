import { QueryClient } from '@tanstack/react-query'
import { normalizeError } from './errors'
import type { PageParams, ProductParams } from './contracts'

export interface Scope {
  generation: number
  userId: number
}

export const keys = {
  categories: ['public', 'categories'] as const,
  productsRoot: ['public', 'products'] as const,
  products: (params: ProductParams) => ['public', 'products', params] as const,
  product: (id: number) => ['public', 'product', id] as const,
  reviewsRoot: (id: number) => ['public', 'reviews', id] as const,
  reviews: (id: number, params: PageParams) => ['public', 'reviews', id, params] as const,
  privateRoot: ['private'] as const,
  profile: (generation: number) => ['private', generation, 'profile'] as const,
  cartRoot: (scope: Scope) => ['private', scope.generation, scope.userId, 'cart'] as const,
  addresses: (scope: Scope) => ['private', scope.generation, scope.userId, 'addresses'] as const,
  address: (scope: Scope, id: number) => [...keys.addresses(scope), id] as const,
  ordersRoot: (scope: Scope, admin = false) =>
    ['private', scope.generation, scope.userId, admin ? 'admin-orders' : 'orders'] as const,
  orders: (scope: Scope, params: PageParams, admin = false) =>
    [...keys.ordersRoot(scope, admin), 'list', params] as const,
  order: (scope: Scope, id: number, admin = false) =>
    [...keys.ordersRoot(scope, admin), 'detail', id] as const,
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: (failureCount, error) => {
        const failure = normalizeError(error)
        return (
          failureCount < 1 &&
          (failure.kind === 'network' || failure.kind === 'timeout' || (failure.status ?? 0) >= 500)
        )
      },
    },
    mutations: { retry: false },
  },
})

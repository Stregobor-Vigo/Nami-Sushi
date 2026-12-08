import { useQuery } from '@tanstack/react-query'
import { api } from '../../shared/api/client'
import type { PageParams, ProductParams } from '../../shared/api/client'
import { keys } from '../../shared/api/query'

export const useCategories = () =>
  useQuery({ queryKey: keys.categories, queryFn: ({ signal }) => api.categories(signal) })
export const useProducts = (params: ProductParams) =>
  useQuery({
    queryKey: keys.products(params),
    queryFn: ({ signal }) => api.products(params, signal),
  })
export const useProduct = (id: number) =>
  useQuery({
    queryKey: keys.product(id),
    queryFn: ({ signal }) => api.product(id, signal),
  })
export const useReviews = (id: number, params: PageParams) =>
  useQuery({
    queryKey: keys.reviews(id, params),
    queryFn: ({ signal }) => api.reviews(id, params, signal),
  })

import axios from 'axios'
import { apiBase } from '../config/config'
import { ApiError, normalizeError } from './errors'
import { expireSession, useSessionStore } from './session'
import type {
  AddCartItemRequest,
  AddressRequest,
  AddressResponseDto,
  AuthResponseDto,
  CartResponseDto,
  CategoryRequest,
  CategoryResponseDto,
  CreateOrderRequest,
  LoginRequest,
  OrderResponseDto,
  PageResponseDto,
  ProductRequest,
  ProductResponseDto,
  RegisterRequest,
  ReviewRequest,
  ReviewResponseDto,
  UpdateCartItemRequest,
  UpdateOrderStatusRequest,
  UpdateProfileRequest,
  UserResponseDto,
} from './contracts'

import type { PageParams, ProductParams } from './contracts'
export type { PageParams, ProductParams } from './contracts'
const http = axios.create({
  baseURL: apiBase,
  timeout: 10_000,
  headers: { Accept: 'application/json' },
})

async function request<T>(
  method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE',
  url: string,
  options: {
    auth?: boolean
    params?: ProductParams
    data?: object
    signal?: AbortSignal
    empty?: boolean
  } = {},
): Promise<T> {
  const { token, generation } = useSessionStore.getState()
  try {
    const response = await http.request<T>({
      method,
      url,
      params: options.params,
      data: options.data,
      signal: options.signal,
      headers: options.auth && token ? { Authorization: `Bearer ${token}` } : undefined,
    })
    if (options.auth && generation !== useSessionStore.getState().generation)
      throw new ApiError('abort', 'Сессия изменилась.')
    if (
      !options.empty &&
      (response.data == null || response.data === '' || typeof response.data !== 'object')
    ) {
      throw new ApiError('unexpected', 'Сервер вернул неожиданный ответ.')
    }
    return response.data
  } catch (error) {
    const failure = normalizeError(error)
    if (options.auth && failure.status === 401) expireSession(generation)
    throw failure
  }
}
const read = <T>(url: string, signal?: AbortSignal, auth = false, params?: ProductParams) =>
  request<T>('GET', url, { signal, auth, params })
const write = <T>(method: 'POST' | 'PUT' | 'PATCH', url: string, data?: object) =>
  request<T>(method, url, { auth: true, data })
const remove = async (url: string) => {
  await request<void>('DELETE', url, { auth: true, empty: true })
}

export const api = {
  register: async (data: RegisterRequest) => {
    await request<void>('POST', '/auth/register', { data, empty: true })
  },
  login: (data: LoginRequest) => request<AuthResponseDto>('POST', '/auth/login', { data }),
  profile: (signal?: AbortSignal) => read<UserResponseDto>('/users/me', signal, true),
  updateProfile: (data: UpdateProfileRequest) => write<UserResponseDto>('PATCH', '/users/me', data),
  categories: (signal?: AbortSignal) => read<CategoryResponseDto[]>('/categories', signal),
  products: (params: ProductParams, signal?: AbortSignal) =>
    read<PageResponseDto<ProductResponseDto>>('/products', signal, false, params),
  product: (id: number, signal?: AbortSignal) =>
    read<ProductResponseDto>(`/products/${id}`, signal),
  reviews: (id: number, params: PageParams, signal?: AbortSignal) =>
    read<PageResponseDto<ReviewResponseDto>>(`/products/${id}/reviews`, signal, false, params),
  postReview: (id: number, data: ReviewRequest) =>
    write<ReviewResponseDto>('POST', `/products/${id}/reviews`, data),
  addresses: (signal?: AbortSignal) => read<AddressResponseDto[]>('/addresses', signal, true),
  address: (id: number, signal?: AbortSignal) =>
    read<AddressResponseDto>(`/addresses/${id}`, signal, true),
  createAddress: (data: AddressRequest) => write<AddressResponseDto>('POST', '/addresses', data),
  updateAddress: (id: number, data: AddressRequest) =>
    write<AddressResponseDto>('PUT', `/addresses/${id}`, data),
  deleteAddress: (id: number) => remove(`/addresses/${id}`),
  cart: (signal?: AbortSignal) => read<CartResponseDto>('/cart', signal, true),
  addItem: (data: AddCartItemRequest) => write<CartResponseDto>('POST', '/cart/items', data),
  updateItem: (id: number, data: UpdateCartItemRequest) =>
    write<CartResponseDto>('PATCH', `/cart/items/${id}`, data),
  deleteItem: (id: number) => remove(`/cart/items/${id}`),
  clearCart: () => remove('/cart/items'),
  createOrder: (data: CreateOrderRequest) => write<OrderResponseDto>('POST', '/orders', data),
  orders: (params: PageParams, signal?: AbortSignal) =>
    read<PageResponseDto<OrderResponseDto>>('/orders', signal, true, params),
  order: (id: number, signal?: AbortSignal) =>
    read<OrderResponseDto>(`/orders/${id}`, signal, true),
  cancelOrder: (id: number) => write<OrderResponseDto>('POST', `/orders/${id}/cancel`),
  createProduct: (data: ProductRequest) =>
    write<ProductResponseDto>('POST', '/admin/products', data),
  updateProduct: (id: number, data: ProductRequest) =>
    write<ProductResponseDto>('PUT', `/admin/products/${id}`, data),
  deleteProduct: (id: number) => remove(`/admin/products/${id}`),
  createCategory: (data: CategoryRequest) =>
    write<CategoryResponseDto>('POST', '/admin/categories', data),
  updateCategory: (id: number, data: CategoryRequest) =>
    write<CategoryResponseDto>('PUT', `/admin/categories/${id}`, data),
  deleteCategory: (id: number) => remove(`/admin/categories/${id}`),
  adminOrders: (params: PageParams, signal?: AbortSignal) =>
    read<PageResponseDto<OrderResponseDto>>('/admin/orders', signal, true, params),
  adminOrder: (id: number, signal?: AbortSignal) =>
    read<OrderResponseDto>(`/admin/orders/${id}`, signal, true),
  updateOrderStatus: (id: number, data: UpdateOrderStatusRequest) =>
    write<OrderResponseDto>('PATCH', `/admin/orders/${id}/status`, data),
}

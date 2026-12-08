import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { api } from '../shared/api/client'
import { changeSession, useSessionStore } from '../shared/api/session'
import {
  address,
  cart,
  category,
  endpoint,
  error,
  order,
  page,
  product,
  review,
  server,
  user,
} from './fixtures'

const register = { username: 'anna', email: user.email, name: user.name, password: 'Strong123' }
const login = { usernameOrEmail: 'anna', password: 'Strong123' }
const addressData = {
  city: address.city,
  street: address.street,
  building: address.building,
  apartment: null,
}
const productData = {
  name: product.name,
  description: product.description,
  weight: product.weight,
  categoryId: category.id,
  imageUrl: product.imageUrl,
  price: product.price,
  available: true,
}
type Row = [string, string, boolean, () => Promise<unknown>, unknown, (object | undefined)?]
const operations: Row[] = [
  ['POST', '/auth/register', false, () => api.register(register), undefined, register],
  ['POST', '/auth/login', false, () => api.login(login), { token: 'token', user }, login],
  ['GET', '/users/me', true, () => api.profile(), user],
  [
    'PATCH',
    '/users/me',
    true,
    () => api.updateProfile({ name: 'Анна', phone: null }),
    user,
    { name: 'Анна', phone: null },
  ],
  ['GET', '/categories', false, () => api.categories(), [category]],
  [
    'GET',
    '/products',
    false,
    () => api.products({ name: 'ролл', categoryId: 2, page: 0, size: 12 }),
    page([product]),
  ],
  ['GET', '/products/7', false, () => api.product(7), product],
  ['GET', '/products/7/reviews', false, () => api.reviews(7, { page: 0 }), page([review])],
  [
    'POST',
    '/products/7/reviews',
    true,
    () => api.postReview(7, { rating: 5 }),
    review,
    { rating: 5 },
  ],
  ['GET', '/addresses', true, () => api.addresses(), [address]],
  ['GET', '/addresses/3', true, () => api.address(3), address],
  ['POST', '/addresses', true, () => api.createAddress(addressData), address, addressData],
  ['PUT', '/addresses/3', true, () => api.updateAddress(3, addressData), address, addressData],
  ['DELETE', '/addresses/3', true, () => api.deleteAddress(3), undefined],
  ['GET', '/cart', true, () => api.cart(), cart],
  [
    'POST',
    '/cart/items',
    true,
    () => api.addItem({ productId: 7, quantity: 2 }),
    cart,
    { productId: 7, quantity: 2 },
  ],
  [
    'PATCH',
    '/cart/items/23',
    true,
    () => api.updateItem(23, { quantity: 4 }),
    cart,
    { quantity: 4 },
  ],
  ['DELETE', '/cart/items/23', true, () => api.deleteItem(23), undefined],
  ['DELETE', '/cart/items', true, () => api.clearCart(), undefined],
  [
    'POST',
    '/orders',
    true,
    () => api.createOrder({ addressId: 3, comment: null }),
    order,
    { addressId: 3, comment: null },
  ],
  ['GET', '/orders', true, () => api.orders({ page: 0 }), page([order])],
  ['GET', '/orders/18', true, () => api.order(18), order],
  ['POST', '/orders/18/cancel', true, () => api.cancelOrder(18), order],
  ['POST', '/admin/products', true, () => api.createProduct(productData), product, productData],
  ['PUT', '/admin/products/7', true, () => api.updateProduct(7, productData), product, productData],
  ['DELETE', '/admin/products/7', true, () => api.deleteProduct(7), undefined],
  [
    'POST',
    '/admin/categories',
    true,
    () => api.createCategory({ name: 'Роллы' }),
    category,
    { name: 'Роллы' },
  ],
  [
    'PUT',
    '/admin/categories/2',
    true,
    () => api.updateCategory(2, { name: 'Роллы' }),
    category,
    { name: 'Роллы' },
  ],
  ['DELETE', '/admin/categories/2', true, () => api.deleteCategory(2), undefined],
  ['GET', '/admin/orders', true, () => api.adminOrders({ page: 0 }), page([order])],
  ['GET', '/admin/orders/18', true, () => api.adminOrder(18), order],
  [
    'PATCH',
    '/admin/orders/18/status',
    true,
    () => api.updateOrderStatus(18, { status: 'CONFIRMED' }),
    order,
    { status: 'CONFIRMED' },
  ],
]
describe('Контракт Axios', () => {
  it.each(operations)('%s %s', async (method, path, auth, invoke, response, requestPayload) => {
    changeSession('fixture')
    let called = false
    server.use(
      http.all(endpoint(path), async ({ request }) => {
        called = true
        expect(request.method).toBe(method)
        expect(request.headers.get('Authorization')).toBe(auth ? 'Bearer fixture' : null)
        if (requestPayload) expect(await request.json()).toEqual(requestPayload)
        else expect(await request.text()).toBe('')
        if (path === '/products')
          expect(Object.fromEntries(new URL(request.url).searchParams)).toEqual({
            name: 'ролл',
            categoryId: '2',
            page: '0',
            size: '12',
          })
        if (response === undefined)
          return new HttpResponse(null, { status: method === 'DELETE' ? 204 : 201 })
        return HttpResponse.json(response)
      }),
    )
    expect(await invoke()).toEqual(response)
    expect(called).toBe(true)
  })

  it.each([400, 403, 404, 405, 406, 409, 415, 500])(
    'нормализует HTTP %s без выхода',
    async (status) => {
      changeSession('fixture')
      server.use(http.get(endpoint('/cart'), () => error(status, 'Sensitive stack')))
      await expect(api.cart()).rejects.toMatchObject({
        status,
        kind: 'http',
        format: 'error-response',
      })
      expect(useSessionStore.getState().token).toBe('fixture')
    },
  )
  it('обрабатывает ProblemDetail, пустой HTTP ответ и неожиданный HTML', async () => {
    server.use(
      http.get(endpoint('/categories'), () =>
        HttpResponse.json(
          { detail: 'Bad', status: 400 },
          { status: 400, headers: { 'Content-Type': 'application/problem+json' } },
        ),
      ),
    )
    await expect(api.categories()).rejects.toMatchObject({ status: 400, format: 'problem-detail' })
    server.use(http.get(endpoint('/categories'), () => new HttpResponse(null, { status: 406 })))
    await expect(api.categories()).rejects.toMatchObject({ status: 406 })
    server.use(http.get(endpoint('/categories'), () => HttpResponse.html('<h1>not JSON</h1>')))
    await expect(api.categories()).rejects.toMatchObject({ kind: 'unexpected' })
  })
  it('различает 401 входа и защищённого запроса', async () => {
    changeSession('fixture')
    server.use(
      http.post(endpoint('/auth/login'), () => error(401, 'Invalid credentials')),
      http.get(endpoint('/cart'), () => error(401, 'Bearer token required')),
    )
    await expect(api.login(login)).rejects.toMatchObject({ message: 'Проверьте логин и пароль.' })
    expect(useSessionStore.getState().token).toBe('fixture')
    await expect(api.cart()).rejects.toMatchObject({ status: 401 })
    expect(useSessionStore.getState().token).toBeNull()
  })
  it('прерывает чтение через AbortSignal', async () => {
    server.use(
      http.get(endpoint('/categories'), async () => {
        await delay(80)
        return HttpResponse.json([])
      }),
    )
    const controller = new AbortController()
    const result = api.categories(controller.signal)
    controller.abort()
    await expect(result).rejects.toMatchObject({ kind: 'abort' })
  })
})

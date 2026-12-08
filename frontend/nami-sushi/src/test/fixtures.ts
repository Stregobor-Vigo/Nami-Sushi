import { HttpResponse, http } from 'msw'
import { setupServer } from 'msw/node'
import type {
  AddressResponseDto,
  CartResponseDto,
  CategoryResponseDto,
  OrderResponseDto,
  PageResponseDto,
  ProductResponseDto,
  ReviewResponseDto,
  UserResponseDto,
} from '../shared/api/contracts'

export const user: UserResponseDto = {
  id: 11,
  username: 'anna',
  name: 'Анна',
  email: 'anna@example.test',
  phone: null,
  role: 'ROLE_USER',
}
export const admin: UserResponseDto = { ...user, id: 12, username: 'admin', role: 'ROLE_ADMIN' }
export const category: CategoryResponseDto = { id: 2, name: 'Роллы' }
export const product: ProductResponseDto = {
  id: 7,
  name: 'Ролл с лососем',
  category,
  description: 'Рис и лосось',
  price: 12.5,
  weight: 240,
  imageUrl: 'https://example.test/roll.webp',
  available: true,
}
export const address: AddressResponseDto = {
  id: 3,
  city: 'Минск',
  street: 'Центральная',
  building: '12',
  apartment: null,
}
export const cart: CartResponseDto = {
  id: 6,
  items: [
    {
      id: 23,
      productId: 7,
      productName: product.name,
      quantity: 2,
      unitPrice: 12.5,
      total: 25,
      available: true,
    },
  ],
  total: 25,
}
export const order: OrderResponseDto = {
  id: 18,
  userId: user.id,
  status: 'CREATED',
  createdAt: '2026-12-08T10:00:00Z',
  address,
  comment: 'Позвоните',
  total: 25,
  items: [{ productId: 7, productName: product.name, unitPrice: 12.5, quantity: 2 }],
}
export const review: ReviewResponseDto = {
  id: 19,
  username: 'anna',
  rating: 5,
  comment: 'Понравилось',
  createdAt: '2026-12-08T10:00:00Z',
}

export function page<T>(
  content: T[],
  position = 0,
  totalPages = Number(content.length > 0),
): PageResponseDto<T> {
  return {
    content,
    page: position,
    size: 12,
    totalElements: content.length * totalPages,
    totalPages,
  }
}
export const endpoint = (path: string) => `*/api/v1${path}`
export const error = (status: number, message = 'Error') =>
  HttpResponse.json(
    { timestamp: '2026-12-08T10:00:00Z', status, error: 'Error', message },
    { status },
  )
export const noContent = () => new HttpResponse(null, { status: 204 })

export const server = setupServer(
  http.get(endpoint('/categories'), () => HttpResponse.json([category])),
  http.get(endpoint('/products'), () => HttpResponse.json(page([product]))),
  http.get(endpoint('/products/7'), () => HttpResponse.json(product)),
  http.get(endpoint('/products/7/reviews'), () => HttpResponse.json(page<ReviewResponseDto>([]))),
  http.get(endpoint('/users/me'), ({ request }) => {
    const token = request.headers.get('Authorization')
    return token ? HttpResponse.json(token === 'Bearer fixture-admin' ? admin : user) : error(401)
  }),
  http.get(endpoint('/cart'), () => HttpResponse.json(cart)),
  http.get(endpoint('/addresses'), () => HttpResponse.json([address])),
  http.get(endpoint('/addresses/3'), () => HttpResponse.json(address)),
  http.get(endpoint('/orders'), () => HttpResponse.json(page([order]))),
  http.get(endpoint('/orders/18'), () => HttpResponse.json(order)),
  http.get(endpoint('/admin/orders'), () => HttpResponse.json(page([order]))),
  http.get(endpoint('/admin/orders/18'), () => HttpResponse.json(order)),
)

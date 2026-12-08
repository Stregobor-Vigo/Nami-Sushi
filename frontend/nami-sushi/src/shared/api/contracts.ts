export type Int64 = number
export type Decimal = number
export type IsoInstant = string
export type Role = 'ROLE_USER' | 'ROLE_ADMIN'
export type OrderStatus =
  'CREATED' | 'CONFIRMED' | 'PREPARING' | 'DELIVERING' | 'COMPLETED' | 'CANCELLED'

export interface RegisterRequest {
  username: string
  email: string
  password: string
  name: string
}

export interface LoginRequest {
  usernameOrEmail: string
  password: string
}

export interface UpdateProfileRequest {
  name: string
  phone?: string | null
}

export interface AddressRequest {
  city: string
  street: string
  building: string
  apartment?: string | null
}

export interface AddCartItemRequest {
  productId: Int64
  quantity: number
}

export interface UpdateCartItemRequest {
  quantity: number
}

export interface CreateOrderRequest {
  addressId: Int64
  comment?: string | null
}

export interface ReviewRequest {
  rating: number
  comment?: string | null
}

export interface CategoryRequest {
  name: string
}

export interface ProductRequest {
  name: string
  description: string
  price: Decimal
  weight: number
  imageUrl: string
  categoryId: Int64
  available: boolean
}

export interface UpdateOrderStatusRequest {
  status: OrderStatus
}

export interface UserResponseDto {
  id: Int64
  username: string
  email: string
  name: string
  phone: string | null
  role: Role
}

export interface AuthResponseDto {
  token: string
  user: UserResponseDto
}

export interface CategoryResponseDto {
  id: Int64
  name: string
}

export interface ProductResponseDto {
  id: Int64
  name: string
  description: string
  price: Decimal
  weight: number
  imageUrl: string
  category: CategoryResponseDto
  available: boolean
}

export interface DeliveryAddressDto {
  city: string
  street: string
  building: string
  apartment: string | null
}

export interface AddressResponseDto extends DeliveryAddressDto {
  id: Int64
}

export interface CartItemResponseDto {
  id: Int64
  productId: Int64
  productName: string
  unitPrice: Decimal
  quantity: number
  total: Decimal
  available: boolean
}

export interface CartResponseDto {
  id: Int64
  items: CartItemResponseDto[]
  total: Decimal
}

export interface OrderItemResponseDto {
  productId: Int64
  productName: string
  unitPrice: Decimal
  quantity: number
}

export interface OrderResponseDto {
  id: Int64
  userId: Int64
  status: OrderStatus
  createdAt: IsoInstant
  address: DeliveryAddressDto
  comment: string | null
  items: OrderItemResponseDto[]
  total: Decimal
}

export interface ReviewResponseDto {
  id: Int64
  username: string
  rating: number
  comment: string | null
  createdAt: IsoInstant
}

export interface PageResponseDto<T> {
  content: T[]
  page: number
  size: number
  totalElements: Int64
  totalPages: number
}

export interface ErrorResponse {
  timestamp: IsoInstant
  status: number
  error: string
  message: string
}

export interface MvcProblemDetail {
  type?: string
  title?: string
  status?: number
  detail?: string
  instance?: string
}

export interface PageParams {
  page?: number
  size?: number
}
export interface ProductParams extends PageParams {
  categoryId?: number
  name?: string
}

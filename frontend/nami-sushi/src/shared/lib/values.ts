import type { DeliveryAddressDto, OrderStatus } from '../api/contracts'
import { currency, weightUnit } from '../config/config'

export const isId = (value: number) => Number.isSafeInteger(value) && value > 0
export function readId(value: string | null | undefined) {
  if (!value || !/^\d+$/.test(value)) return undefined
  const parsed = Number(value)
  return isId(parsed) ? parsed : undefined
}

export function readPage(value: string | null) {
  return value !== null && /^\d+$/.test(value) && Number(value) <= 2147483647 ? Number(value) : 0
}

export const validQuantity = (value: number) => Number.isInteger(value) && value >= 1 && value <= 99
export const utf8Length = (value: string) => new TextEncoder().encode(value).length

const number = new Intl.NumberFormat('ru-BY', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
})
const dateTime = new Intl.DateTimeFormat('ru-BY', { dateStyle: 'medium', timeStyle: 'short' })
export const formatPrice = (value: number) => `${number.format(value)}\u00a0${currency}`
export const formatWeight = (value: number) => `${value}\u00a0${weightUnit}`
export const formatDate = (value: string) => {
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? dateTime.format(date) : 'Дата неизвестна'
}
export const formatAddress = (value: DeliveryAddressDto) =>
  [value.city, value.street, value.building, value.apartment ? `кв. ${value.apartment}` : null]
    .filter(Boolean)
    .join(', ')

export const statusLabels: Record<OrderStatus, string> = {
  CREATED: 'Создан',
  CONFIRMED: 'Подтверждён',
  PREPARING: 'Готовится',
  DELIVERING: 'В доставке',
  COMPLETED: 'Завершён',
  CANCELLED: 'Отменён',
}
export const orderSteps = [
  'CREATED',
  'CONFIRMED',
  'PREPARING',
  'DELIVERING',
  'COMPLETED',
] satisfies OrderStatus[]
export const transitions: Record<OrderStatus, OrderStatus[]> = {
  CREATED: ['CONFIRMED', 'CANCELLED'],
  CONFIRMED: ['PREPARING', 'CANCELLED'],
  PREPARING: ['DELIVERING'],
  DELIVERING: ['COMPLETED'],
  COMPLETED: [],
  CANCELLED: [],
}

export function safeReturnPath(value: unknown) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//')) return '/'
  if (Array.from(value).some((character) => character === '\\' || character.charCodeAt(0) <= 32))
    return '/'
  const path = value.split(/[?#]/)[0]
  return path === '/login' || path === '/register' ? '/' : value
}

export function isImageUrl(value: string) {
  if (!/^https?:\/\/[^\s]+$/.test(value)) return false
  try {
    const url = new URL(value)
    return Boolean(url.hostname) && !url.username && !url.password
  } catch {
    return false
  }
}

export function returnState(value: unknown) {
  if (typeof value !== 'object' || value === null) return { from: '/', registered: false }
  return {
    from: 'from' in value ? safeReturnPath(value.from) : '/',
    registered: 'registered' in value && value.registered === true,
  }
}

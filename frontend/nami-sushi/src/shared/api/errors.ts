import { isAxiosError } from 'axios'
import type { ErrorResponse, MvcProblemDetail } from './contracts'

type FailureKind = 'http' | 'network' | 'timeout' | 'abort' | 'unexpected'
const messages: Record<number, string> = {
  400: 'Проверьте введённые данные.',
  401: 'Войдите в аккаунт.',
  403: 'У вас нет доступа к этому действию.',
  404: 'Запрошенные данные не найдены.',
  405: 'Операция недоступна.',
  406: 'Ответ сервера имеет неподдерживаемый формат.',
  409: 'Данные изменились или уже существуют. Проверьте актуальное состояние.',
  415: 'Сервер не поддерживает формат запроса.',
}
const business: Record<string, string> = {
  'Invalid credentials': 'Проверьте логин и пароль.',
  'Username or email already in use': 'Этот логин или email уже используется.',
  'Password must be at most 72 UTF-8 bytes': 'Пароль должен занимать не более 72 байт UTF-8.',
  'Quantity cannot exceed 99': 'В корзине может быть до 99 единиц одного товара.',
  'Product is unavailable': 'Товар сейчас недоступен.',
  'Cart is empty': 'Корзина пуста.',
  'Cart contains unavailable products': 'Удалите недоступные позиции из корзины.',
  'Invalid order status transition': 'Статус заказа изменился. Проверьте доступные действия.',
}
function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}
function isErrorResponse(value: unknown): value is ErrorResponse {
  return (
    isRecord(value) &&
    typeof value.timestamp === 'string' &&
    typeof value.status === 'number' &&
    typeof value.error === 'string' &&
    typeof value.message === 'string'
  )
}
function isProblemDetail(value: unknown): value is MvcProblemDetail {
  return (
    isRecord(value) &&
    typeof value.status === 'number' &&
    (typeof value.detail === 'string' || typeof value.title === 'string')
  )
}
export class ApiError extends Error {
  readonly kind: FailureKind
  readonly status?: number
  readonly format?: 'error-response' | 'problem-detail'

  constructor(
    kind: FailureKind,
    message: string,
    status?: number,
    format?: 'error-response' | 'problem-detail',
  ) {
    super(message)
    this.name = 'ApiError'
    this.kind = kind
    this.status = status
    this.format = format
  }
}

export function normalizeError(error: unknown): ApiError {
  if (error instanceof ApiError) return error
  if (!isAxiosError<unknown>(error))
    return new ApiError('unexpected', 'Произошла ошибка. Попробуйте ещё раз.')
  if (error.code === 'ERR_CANCELED') return new ApiError('abort', 'Запрос отменён.')
  if (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT') {
    return new ApiError('timeout', 'Сервер не ответил вовремя.')
  }
  if (!error.response)
    return new ApiError('network', 'Нет связи с сервером. Проверьте подключение.')
  const { status, data } = error.response
  const errorResponse = isErrorResponse(data)
  const format = errorResponse
    ? 'error-response'
    : isProblemDetail(data)
      ? 'problem-detail'
      : undefined
  const knownMessage =
    errorResponse && status < 500 && Object.hasOwn(business, data.message)
      ? business[data.message]
      : undefined
  return new ApiError(
    'http',
    knownMessage ?? messages[status] ?? 'Ошибка сервера. Попробуйте позже.',
    status,
    format,
  )
}

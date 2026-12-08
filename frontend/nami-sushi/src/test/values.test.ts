import { describe, expect, it } from 'vitest'
import { AxiosError } from 'axios'
import { ApiError, normalizeError } from '../shared/api/errors'
import { keys } from '../shared/api/query'
import { changeSession, expireSession, useSessionStore } from '../shared/api/session'
import {
  formatAddress,
  formatDate,
  formatPrice,
  formatWeight,
  isId,
  isImageUrl,
  readId,
  readPage,
  safeReturnPath,
  transitions,
  utf8Length,
  validQuantity,
} from '../shared/lib/values'
import {
  addressSchema,
  categorySchema,
  checkoutSchema,
  loginSchema,
  productSchema,
  profileSchema,
  quantitySchema,
  registerSchema,
  reviewSchema,
} from '../shared/lib/validation'

describe('Данные и правила frontend', () => {
  it('форматирует данные и удерживает диапазоны', () => {
    expect(formatPrice(12.5)).toBe('12,50\u00a0BYN')
    expect(formatWeight(240)).toBe('240\u00a0г')
    expect(formatDate('bad')).toBe('Дата неизвестна')
    expect(formatDate('2026-12-08T10:00:00Z')).toContain('2026')
    expect(formatAddress({ city: 'Минск', street: 'Лесная', building: '7', apartment: '3' })).toBe(
      'Минск, Лесная, 7, кв. 3',
    )
    expect(formatAddress({ city: 'Минск', street: 'Лесная', building: '7', apartment: null })).toBe(
      'Минск, Лесная, 7',
    )
    expect([0, -1, 1.5, Number.MAX_SAFE_INTEGER + 1, 1].map(isId)).toEqual([
      false,
      false,
      false,
      false,
      true,
    ])
    expect([null, '', 'a', '-1', '99999999999999999', '12'].map(readId)).toEqual([
      undefined,
      undefined,
      undefined,
      undefined,
      undefined,
      12,
    ])
    expect([null, 'bad', '-1', '2147483648', '2'].map(readPage)).toEqual([0, 0, 0, 0, 2])
    expect([0, 1, 1.5, 99, 100].map(validQuantity)).toEqual([false, true, false, true, false])
    expect(utf8Length('🍣')).toBe(4)
    expect(transitions.CREATED).toEqual(['CONFIRMED', 'CANCELLED'])
    expect(transitions.CONFIRMED).toEqual(['PREPARING', 'CANCELLED'])
    expect(transitions.COMPLETED).toEqual([])
    expect(transitions.CANCELLED).toEqual([])
  })

  it('ограничивает внутренний возврат и URL изображения', () => {
    for (const value of [
      null,
      'https://example.test',
      '//example.test',
      '/\\example.test',
      '/orders\n',
      '/login?x=1',
      '/register',
    ]) {
      expect(safeReturnPath(value)).toBe('/')
    }
    expect(safeReturnPath('/catalog?page=1#menu')).toBe('/catalog?page=1#menu')
    for (const value of [
      'abc',
      'https://',
      'https://@',
      'https://user:pass@example.test',
      'http://exa mple.test',
    ]) {
      expect(isImageUrl(value)).toBe(false)
    }
    expect(isImageUrl('https://example.test/image.webp')).toBe(true)
    expect(isImageUrl('http://example.test/image.webp')).toBe(true)
  })

  it('проверяет валидацию форм и ограничения Java', () => {
    const register = {
      username: 'anna_1',
      email: 'a@example.test',
      password: 'Strong123',
      confirmation: 'Strong123',
      name: 'Анна',
    }
    expect(registerSchema.safeParse(register).success).toBe(true)
    for (const change of [
      { username: 'анна' },
      { email: 'wrong' },
      { name: ' ' },
      { name: 'а'.repeat(101) },
      { password: 'a'.repeat(73) },
      { password: 'weak', confirmation: 'weak' },
      { confirmation: 'different' },
      { password: 'я'.repeat(37), confirmation: 'я'.repeat(37) },
    ]) {
      expect(registerSchema.safeParse({ ...register, ...change }).success).toBe(false)
    }
    expect(loginSchema.safeParse({ usernameOrEmail: 'anna', password: 'a' }).success).toBe(true)
    expect(loginSchema.safeParse({ usernameOrEmail: '', password: 'a' }).success).toBe(false)
    expect(profileSchema.safeParse({ name: 'Анна', phone: '' }).success).toBe(true)
    expect(profileSchema.safeParse({ name: 'Анна', phone: '+375 (29) 123-45-67' }).success).toBe(
      true,
    )
    expect(profileSchema.safeParse({ name: 'Анна', phone: 'a' }).success).toBe(false)
    expect(
      addressSchema.safeParse({ city: 'Минск', street: 'Лесная', building: '1', apartment: '' })
        .success,
    ).toBe(true)
    expect(
      addressSchema.safeParse({ city: ' ', street: 'Лесная', building: '1', apartment: '' })
        .success,
    ).toBe(false)
    expect(categorySchema.safeParse({ name: ' ' }).success).toBe(false)
    expect(checkoutSchema.safeParse({ addressId: 1, comment: 'a'.repeat(501) }).success).toBe(false)
    expect(reviewSchema.safeParse({ rating: 5, comment: '' }).success).toBe(true)
    expect(reviewSchema.safeParse({ rating: 6, comment: '' }).success).toBe(false)
    expect(quantitySchema.safeParse(100).success).toBe(false)
    const product = {
      name: 'Ролл',
      description: 'Рис',
      price: '0,01',
      weight: 1,
      imageUrl: 'https://example.test/a',
      categoryId: 1,
      available: false,
    }
    expect(productSchema.safeParse(product).success).toBe(true)
    for (const change of [
      { price: '0' },
      { price: '1.123' },
      { price: '100000000' },
      { weight: -1 },
      { categoryId: 0 },
      { imageUrl: 'ftp://example.test/a' },
    ]) {
      expect(productSchema.safeParse({ ...product, ...change }).success).toBe(false)
    }
  })

  it('изолирует ключи и не очищает новую сессию при старом 401', () => {
    changeSession('old')
    const old = useSessionStore.getState().generation
    changeSession('new')
    expireSession(old)
    expect(useSessionStore.getState().token).toBe('new')
    const generation = useSessionStore.getState().generation
    const scope = { userId: 12, generation }
    expect(keys.order(scope, 8, true)).not.toEqual(keys.order(scope, 8))
    expect(keys.address(scope, 8)).not.toEqual(keys.addresses(scope))
    expect(keys.products({ page: 0 })).not.toEqual(keys.products({ page: 1 }))
    expireSession(generation)
    expect(useSessionStore.getState()).toMatchObject({ expired: true, token: null })
    expect(sessionStorage.getItem('nami.session')).toBeNull()
  })

  it('нормализует транспортные ошибки без технических данных', () => {
    expect(normalizeError(new Error('stack trace')).kind).toBe('unexpected')
    const sent = new ApiError('abort', 'custom')
    expect(normalizeError(sent)).toBe(sent)
    expect(normalizeError(new AxiosError('internal', 'ETIMEDOUT')).kind).toBe('timeout')
    expect(normalizeError(new AxiosError('internal', 'ERR_NETWORK')).kind).toBe('network')
    expect(normalizeError(new AxiosError('internal', 'ERR_CANCELED')).kind).toBe('abort')
  })
})

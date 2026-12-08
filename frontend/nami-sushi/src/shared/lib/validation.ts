import { z } from 'zod'
import { isImageUrl, isId, utf8Length, validQuantity } from './values'

const required = (max: number) =>
  z
    .string()
    .max(max, `Не больше ${max} символов`)
    .refine((value) => value.trim().length > 0, 'Заполните поле')
const password = required(72).refine((value) => utf8Length(value) <= 72, 'Не больше 72 байт UTF-8')
export const loginSchema = z.object({ usernameOrEmail: required(254), password })
export const registerSchema = z
  .object({
    username: z
      .string()
      .regex(/^[a-zA-Z0-9_]{3,40}$/, '3–40 латинских букв, цифр или подчёркиваний'),
    email: required(254).pipe(z.email('Укажите корректный email')),
    name: required(100),
    password: password.refine((value) => value.length >= 8, 'Минимум 8 символов'),
    confirmation: z.string(),
  })
  .refine((value) => value.confirmation === value.password, {
    path: ['confirmation'],
    message: 'Пароли не совпадают',
  })
export const profileSchema = z.object({
  name: required(100),
  phone: z
    .string()
    .regex(/^(?:[+0-9 ()-]{5,30})?$/, 'От 5 до 30 цифр, пробелов и символов + ( ) -'),
})
export const addressSchema = z.object({
  city: required(100),
  street: required(120),
  building: required(30),
  apartment: z.string().max(30, 'Не больше 30 символов'),
})
export const reviewSchema = z.object({
  rating: z.number().int().min(1).max(5),
  comment: z.string().max(1000, 'Не больше 1000 символов'),
})
export const checkoutSchema = z.object({
  addressId: z.number().refine(isId, 'Выберите адрес'),
  comment: z.string().max(500, 'Не больше 500 символов'),
})
export const categorySchema = z.object({ name: required(100) })
export const productSchema = z.object({
  name: required(120),
  description: required(2000),
  price: z
    .string()
    .regex(/^\d{1,8}(?:[.,]\d{1,2})?$/, 'До 8 цифр и 2 знаков после запятой')
    .refine((value) => Number(value.replace(',', '.')) >= 0.01, 'Минимальная цена 0,01'),
  weight: z.number().int().min(1, 'Укажите положительный вес').max(2147483647),
  imageUrl: required(2048).refine(isImageUrl, 'Укажите HTTP(S)-ссылку на изображение'),
  categoryId: z.number().refine(isId, 'Выберите категорию'),
  available: z.boolean(),
})
export const quantitySchema = z.number().refine(validQuantity, 'Введите целое число от 1 до 99')

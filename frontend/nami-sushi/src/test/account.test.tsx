import { screen, waitFor, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { keys, queryClient } from '../shared/api/query'
import { address, cart, endpoint, error, noContent, order, page, server, user } from './fixtures'
import { fill, renderPath } from './render'

describe('Кабинет, корзина и заказы', () => {
  it('редактирует профиль с null для пустого телефона и выходит', async () => {
    server.use(
      http.patch(endpoint('/users/me'), async ({ request }) => {
        expect(await request.json()).toEqual({ name: 'Новое имя', phone: null })
        return HttpResponse.json({ ...user, name: 'Новое имя' })
      }),
    )
    const { events } = renderPath('/profile', 'user')
    await screen.findByLabelText('Имя')
    fill('Имя', 'Новое имя')
    await events.click(screen.getByRole('button', { name: 'Сохранить профиль' }))
    expect(await screen.findByText('Профиль обновлён.')).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Выйти из аккаунта' }))
    expect(await screen.findByRole('heading', { name: 'Войти в аккаунт' })).toBeInTheDocument()
    expect(queryClient.getQueryCache().findAll({ queryKey: keys.privateRoot })).toHaveLength(0)
  })

  it('создаёт, читает, заменяет и удаляет адрес', async () => {
    let saved = { ...address }
    let deleted = false
    server.use(
      http.get(endpoint('/addresses'), () => HttpResponse.json(deleted ? [] : [saved])),
      http.get(endpoint('/addresses/3'), () => (deleted ? error(404) : HttpResponse.json(saved))),
      http.post(endpoint('/addresses'), async ({ request }) => {
        expect(await request.json()).toEqual({
          city: 'Минск',
          street: 'Новая',
          building: '13',
          apartment: null,
        })
        saved = { ...address, street: 'Новая', building: '13' }
        return HttpResponse.json(saved, { status: 201 })
      }),
      http.put(endpoint('/addresses/3'), async ({ request }) => {
        expect(await request.json()).toEqual({
          city: 'Минск',
          street: 'Новая',
          building: '13',
          apartment: '4',
        })
        saved = { ...saved, apartment: '4' }
        return HttpResponse.json(saved)
      }),
      http.delete(endpoint('/addresses/3'), () => {
        deleted = true
        return noContent()
      }),
    )
    const { events } = renderPath('/profile/addresses', 'user')
    expect(await screen.findByRole('link', { name: 'Открыть адрес' })).toBeInTheDocument()
    await events.click(screen.getByRole('link', { name: 'Добавить адрес' }))
    await screen.findByLabelText('Город')
    fill('Город', 'Минск')
    fill('Улица', 'Новая')
    fill('Дом', '13')
    await events.click(screen.getByRole('button', { name: 'Сохранить адрес' }))
    expect(await screen.findByText('Минск, Новая, 13')).toBeInTheDocument()
    fill('Квартира', '4')
    await events.click(screen.getByRole('button', { name: 'Сохранить адрес' }))
    expect(await screen.findByText('Минск, Новая, 13, кв. 4')).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Удалить адрес' }))
    await events.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByText('У вас пока нет адресов')).toBeInTheDocument()
  })

  it('обновляет количество по ID строки, удаляет недоступную и очищает корзину', async () => {
    const extra = { ...cart.items[0], id: 24, productName: 'Недоступный ролл', available: false }
    let current = { ...cart, items: [...cart.items, extra], total: 50 }
    server.use(
      http.get(endpoint('/cart'), () => HttpResponse.json(current)),
      http.patch(endpoint('/cart/items/23'), async ({ request }) => {
        expect(await request.json()).toEqual({ quantity: 3 })
        current = {
          ...current,
          items: [{ ...current.items[0], quantity: 3, total: 37.5 }, extra],
          total: 62.5,
        }
        return HttpResponse.json(current)
      }),
      http.delete(endpoint('/cart/items/24'), () => {
        current = { ...current, items: [current.items[0]], total: 37.5 }
        return noContent()
      }),
      http.delete(endpoint('/cart/items'), () => {
        current = { ...current, items: [], total: 0 }
        return noContent()
      }),
    )
    const { events } = renderPath('/cart', 'user')
    expect(
      await screen.findByText('Удалите недоступные блюда, чтобы оформить заказ.'),
    ).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Оформить заказ' })).toBeDisabled()
    await events.click(
      screen.getByRole('button', { name: 'Увеличить: Количество: Ролл с лососем' }),
    )
    await waitFor(() =>
      expect(
        screen.getByLabelText('Количество: Ролл с лососем', { selector: 'output' }),
      ).toHaveTextContent('3'),
    )
    const row = screen.getByText('Недоступный ролл').closest('li')
    expect(row).not.toBeNull()
    if (!row) throw new Error('Строка не найдена')
    await events.click(within(row).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByRole('link', { name: 'Оформить заказ' })).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Очистить корзину' }))
    await events.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Назад' }))
    await events.click(screen.getByRole('button', { name: 'Очистить корзину' }))
    await events.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Очистить' }))
    expect(await screen.findByText('Корзина пуста')).toBeInTheDocument()
  })

  it('выбирает новый адрес и оформляет заказ, показывает историю и отменяет', async () => {
    let chosen: typeof address | undefined
    let submitted = false
    let current = order
    server.use(
      http.get(endpoint('/addresses'), () => HttpResponse.json(chosen ? [chosen] : [])),
      http.post(endpoint('/addresses'), () => {
        chosen = address
        return HttpResponse.json(chosen, { status: 201 })
      }),
      http.get(endpoint('/cart'), () =>
        HttpResponse.json(submitted ? { ...cart, items: [], total: 0 } : cart),
      ),
      http.post(endpoint('/orders'), async ({ request }) => {
        expect(await request.json()).toEqual({ addressId: 3, comment: 'Позвоните' })
        submitted = true
        return HttpResponse.json(order, { status: 201 })
      }),
      http.get(endpoint('/orders'), () => HttpResponse.json(page([current]))),
      http.get(endpoint('/orders/18'), () => HttpResponse.json(current)),
      http.post(endpoint('/orders/18/cancel'), () => {
        current = { ...order, status: 'CANCELLED' }
        return HttpResponse.json(current)
      }),
    )
    const { events } = renderPath('/checkout', 'user')
    expect(await screen.findByText('Добавьте адрес доставки.')).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Добавить адрес' }))
    fill('Город', 'Минск')
    fill('Улица', 'Центральная')
    fill('Дом', '12')
    await events.click(screen.getByRole('button', { name: 'Сохранить адрес' }))
    expect(await screen.findByRole('radio', { name: 'Минск, Центральная, 12' })).toBeChecked()
    fill('Комментарий к заказу', 'Позвоните')
    await events.click(screen.getByRole('button', { name: 'Подтвердить заказ' }))
    expect(await screen.findByRole('heading', { name: 'Заказ №18' })).toBeInTheDocument()
    await events.click(screen.getByRole('link', { name: 'К списку заказов' }))
    await events.click(await screen.findByRole('link', { name: 'Заказ №18' }))
    await events.click(await screen.findByRole('button', { name: 'Обновить данные' }))
    await events.click(screen.getByRole('button', { name: 'Отменить заказ' }))
    await events.click(
      within(screen.getByRole('dialog')).getByRole('button', { name: 'Подтвердить отмену' }),
    )
    expect(await screen.findByText('Отменён', { exact: true })).toBeInTheDocument()
  })

  it('уведомляет о неопределённом результате и не повторяет checkout', async () => {
    let posts = 0
    server.use(
      http.post(endpoint('/orders'), () => {
        posts += 1
        return HttpResponse.error()
      }),
    )
    const { events } = renderPath('/checkout', 'user')
    await events.click(await screen.findByRole('radio', { name: 'Минск, Центральная, 12' }))
    await events.click(screen.getByRole('button', { name: 'Подтвердить заказ' }))
    expect(await screen.findByText(/Ответ на оформление не получен/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Подтвердить заказ' })).toBeDisabled()
    expect(posts).toBe(1)
  })

  it('показывает блокировку при недоступном checkout и пустые заказы', async () => {
    server.use(
      http.get(endpoint('/cart'), () =>
        HttpResponse.json({ ...cart, items: [{ ...cart.items[0], available: false }] }),
      ),
      http.get(endpoint('/orders'), () => HttpResponse.json(page([]))),
    )
    const { events } = renderPath('/checkout', 'user')
    expect(await screen.findByText(/Проверьте доступность позиций/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Подтвердить заказ' })).toBeDisabled()
    await events.click(screen.getByText('Аккаунт', { exact: true }))
    await events.click(screen.getByRole('link', { name: 'Профиль' }))
    await events.click(await screen.findByRole('link', { name: 'Заказы' }))
    expect(await screen.findByText('Заказов пока нет')).toBeInTheDocument()
  })
})

import { screen, within } from '@testing-library/react'
import { http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { category, endpoint, error, noContent, order, page, product, server } from './fixtures'
import { fill, renderPath } from './render'

describe('Администрирование', () => {
  it('создаёт и переименовывает категорию, объясняет FK и удаляет свободную', async () => {
    let categories = [category]
    let conflict = true
    server.use(
      http.get(endpoint('/categories'), () => HttpResponse.json(categories)),
      http.post(endpoint('/admin/categories'), async ({ request }) => {
        expect(await request.json()).toEqual({ name: 'Новая категория' })
        const created = { id: 3, name: 'Новая категория' }
        categories = [...categories, created]
        return HttpResponse.json(created, { status: 201 })
      }),
      http.put(endpoint('/admin/categories/3'), async ({ request }) => {
        expect(await request.json()).toEqual({ name: 'Обновлённая' })
        const updated = { id: 3, name: 'Обновлённая' }
        categories = [category, updated]
        return HttpResponse.json(updated)
      }),
      http.delete(endpoint('/admin/categories/3'), () => {
        if (conflict) return error(409)
        categories = [category]
        return noContent()
      }),
    )
    const { events } = renderPath('/admin/categories', 'admin')
    await events.click(await screen.findByRole('button', { name: 'Создать категорию' }))
    fill('Название категории', 'Новая категория')
    await events.click(screen.getByRole('button', { name: 'Сохранить категорию' }))
    const row = (await screen.findByText('Новая категория')).closest('li')
    if (!row) throw new Error('Не найдена категория')
    await events.click(within(row).getByRole('button', { name: 'Изменить' }))
    fill('Название категории', 'Обновлённая')
    await events.click(screen.getByRole('button', { name: 'Сохранить категорию' }))
    const updated = (await screen.findByText('Обновлённая', { exact: true })).closest('li')
    if (!updated) throw new Error('Не найдена категория')
    await events.click(within(updated).getByRole('button', { name: 'Удалить' }))
    const dialog = screen.getByRole('dialog')
    await events.click(within(dialog).getByRole('button', { name: 'Удалить' }))
    expect(
      await screen.findByText('Категория используется товарами и не может быть удалена.'),
    ).toBeInTheDocument()
    conflict = false
    await events.click(within(dialog).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByText('Категория удалена.')).toBeInTheDocument()
  })

  it('создаёт, отключает, открывает по ID и удаляет товар', async () => {
    let saved = product
    let deleted = false
    server.use(
      http.get(endpoint('/products/7'), () => (deleted ? error(404) : HttpResponse.json(saved))),
      http.get(endpoint('/products'), () =>
        HttpResponse.json(page(saved.available && !deleted ? [saved] : [])),
      ),
      http.post(endpoint('/admin/products'), async ({ request }) => {
        expect(await request.json()).toEqual({
          name: product.name,
          description: product.description,
          price: 12.5,
          weight: 240,
          imageUrl: product.imageUrl,
          categoryId: 2,
          available: true,
        })
        return HttpResponse.json(saved, { status: 201 })
      }),
      http.put(endpoint('/admin/products/7'), async ({ request }) => {
        expect(await request.json()).toEqual({
          name: product.name,
          description: product.description,
          price: 12.5,
          weight: 240,
          imageUrl: product.imageUrl,
          categoryId: 2,
          available: false,
        })
        saved = { ...product, available: false }
        return HttpResponse.json(saved)
      }),
      http.delete(endpoint('/admin/products/7'), () => {
        deleted = true
        return noContent()
      }),
    )
    const { events } = renderPath('/admin/products/new', 'admin')
    await screen.findByLabelText('Название товара')
    fill('Название товара', product.name)
    fill('Описание', product.description)
    fill(/Цена/, '12,50')
    fill(/Вес/, '240')
    fill('URL изображения', product.imageUrl)
    await events.selectOptions(screen.getByLabelText('Категория'), '2')
    await events.click(screen.getByRole('button', { name: 'Сохранить товар' }))
    expect(await screen.findByRole('heading', { name: 'Товар №7' })).toBeInTheDocument()
    await events.click(await screen.findByLabelText('Доступен в меню'))
    await events.click(screen.getByRole('button', { name: 'Сохранить товар' }))
    await screen.findByText('Товар сохранён.')
    await events.click(screen.getByRole('link', { name: 'К списку товаров' }))
    expect(await screen.findByText('В витрине пока нет товаров')).toBeInTheDocument()
    fill('ID товара', '7')
    await events.click(screen.getByRole('button', { name: 'Открыть товар' }))
    await events.click(await screen.findByRole('button', { name: 'Удалить товар' }))
    await events.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Удалить' }))
    expect(await screen.findByText('Товар удалён.')).toBeInTheDocument()
  })

  it('открывает админские заказы, ограничивает переходы и сохраняет статус', async () => {
    let saved = order
    server.use(
      http.get(endpoint('/admin/orders/18'), () => HttpResponse.json(saved)),
      http.patch(endpoint('/admin/orders/18/status'), async ({ request }) => {
        expect(await request.json()).toEqual({ status: 'CONFIRMED' })
        saved = { ...order, status: 'CONFIRMED' }
        return HttpResponse.json(saved)
      }),
    )
    const { events } = renderPath('/admin', 'admin')
    await events.click(await screen.findByRole('link', { name: 'Заказ №18' }))
    const select = await screen.findByLabelText('Следующий статус')
    expect(within(select).queryByText('Завершён')).toBeNull()
    await events.selectOptions(select, 'CONFIRMED')
    await events.click(screen.getByRole('button', { name: 'Обновить статус' }))
    expect(await screen.findByText('Статус обновлён.')).toBeInTheDocument()
    expect(within(select).getByText('Готовится')).toBeInTheDocument()
  })
})

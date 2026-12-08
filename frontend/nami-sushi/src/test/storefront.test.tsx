import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { delay, http, HttpResponse } from 'msw'
import { describe, expect, it } from 'vitest'
import { keys, queryClient } from '../shared/api/query'
import { useSessionStore } from '../shared/api/session'
import { cart, category, endpoint, error, page, product, review, server, user } from './fixtures'
import { fill, renderPath } from './render'

describe('Витрина и доступ', () => {
  it('показывает реальную витрину на главной и открывает каталог категории', async () => {
    const { events } = renderPath('/')
    expect(await screen.findByRole('heading', { name: /Вкус, который/ })).toBeInTheDocument()
    await events.click(await screen.findByRole('link', { name: 'Роллы' }))
    expect(await screen.findByRole('heading', { name: 'Меню Nami Sushi' })).toBeInTheDocument()
    expect(screen.getByTestId('path')).toHaveTextContent('categoryId=2')
  })

  it('показывает загрузку, страницу, поиск с debounce и пустой результат', async () => {
    const queries: URLSearchParams[] = []
    server.use(
      http.get(endpoint('/products'), async ({ request }) => {
        const query = new URL(request.url).searchParams
        queries.push(query)
        await delay(40)
        const currentPage = Number(query.get('page') ?? 0)
        return HttpResponse.json(
          query.get('name') === 'нет' ? page([]) : page([product], currentPage, 2),
        )
      }),
    )
    const { events } = renderPath('/catalog?size=12&page=1')
    expect(await screen.findByLabelText('Загрузка…')).toBeInTheDocument()
    expect(await screen.findByRole('heading', { name: product.name })).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Предыдущая страница' }))
    await waitFor(() => expect(queries.at(-1)?.get('page')).toBe('0'))
    await events.selectOptions(await screen.findByLabelText('Категория'), String(category.id))
    await waitFor(() => expect(queries.at(-1)?.get('categoryId')).toBe('2'))
    fill('Название блюда', 'нет')
    expect(await screen.findByText('Блюда не найдены')).toBeInTheDocument()
    expect(screen.getByTestId('path')).toHaveTextContent('name=')
    expect(queries.at(-1)?.get('name')).toBe('нет')
  })

  it('показывает ошибку загрузки и повторяет безопасное чтение', async () => {
    let attempts = 0
    server.use(
      http.get(endpoint('/products'), () =>
        ++attempts === 1 ? error(400) : HttpResponse.json(page([product])),
      ),
    )
    const { events } = renderPath('/catalog')
    await events.click(await screen.findByRole('button', { name: 'Повторить' }))
    expect(await screen.findByRole('heading', { name: product.name })).toBeInTheDocument()
  })

  it('предлагает гостю войти с безопасным возвратом', async () => {
    const { events } = renderPath('/products/7')
    await events.click(await screen.findByRole('link', { name: 'Войти для заказа' }))
    expect(await screen.findByRole('heading', { name: 'Войти в аккаунт' })).toBeInTheDocument()
    server.use(
      http.post(endpoint('/auth/login'), () => HttpResponse.json({ token: 'fixture-user', user })),
    )
    fill('Логин или email', 'anna')
    fill('Пароль', 'Strong123')
    await events.click(screen.getByRole('button', { name: 'Показать пароль' }))
    expect(screen.getByLabelText('Пароль')).toHaveAttribute('type', 'text')
    await events.click(screen.getByRole('button', { name: 'Скрыть пароль' }))
    await events.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findByRole('heading', { name: product.name })).toBeInTheDocument()
  })

  it('обрабатывает пустую регистрацию и сохраняет форму при неверных данных входа', async () => {
    server.use(
      http.post(endpoint('/auth/register'), async ({ request }) => {
        const data: unknown = await request.json()
        expect(data).toEqual({
          name: 'Анна',
          username: 'anna_1',
          email: 'anna@example.test',
          password: 'Strong123',
        })
        return new HttpResponse(null, { status: 201 })
      }),
      http.post(endpoint('/auth/login'), () => error(401, 'Invalid credentials')),
    )
    const { events } = renderPath('/register')
    await screen.findByRole('heading', { name: 'Регистрация' })
    fill('Имя', 'Анна')
    fill('Логин', 'anna_1')
    fill('Email', 'anna@example.test')
    fill('Пароль', 'Strong123')
    fill('Подтверждение пароля', 'Other123')
    await events.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
    expect(await screen.findByText('Пароли не совпадают')).toBeInTheDocument()
    fill('Подтверждение пароля', 'Strong123')
    await events.click(screen.getByRole('button', { name: 'Создать аккаунт' }))
    expect(await screen.findByText('Аккаунт создан. Войдите с вашими данными.')).toBeInTheDocument()
    fill('Логин или email', 'anna_1')
    fill('Пароль', 'wrong')
    await events.click(screen.getByRole('button', { name: 'Войти' }))
    expect(await screen.findByText('Проверьте логин и пароль.')).toBeInTheDocument()
    expect(screen.getByLabelText('Логин или email')).toHaveValue('anna_1')
  })

  it('восстанавливает профиль и очищает приватный кеш при 401', async () => {
    const { events } = renderPath('/profile', 'user', true)
    expect(await screen.findByText(user.email)).toBeInTheDocument()
    const generation = useSessionStore.getState().generation
    queryClient.setQueryData(keys.cartRoot({ generation, userId: user.id }), cart)
    server.use(http.patch(endpoint('/users/me'), () => error(401, 'Bearer token required')))
    await events.click(screen.getByRole('button', { name: 'Сохранить профиль' }))
    expect(await screen.findByText('Сессия истекла. Войдите снова.')).toBeInTheDocument()
    expect(queryClient.getQueryCache().findAll({ queryKey: keys.privateRoot })).toHaveLength(0)
    expect(sessionStorage.getItem('nami.session')).toBeNull()
  })

  it('показывает 403 без удаления сессии и 404 для неизвестного товара', async () => {
    const mock = renderPath('/admin', 'user')
    expect(await screen.findByText('Доступ запрещён')).toBeInTheDocument()
    expect(useSessionStore.getState().token).toBe('fixture-user')
    mock.unmount()
    server.use(http.get(endpoint('/products/22'), () => error(404)))
    renderPath('/products/22')
    expect(await screen.findByText('Страница или ресурс не найдены')).toBeInTheDocument()
  })

  it('добавляет выбранное количество, публикует отзыв и показывает конфликт', async () => {
    let posted = false
    server.use(
      http.post(endpoint('/cart/items'), async ({ request }) => {
        expect(await request.json()).toEqual({ productId: 7, quantity: 2 })
        return HttpResponse.json(cart)
      }),
      http.get(endpoint('/products/7/reviews'), () =>
        HttpResponse.json(posted ? page([review], 0, 2) : page([])),
      ),
      http.post(endpoint('/products/7/reviews'), async ({ request }) => {
        if (posted) return error(409)
        expect(await request.json()).toEqual({ rating: 5, comment: 'Понравилось' })
        posted = true
        return HttpResponse.json(review, { status: 201 })
      }),
    )
    const { events } = renderPath('/products/7', 'user')
    await events.click(await screen.findByRole('button', { name: 'Увеличить: Количество' }))
    await events.click(screen.getByRole('button', { name: /Добавить.*в корзину/ }))
    expect(await screen.findByText('Товар добавлен в корзину.')).toBeInTheDocument()
    fill('Комментарий к отзыву', 'Понравилось')
    await events.click(screen.getByRole('button', { name: 'Опубликовать отзыв' }))
    expect(await screen.findByText('Понравилось')).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Следующая страница' }))
    await events.click(await screen.findByRole('button', { name: 'Опубликовать отзыв' }))
    expect(await screen.findByText('Вы уже оставили отзыв для этого товара.')).toBeInTheDocument()
  })

  it('показывает доступную мобильную навигацию и недоступный товар', async () => {
    server.use(
      http.get(endpoint('/products/7'), () => HttpResponse.json({ ...product, available: false })),
    )
    const { events } = renderPath('/products/7')
    expect(await screen.findByRole('button', { name: 'Недоступно' })).toBeDisabled()
    const image = screen.getByRole('img', { name: product.name })
    fireEvent.error(image)
    expect(screen.getByRole('img', { name: /изображение недоступно/ })).toBeInTheDocument()
    await events.click(screen.getByRole('button', { name: 'Открыть меню' }))
    const menu = screen.getByRole('dialog', { name: 'Навигация' })
    await events.click(within(menu).getByRole('link', { name: 'Меню' }))
    expect(await screen.findByRole('heading', { name: 'Меню Nami Sushi' })).toBeInTheDocument()
  })
})

import { expect, test, type Page } from '@playwright/test'

const password = process.env.NAMI_E2E_PASS ?? ''
test.skip(
  process.env.NAMI_E2E_ISOLATED !== '1',
  'Требуется запуск e2e/run-real.sh с изолированной PostgreSQL',
)

async function login(page: Page, identifier: string) {
  await page.getByLabel('Логин или email').fill(identifier)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Войти', exact: true }).click()
}
async function addProduct(page: Page, name: string) {
  await page.getByLabel('Название товара').fill(name)
  await page.getByLabel('Описание').fill('Рис и лосось')
  await page.getByLabel(/Цена/).fill('12,50')
  await page.getByLabel(/Вес/).fill('240')
  await page.getByLabel('URL изображения').fill('https://example.test/roll.webp')
  await page.getByLabel('Категория').selectOption({ label: 'Проверка E2E' })
  await page.getByRole('button', { name: 'Сохранить товар' }).click()
}
const name = 'Ролл E2E'
let productId = ''
let activeOrder = ''
test.describe.serial('Реальное API через Vite proxy', () => {
  test('администратор создаёт категорию и товар, редактирует доступность по ID', async ({
    page,
  }) => {
    await page.goto('/admin/categories')
    await login(page, 'e2e_admin')
    await page.getByRole('button', { name: 'Создать категорию' }).click()
    await page.getByLabel('Название категории').fill('Проверка E2E')
    await page.getByRole('button', { name: 'Сохранить категорию' }).click()
    await expect(page.getByText('Проверка E2E', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'Товары' }).click()
    await page.getByRole('link', { name: 'Создать товар' }).click()
    await addProduct(page, name)
    await expect(page).toHaveURL(/\/admin\/products\/\d+\/edit$/)
    productId = page.url().split('/').at(-2) ?? ''
    await page.getByLabel('Доступен в меню').uncheck()
    await page.getByRole('button', { name: 'Сохранить товар' }).click()
    await expect(page.getByText('Товар сохранён.')).toBeVisible()
    await page.getByRole('link', { name: 'К списку товаров' }).click()
    await expect(page.getByText('В витрине пока нет товаров')).toBeVisible()
    await page.getByLabel('ID товара').fill(productId)
    await page.getByRole('button', { name: 'Открыть товар' }).click()
    await page.getByLabel('Доступен в меню').check()
    const republished = page.waitForResponse(
      (response) =>
        response.request().method() === 'PUT' &&
        response.url().endsWith('/admin/products/' + productId),
    )
    await page.getByRole('button', { name: 'Сохранить товар' }).click()
    expect((await republished).ok()).toBe(true)
    await page.getByRole('link', { name: 'К списку товаров' }).click()
    await expect(page.getByRole('link', { name: new RegExp(name) })).toBeVisible()
  })

  test('гость, регистрация, вход, корзина, адрес, checkout, история, отмена и отзыв', async ({
    page,
  }) => {
    await page.goto('/catalog')
    await page.getByRole('link', { name, exact: true }).click()
    await expect(page).toHaveURL(new RegExp(`/products/${productId}$`))
    await page.getByRole('link', { name: 'Войти для заказа' }).click()
    await page.getByRole('link', { name: 'Зарегистрироваться' }).click()
    await page.getByLabel('Имя', { exact: true }).fill('Анна')
    await page.getByLabel('Логин', { exact: true }).fill('e2e_customer')
    await page.getByLabel('Email', { exact: true }).fill('customer@example.test')
    await page.getByLabel('Пароль', { exact: true }).fill(password)
    await page.getByLabel('Подтверждение пароля').fill(password)
    await page.getByRole('button', { name: 'Создать аккаунт' }).click()
    await expect(page.getByText('Аккаунт создан. Войдите с вашими данными.')).toBeVisible()
    await login(page, 'customer@example.test')
    await expect(page.getByRole('heading', { name, exact: true })).toBeVisible()
    await page.getByRole('button', { name: `Добавить ${name} в корзину` }).click()
    await expect(page.getByText('Товар добавлен в корзину.')).toBeVisible()
    await page.goto('/cart')
    await page.getByRole('button', { name: `Увеличить: Количество: ${name}` }).click()
    await expect(
      page.getByLabel(`Количество: ${name}`, { exact: true }).filter({ hasText: '2' }).last(),
    ).toBeVisible()
    await page.getByRole('link', { name: 'Оформить заказ' }).click()
    await page.getByRole('button', { name: 'Добавить адрес' }).click()
    await page.getByLabel('Город').fill('Минск')
    await page.getByLabel('Улица').fill('Центральная')
    await page.getByLabel('Дом').fill('12')
    await page.getByRole('button', { name: 'Сохранить адрес' }).click()
    await expect(page.getByRole('radio', { name: 'Минск, Центральная, 12' })).toBeChecked()
    await page.getByLabel('Комментарий к заказу').fill('Позвонить')
    await page.getByRole('button', { name: 'Подтвердить заказ' }).click()
    await expect(page).toHaveURL(/\/orders\/\d+$/)
    activeOrder = page.url().split('/').at(-1) ?? ''
    await expect(page.getByText('Позвонить', { exact: true })).toBeVisible()
    await page.getByRole('link', { name: 'К списку заказов' }).click()
    await page.getByRole('link', { name: `Заказ №${activeOrder}` }).click()
    await expect(page.getByText('Минск, Центральная, 12')).toBeVisible()
    await page.goto(`/products/${productId}`)
    await page.getByLabel('Комментарий к отзыву').fill('Прекрасный ролл')
    await page.getByRole('button', { name: 'Опубликовать отзыв' }).click()
    await expect(page.getByText('Прекрасный ролл')).toBeVisible()
    await page.getByRole('button', { name: `Добавить ${name} в корзину` }).click()
    await expect(page.getByText('Товар добавлен в корзину.')).toBeVisible()
    await page.goto('/checkout')
    await page.getByRole('radio', { name: 'Минск, Центральная, 12' }).check()
    await page.getByRole('button', { name: 'Подтвердить заказ' }).click()
    await page.getByRole('button', { name: 'Отменить заказ' }).click()
    await page.getByRole('button', { name: 'Подтвердить отмену' }).click()
    await expect(page.getByText('Отменён', { exact: true })).toBeVisible()
    await page.goto('/admin/orders')
    await expect(page.getByText('Доступ запрещён')).toBeVisible()
    await page.goto('/profile')
    await page.getByRole('button', { name: 'Выйти из аккаунта' }).click()
    await page.goto('/orders')
    await expect(page).toHaveURL(/\/login$/)
    expect(await page.evaluate(() => sessionStorage.getItem('nami.session'))).toBeNull()
  })

  test('администратор подтверждает созданный заказ', async ({ page }) => {
    await page.goto(`/admin/orders/${activeOrder}`)
    await login(page, 'e2e_admin')
    await page.getByLabel('Следующий статус').selectOption('CONFIRMED')
    await page.getByRole('button', { name: 'Обновить статус' }).click()
    await expect(page.getByText('Статус обновлён.')).toBeVisible()
    await expect(page.locator('[aria-current="step"]')).toHaveText('Подтверждён')
  })

  for (const width of [320, 375, 390, 768, 1024, 1280, 1440, 1920]) {
    test(`витрина на ширине ${width}`, async ({ page }) => {
      await page.setViewportSize({ width, height: 920 })
      await page.goto('/')
      await expect(page.getByRole('heading', { name: /Вкус, который/ })).toBeVisible()
      const visualDir = process.env.NAMI_VISUAL_DIR
      if (visualDir && (width === 1440 || width === 390)) {
        await expect(page.getByRole('heading', { name: 'Блюда из меню' })).toBeVisible()
        await expect(page.getByRole('heading', { name })).toBeVisible()
        await page.screenshot({
          path: `${visualDir}/after-${width === 390 ? 'mobile' : 'home'}.png`,
          animations: 'disabled',
        })
      }
      if (width < 768) {
        const trigger = page.getByRole('button', { name: 'Открыть меню' })
        await trigger.click()
        const dialog = page.getByRole('dialog')
        await expect(dialog.getByRole('button', { name: 'Закрыть' })).toBeFocused()
        await page.keyboard.press('Escape')
        await expect(trigger).toBeFocused()
        await trigger.click()
        await dialog.getByRole('link', { name: 'Меню' }).click()
      } else {
        await page
          .getByRole('navigation', { name: 'Основная навигация' })
          .getByRole('link', { name: 'Меню' })
          .click()
      }
      await expect(page.getByRole('heading', { name: 'Меню Nami Sushi' })).toBeVisible()
      await expect(page.getByRole('heading', { name })).toBeVisible()
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      )
    })
  }
})

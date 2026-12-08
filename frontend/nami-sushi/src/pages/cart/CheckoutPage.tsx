import { useRef, useState } from 'react'
import { useController, useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { useSession } from '../../features/auth'
import { refreshAddresses, useAddresses } from '../../features/account'
import AddressForm from '../../features/account/AddressForm'
import { useCart } from '../../features/cart'
import { refreshOrder } from '../../features/orders'
import { api } from '../../shared/api/client'
import { keys, queryClient, type Scope } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'
import { normalizeError } from '../../shared/api/errors'
import { checkoutSchema } from '../../shared/lib/validation'
import { formatAddress } from '../../shared/lib/values'
import { FormTextarea } from '../../shared/ui/form'
import { Page } from '../../shared/ui/page'
import {
  Alert,
  Button,
  Card,
  EmptyState,
  ErrorState,
  MutationError,
  PriceDisplay,
  RadioGroup,
  Skeleton,
  textLink,
} from '../../shared/ui/primitives'

function Checkout({ scope }: { scope: Scope }) {
  const navigate = useNavigate()
  const cart = useCart(scope)
  const addresses = useAddresses(scope)
  const [newAddress, setNewAddress] = useState(false)
  const submitting = useRef(false)
  const [uncertain, setUncertain] = useState(false)
  const [failure, setFailure] = useState<unknown>()
  const {
    control,
    register,
    handleSubmit,
    setValue,
    setError,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof checkoutSchema>>({
    resolver: zodResolver(checkoutSchema),
    defaultValues: { addressId: 0, comment: '' },
  })
  const { field: addressField } = useController({ control, name: 'addressId' })
  if (cart.isPending || addresses.isPending) return <Skeleton />
  if (cart.isError) return <ErrorState error={cart.error} retry={cart.refetch} />
  if (addresses.isError) return <ErrorState error={addresses.error} retry={addresses.refetch} />
  if (!cart.data.items.length && !uncertain)
    return (
      <EmptyState
        title="Корзина пуста"
        action={
          <Link to="/catalog" className={textLink}>
            Перейти в меню
          </Link>
        }
      />
    )
  const blocked = cart.data.items.some((item) => !item.available) || !cart.data.items.length
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
      <div className="grid content-start gap-5">
        {newAddress ? (
          <Card className="grid gap-4 p-5">
            <h2 className="font-serif text-2xl">Новый адрес</h2>
            <AddressForm
              onSave={async (values) => {
                const address = await api.createAddress(values)
                await refreshAddresses(scope)
                setValue('addressId', address.id, { shouldValidate: true })
                setNewAddress(false)
              }}
            />
            <Button
              variant="secondary"
              className="justify-self-start"
              onClick={() => setNewAddress(false)}
            >
              К выбору адреса
            </Button>
          </Card>
        ) : (
          <form
            className="grid gap-5"
            noValidate
            onSubmit={(event) =>
              void handleSubmit(async ({ addressId, comment }) => {
                if (blocked || uncertain || submitting.current) return
                if (!addresses.data.some((address) => address.id === addressId)) {
                  setError('addressId', {
                    message: 'Выбранный адрес больше недоступен. Выберите другой.',
                  })
                  return
                }
                submitting.current = true
                setFailure(undefined)
                try {
                  const order = await api.createOrder({ addressId, comment: comment || null })
                  await Promise.all([
                    queryClient.invalidateQueries({ queryKey: keys.cartRoot(scope) }),
                    refreshOrder(scope, order),
                  ])
                  if (useSessionStore.getState().generation === scope.generation)
                    navigate(`/orders/${order.id}`, { replace: true })
                } catch (error) {
                  const normalized = normalizeError(error)
                  if (
                    normalized.kind === 'timeout' ||
                    normalized.kind === 'network' ||
                    (normalized.status ?? 0) >= 500
                  ) {
                    setUncertain(true)
                    void queryClient.invalidateQueries({ queryKey: keys.ordersRoot(scope) })
                  } else setFailure(error)
                  void cart.refetch()
                  void addresses.refetch()
                } finally {
                  submitting.current = false
                }
              })(event)
            }
          >
            <MutationError error={failure} />
            {uncertain && (
              <Alert tone="notice">
                Ответ на оформление не получен. Проверьте{' '}
                <Link className={textLink} to="/orders">
                  историю заказов
                </Link>{' '}
                и{' '}
                <Link className={textLink} to="/cart">
                  корзину
                </Link>{' '}
                перед повторной попыткой.
              </Alert>
            )}
            {blocked && !uncertain && (
              <Alert tone="notice">
                Проверьте доступность позиций в{' '}
                <Link className={textLink} to="/cart">
                  корзине
                </Link>
                .
              </Alert>
            )}
            <RadioGroup
              legend="Адрес доставки"
              id="checkout-address"
              error={errors.addressId?.message}
            >
              {addresses.data.length ? (
                addresses.data.map((address) => (
                  <label
                    key={address.id}
                    className="flex min-h-11 items-center gap-3 border border-line bg-surface px-4 py-2"
                  >
                    <input
                      type="radio"
                      className="size-4 shrink-0 accent-accent"
                      name={addressField.name}
                      value={address.id}
                      checked={addressField.value === address.id}
                      onBlur={addressField.onBlur}
                      onChange={() => addressField.onChange(address.id)}
                    />
                    <span className="min-w-0 break-words">{formatAddress(address)}</span>
                  </label>
                ))
              ) : (
                <p className="text-sm text-muted">Добавьте адрес доставки.</p>
              )}
            </RadioGroup>
            <Button
              variant="secondary"
              disabled={isSubmitting}
              onClick={() => setNewAddress(true)}
              className="justify-self-start"
            >
              Добавить адрес
            </Button>
            <FormTextarea
              id="checkout-comment"
              label="Комментарий к заказу"
              maxLength={500}
              error={errors.comment?.message}
              {...register('comment')}
            />
            <Button
              type="submit"
              busy={isSubmitting}
              disabled={blocked || uncertain || !addresses.data.length}
              className="justify-self-start"
            >
              Подтвердить заказ
            </Button>
          </form>
        )}
      </div>
      <Card className="grid h-fit gap-4 p-5">
        <h2 className="font-serif text-2xl">Ваш заказ</h2>
        <ul className="grid gap-3 text-sm">
          {cart.data.items.map((item) => (
            <li key={item.id} className="flex flex-wrap justify-between gap-2">
              <span className="min-w-0 break-words">
                {item.productName} × {item.quantity}
              </span>
              <PriceDisplay value={item.total} />
            </li>
          ))}
        </ul>
        <p className="flex justify-between gap-2 border-t border-line pt-4">
          Итого <PriceDisplay value={cart.data.total} />
        </p>
        <p className="text-sm text-muted">
          Окончательную стоимость сервер рассчитает при оформлении.
        </p>
      </Card>
    </div>
  )
}
export default function CheckoutPage() {
  const { scope } = useSession()
  return <Page title="Оформление заказа">{scope && <Checkout scope={scope} />}</Page>
}

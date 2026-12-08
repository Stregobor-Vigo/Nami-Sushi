import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useSession } from '../../features/auth'
import { useCart, useCartMutation } from '../../features/cart'
import type { Scope } from '../../shared/api/query'
import { Page } from '../../shared/ui/page'
import {
  Alert,
  Badge,
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  MutationError,
  PriceDisplay,
  QuantitySelector,
  Skeleton,
  primaryLink,
  textLink,
} from '../../shared/ui/primitives'

function CartContents({ scope }: { scope: Scope }) {
  const result = useCart(scope)
  const write = useCartMutation(scope)
  const [confirm, setConfirm] = useState(false)
  if (result.isPending) return <Skeleton />
  if (result.isError) return <ErrorState error={result.error} retry={result.refetch} />
  const cart = result.data
  if (!cart.items.length)
    return (
      <EmptyState
        title="Корзина пуста"
        action={
          <Link className={textLink} to="/catalog">
            Перейти в меню
          </Link>
        }
      />
    )
  const unavailable = cart.items.some((item) => !item.available)
  return (
    <>
      {unavailable && <Alert tone="notice">Удалите недоступные блюда, чтобы оформить заказ.</Alert>}
      {!confirm && <MutationError error={write.error} />}
      <ul className="grid gap-3">
        {cart.items.map((item) => (
          <li key={item.id}>
            <Card className="grid items-center gap-4 p-4 md:grid-cols-[minmax(0,2fr)_auto_minmax(6rem,1fr)_auto] md:gap-6">
              <div className="grid gap-2">
                <h2 className="break-words font-serif text-xl">
                  {item.available ? (
                    <Link to={`/products/${item.productId}`} className={textLink}>
                      {item.productName}
                    </Link>
                  ) : (
                    item.productName
                  )}
                </h2>
                <p className="text-sm text-muted">
                  <PriceDisplay value={item.unitPrice} /> за единицу
                </p>
                {!item.available && (
                  <div>
                    <Badge tone="muted">Недоступно</Badge>
                  </div>
                )}
              </div>
              <QuantitySelector
                value={item.quantity}
                name={`Количество: ${item.productName}`}
                disabled={write.isPending || !item.available}
                onChange={(quantity) => write.mutate({ type: 'update', id: item.id, quantity })}
              />
              <p>
                <span className="mr-2 text-sm text-muted">Сумма</span>
                <PriceDisplay value={item.total} />
              </p>
              <Button
                variant="danger"
                disabled={write.isPending}
                className="justify-self-start"
                onClick={() => write.mutate({ type: 'delete', id: item.id })}
              >
                Удалить
              </Button>
            </Card>
          </li>
        ))}
      </ul>
      <Card className="flex flex-wrap items-center justify-between gap-4 p-5">
        <Button
          variant="secondary"
          disabled={write.isPending}
          onClick={() => {
            write.reset()
            setConfirm(true)
          }}
        >
          Очистить корзину
        </Button>
        <div className="flex flex-wrap items-center gap-4">
          <p>
            Итого <PriceDisplay value={cart.total} />
          </p>
          {unavailable || write.isPending ? (
            <Button disabled>Оформить заказ</Button>
          ) : (
            <Link className={primaryLink} to="/checkout">
              Оформить заказ
            </Link>
          )}
        </div>
      </Card>
      {confirm && (
        <ConfirmDialog
          title="Очистить корзину?"
          description="Все позиции будут удалены."
          confirmLabel="Очистить"
          busy={write.isPending}
          error={write.error}
          onClose={() => setConfirm(false)}
          onConfirm={() => write.mutate({ type: 'clear' }, { onSuccess: () => setConfirm(false) })}
        />
      )}
    </>
  )
}
export default function CartPage() {
  const { scope } = useSession()
  return <Page title="Корзина">{scope && <CartContents scope={scope} />}</Page>
}

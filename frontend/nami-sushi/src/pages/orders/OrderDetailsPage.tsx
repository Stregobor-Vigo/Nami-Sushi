import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { useSession } from '../../features/auth'
import { refreshOrder, useOrder } from '../../features/orders'
import { api } from '../../shared/api/client'
import type { OrderResponseDto, OrderStatus } from '../../shared/api/contracts'
import type { Scope } from '../../shared/api/query'
import {
  formatAddress,
  formatDate,
  orderSteps,
  readId,
  statusLabels,
  transitions,
} from '../../shared/lib/values'
import { Page } from '../../shared/ui/page'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  MutationError,
  OrderStatusBadge,
  PriceDisplay,
  Select,
  Skeleton,
  textLink,
} from '../../shared/ui/primitives'
import { notify } from '../../shared/ui/toast-store'

function OrderContents({ order }: { order: OrderResponseDto }) {
  const progress = orderSteps.findIndex((step) => step === order.status)
  return (
    <>
      <div className="flex flex-wrap items-center gap-4">
        <OrderStatusBadge status={order.status} />
        <time dateTime={order.createdAt} className="text-sm text-muted">
          {formatDate(order.createdAt)}
        </time>
      </div>
      {progress >= 0 && (
        <ol aria-label="Этапы заказа" className="grid gap-2 sm:grid-cols-5">
          {orderSteps.map((step, index) => (
            <li
              key={step}
              aria-current={step === order.status ? 'step' : undefined}
              className={`border-l-2 px-3 py-2 text-sm sm:border-t-2 sm:border-l-0 ${index <= progress ? 'border-accent text-ink' : 'border-line text-muted'}`}
            >
              {statusLabels[step]}
            </li>
          ))}
        </ol>
      )}
      <div className="grid gap-5 md:grid-cols-2">
        <Card className="grid h-fit gap-3 p-5">
          <h2 className="font-serif text-2xl">Адрес доставки</h2>
          <p className="break-words">{formatAddress(order.address)}</p>
          {order.comment && (
            <>
              <h3 className="font-semibold">Комментарий</h3>
              <p className="break-words whitespace-pre-wrap text-muted">{order.comment}</p>
            </>
          )}
        </Card>
        <Card className="grid gap-4 p-5">
          <h2 className="font-serif text-2xl">Состав заказа</h2>
          <ul className="grid gap-3">
            {order.items.map((item) => (
              <li
                key={item.productId}
                className="flex flex-wrap items-start justify-between gap-2 text-sm"
              >
                <span className="min-w-0 break-words">
                  {item.productName} × {item.quantity}
                </span>
                <span className="text-muted">
                  <PriceDisplay value={item.unitPrice} /> за единицу
                </span>
              </li>
            ))}
          </ul>
          <p className="flex justify-between gap-2 border-t border-line pt-4">
            Итого <PriceDisplay value={order.total} />
          </p>
        </Card>
      </div>
    </>
  )
}
function OrderAction({
  order,
  scope,
  admin,
  reload,
}: {
  order: OrderResponseDto
  scope: Scope
  admin: boolean
  reload: () => unknown
}) {
  const [confirm, setConfirm] = useState(false)
  const [selection, setSelection] = useState('')
  const choices = transitions[order.status]
  const selected = choices.find((value) => value === selection)
  const action = useMutation({
    mutationFn: (target: OrderStatus) =>
      admin ? api.updateOrderStatus(order.id, { status: target }) : api.cancelOrder(order.id),
    onSuccess: async (updated) => {
      setConfirm(false)
      setSelection('')
      await refreshOrder(scope, updated, admin)
      notify(admin ? 'Статус обновлён.' : 'Заказ отменён.')
    },
    onError: () => {
      void reload()
    },
  })
  if (admin)
    return (
      <section className="grid max-w-sm gap-3">
        <p className="text-sm text-muted">Пользователь №{order.userId}</p>
        <MutationError error={action.error} />
        {choices.length > 0 && (
          <form
            className="grid gap-3"
            onSubmit={(event) => {
              event.preventDefault()
              if (selected && !action.isPending) action.mutate(selected)
            }}
          >
            <FormField id="order-status" label="Следующий статус">
              <Select
                id="order-status"
                value={selected ?? ''}
                onChange={(event) => setSelection(event.target.value)}
              >
                <option value="">Выберите статус</option>
                {choices.map((value) => (
                  <option key={value} value={value}>
                    {statusLabels[value]}
                  </option>
                ))}
              </Select>
            </FormField>
            <Button
              type="submit"
              busy={action.isPending}
              disabled={!selected}
              className="justify-self-start"
            >
              Обновить статус
            </Button>
          </form>
        )}
      </section>
    )
  const canCancel = choices.includes('CANCELLED')
  const showConfirm = confirm && canCancel
  return (
    <>
      {!showConfirm && <MutationError error={action.error} />}
      {canCancel && (
        <Button
          variant="danger"
          className="justify-self-start"
          onClick={() => {
            action.reset()
            setConfirm(true)
          }}
        >
          Отменить заказ
        </Button>
      )}
      {showConfirm && (
        <ConfirmDialog
          title="Отменить заказ?"
          description="Отменённый заказ останется в истории."
          confirmLabel="Подтвердить отмену"
          busy={action.isPending}
          error={action.error}
          onClose={() => setConfirm(false)}
          onConfirm={() => action.mutate('CANCELLED')}
        />
      )}
    </>
  )
}
function OrderDetails({ id, scope, admin }: { id: number; scope: Scope; admin: boolean }) {
  const query = useOrder(scope, id, admin)
  return (
    <Page title={`Заказ №${id}`}>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Link className={textLink} to={admin ? '/admin/orders' : '/orders'}>
          К списку заказов
        </Link>
        {query.data && (
          <Button variant="secondary" busy={query.isFetching} onClick={() => void query.refetch()}>
            Обновить данные
          </Button>
        )}
      </div>
      {query.isPending ? (
        <Skeleton />
      ) : query.isError ? (
        <ErrorState error={query.error} retry={query.refetch} />
      ) : (
        <>
          <OrderContents order={query.data} />
          <OrderAction order={query.data} scope={scope} admin={admin} reload={query.refetch} />
        </>
      )}
    </Page>
  )
}
export default function OrderDetailsPage({ admin = false }: { admin?: boolean }) {
  const { scope } = useSession()
  const id = readId(useParams().id)
  if (!scope) return null
  return id ? (
    <OrderDetails key={id} id={id} scope={scope} admin={admin} />
  ) : (
    <Page title="Заказ">
      <EmptyState title="Заказ не найден" />
    </Page>
  )
}

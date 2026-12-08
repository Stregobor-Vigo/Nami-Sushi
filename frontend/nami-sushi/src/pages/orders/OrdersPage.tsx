import { Link, useSearchParams } from 'react-router-dom'
import { useSession } from '../../features/auth'
import { useOrders } from '../../features/orders'
import type { Scope } from '../../shared/api/query'
import { formatDate, readPage } from '../../shared/lib/values'
import { Page } from '../../shared/ui/page'
import {
  Card,
  EmptyState,
  ErrorState,
  OrderStatusBadge,
  Pagination,
  PriceDisplay,
  Skeleton,
  textLink,
} from '../../shared/ui/primitives'
import AccountNav from '../account/AccountNav'

function OrdersList({ admin, scope }: { admin: boolean; scope: Scope }) {
  const [params, setParams] = useSearchParams()
  const orders = useOrders(scope, { page: readPage(params.get('page')), size: 12 }, admin)
  if (orders.isPending) return <Skeleton />
  if (orders.isError) return <ErrorState error={orders.error} retry={orders.refetch} />
  const result = orders.data
  return (
    <>
      {!result.content.length ? (
        <EmptyState title="Заказов пока нет" />
      ) : (
        <ul className="grid gap-3">
          {result.content.map((order) => (
            <li key={order.id}>
              <Card className="grid items-center gap-3 p-4 sm:grid-cols-2 md:grid-cols-4">
                <Link className={textLink} to={`${admin ? '/admin' : ''}/orders/${order.id}`}>
                  Заказ №{order.id}
                </Link>
                <time dateTime={order.createdAt} className="text-sm text-muted">
                  {formatDate(order.createdAt)}
                </time>
                <div>
                  <OrderStatusBadge status={order.status} />
                </div>
                <div className="md:text-right">
                  <PriceDisplay value={order.total} />
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      <Pagination
        page={result.page}
        total={result.totalPages}
        onChange={(page) => setParams(page ? { page: String(page) } : {})}
      />
    </>
  )
}
export default function OrdersPage({ admin = false }: { admin?: boolean }) {
  const { scope } = useSession()
  return (
    <Page title={admin ? 'Управление заказами' : 'Мои заказы'}>
      {!admin && <AccountNav />}
      {scope && <OrdersList scope={scope} admin={admin} />}
    </Page>
  )
}

import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useProducts } from '../../features/catalog'
import { readId, readPage } from '../../shared/lib/values'
import { Page } from '../../shared/ui/page'
import {
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Pagination,
  PriceDisplay,
  Skeleton,
  primaryLink,
  textLink,
} from '../../shared/ui/primitives'

export default function AdminProductsPage() {
  const [params, setParams] = useSearchParams()
  const result = useProducts({ page: readPage(params.get('page')), size: 12 })
  const navigate = useNavigate()
  return (
    <Page
      title="Товары"
      intro="В списке только товары, доступные в публичном меню. Недоступный товар можно открыть по его ID."
    >
      <Link to="/admin/products/new" className={`${primaryLink} justify-self-start`}>
        Создать товар
      </Link>
      <form
        className="flex max-w-md flex-wrap items-end gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const value = new FormData(event.currentTarget).get('id')
          const id = readId(typeof value === 'string' ? value : null)
          if (id) navigate(`/admin/products/${id}/edit`)
        }}
      >
        <FormField id="lookup-product" label="ID товара">
          <Input
            id="lookup-product"
            name="id"
            type="number"
            required
            min={1}
            max={Number.MAX_SAFE_INTEGER}
          />
        </FormField>
        <Button type="submit" variant="secondary">
          Открыть товар
        </Button>
      </form>
      {result.isPending ? (
        <Skeleton />
      ) : result.isError ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : (
        <>
          {result.data.content.length ? (
            <ul className="grid gap-3">
              {result.data.content.map((product) => (
                <li key={product.id}>
                  <Card className="flex flex-wrap items-center justify-between gap-4 p-4">
                    <Link
                      className={`${textLink} min-w-0 break-words`}
                      to={`/admin/products/${product.id}/edit`}
                    >
                      #{product.id} · {product.name}
                    </Link>
                    <PriceDisplay value={product.price} />
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="В витрине пока нет товаров" />
          )}
          <Pagination
            page={result.data.page}
            total={result.data.totalPages}
            onChange={(page) => setParams(page ? { page: String(page) } : {})}
          />
        </>
      )}
    </Page>
  )
}

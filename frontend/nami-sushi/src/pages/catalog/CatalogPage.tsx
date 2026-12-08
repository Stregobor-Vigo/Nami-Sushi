import { useCallback, useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Search } from 'lucide-react'
import { useCategories, useProducts } from '../../features/catalog'
import { readId, readPage } from '../../shared/lib/values'
import { Page } from '../../shared/ui/page'
import {
  EmptyState,
  ErrorState,
  FormField,
  Input,
  Pagination,
  Select,
  Skeleton,
} from '../../shared/ui/primitives'
import { ProductGrid } from '../../widgets/ProductGrid'

function SearchInput({ value, update }: { value: string; update: (name: string) => void }) {
  const [draft, setDraft] = useState(value)
  const [previous, setPrevious] = useState(value)
  if (previous !== value) {
    setPrevious(value)
    setDraft(value)
  }
  useEffect(() => {
    if (draft === value) return
    const timer = setTimeout(() => update(draft), 300)
    return () => clearTimeout(timer)
  }, [draft, update, value])
  return (
    <FormField id="catalog-search" label="Название блюда">
      <div className="relative">
        <Search
          size={17}
          aria-hidden
          className="pointer-events-none absolute top-3.5 left-3 text-muted"
        />
        <Input
          id="catalog-search"
          type="search"
          value={draft}
          className="pl-9"
          placeholder="Найти блюдо"
          onChange={(event) => setDraft(event.target.value)}
        />
      </div>
    </FormField>
  )
}
export default function CatalogPage() {
  const [params, setParams] = useSearchParams()
  const categoryId = readId(params.get('categoryId'))
  const name = params.get('name') ?? ''
  const page = readPage(params.get('page'))
  const requestedSize = readId(params.get('size'))
  const size = requestedSize ? Math.min(requestedSize, 100) : 12
  const products = useProducts({ categoryId, name, page, size })
  const categories = useCategories()
  const update = useCallback(
    (key: string, value: string, replace = false) => {
      setParams(
        (current) => {
          const next = new URLSearchParams(current)
          if (value) next.set(key, value)
          else next.delete(key)
          if (key !== 'page') next.delete('page')
          return next
        },
        { replace },
      )
    },
    [setParams],
  )
  const search = useCallback((value: string) => update('name', value, true), [update])
  return (
    <Page title="Меню Nami Sushi">
      <div className="grid gap-4 sm:grid-cols-2">
        <SearchInput value={name} update={search} />
        <FormField id="catalog-category" label="Категория">
          <Select
            id="catalog-category"
            value={categoryId ?? ''}
            onChange={(event) => update('categoryId', event.target.value)}
          >
            <option value="">Все категории</option>
            {categoryId && !categories.data?.some((category) => category.id === categoryId) && (
              <option value={categoryId}>Категория {categoryId}</option>
            )}
            {categories.data?.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {categories.isError && <ErrorState error={categories.error} retry={categories.refetch} />}
      {products.isPending ? (
        <Skeleton />
      ) : products.isError ? (
        <ErrorState error={products.error} retry={products.refetch} />
      ) : (
        <>
          {products.data.content.length ? (
            <ProductGrid products={products.data.content} />
          ) : (
            <EmptyState
              title="Блюда не найдены"
              description="Попробуйте изменить запрос или выбрать другую категорию."
            />
          )}
          <Pagination
            page={products.data.page}
            total={products.data.totalPages}
            onChange={(next) => update('page', next ? String(next) : '')}
          />
        </>
      )}
    </Page>
  )
}

import { Link, useLocation } from 'react-router-dom'
import { ArrowUpRight } from 'lucide-react'
import { useSession } from '../features/auth'
import { useCartMutation } from '../features/cart'
import type { CategoryResponseDto, ProductResponseDto } from '../shared/api/contracts'
import { formatWeight } from '../shared/lib/values'
import {
  Button,
  Card,
  ImageWithFallback,
  MutationError,
  PriceDisplay,
  secondaryLink,
} from '../shared/ui/primitives'

export function AddToCart({
  product,
  quantity = 1,
}: {
  product: ProductResponseDto
  quantity?: number
}) {
  const { scope } = useSession()
  const location = useLocation()
  const add = useCartMutation(scope)
  if (!product.available)
    return (
      <Button disabled variant="secondary">
        Недоступно
      </Button>
    )
  if (!scope)
    return (
      <Link
        to="/login"
        state={{ from: location.pathname + location.search + location.hash }}
        className={secondaryLink}
      >
        Войти для заказа
      </Link>
    )
  return (
    <div className="grid gap-2">
      <Button
        variant="secondary"
        className="border-accent/65 text-accent"
        busy={add.isPending}
        aria-label={`Добавить ${product.name} в корзину`}
        onClick={() => add.mutate({ type: 'add', productId: product.id, quantity })}
      >
        + Добавить
      </Button>
      <MutationError error={add.error} />
    </div>
  )
}

export function ProductGrid({ products }: { products: ProductResponseDto[] }) {
  return (
    <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
      {products.map((product) => (
        <Card key={product.id} className="group grid content-start">
          <Link
            to={`/products/${product.id}`}
            tabIndex={-1}
            aria-hidden
            className="block aspect-[8/5] overflow-hidden bg-raised"
          >
            <ImageWithFallback
              src={product.imageUrl}
              alt={product.name}
              className="transition-transform duration-400 group-hover:scale-105"
            />
          </Link>
          <div className="grid gap-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <h3 className="min-w-0 break-words font-serif text-2xl">
                <Link className="hover:text-accent" to={`/products/${product.id}`}>
                  {product.name}
                </Link>
              </h3>
              <small className="text-muted">{formatWeight(product.weight)}</small>
            </div>
            <p className="line-clamp-3 min-h-10 break-words text-sm text-muted">
              {product.description}
            </p>
            <div className="flex flex-wrap items-start justify-between gap-3 border-t border-line pt-4">
              <PriceDisplay value={product.price} />
              <AddToCart product={product} />
            </div>
          </div>
        </Card>
      ))}
    </div>
  )
}
const icons: Record<string, string> = {
  Роллы: '🍣',
  Суши: '🍱',
  Сеты: '🥢',
  Закуски: '🥟',
  Напитки: '🍵',
}
export function CategoryNavigation({ categories }: { categories: CategoryResponseDto[] }) {
  return (
    <ul className="grid gap-3 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5">
      {categories.map((category) => (
        <li key={category.id}>
          <Link
            to={`/catalog?categoryId=${category.id}`}
            className="flex min-h-18 items-center gap-3 border border-line bg-surface p-4 transition-colors hover:border-accent/60 hover:bg-raised"
          >
            <span className="text-xl" aria-hidden>
              {Object.hasOwn(icons, category.name) ? icons[category.name] : '🥢'}
            </span>
            <span className="min-w-0 flex-1 break-words text-sm font-semibold">
              {category.name}
            </span>
            <ArrowUpRight size={16} aria-hidden className="shrink-0 text-accent" />
          </Link>
        </li>
      ))}
    </ul>
  )
}

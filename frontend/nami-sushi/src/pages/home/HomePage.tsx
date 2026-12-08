import { ArrowUpRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useCategories, useProducts } from '../../features/catalog'
import {
  EmptyState,
  ErrorState,
  Skeleton,
  primaryLink,
  shell,
  textLink,
} from '../../shared/ui/primitives'
import { CategoryNavigation, ProductGrid } from '../../widgets/ProductGrid'
import hero from '../../assets/sushi-hero.webp'

export default function HomePage() {
  const categories = useCategories()
  const products = useProducts({ page: 0, size: 3 })
  return (
    <>
      <section
        className={`${shell} grid items-center gap-6 py-10 md:min-h-[36.875rem] md:grid-cols-2 md:gap-12 md:py-16`}
      >
        <div className="grid justify-items-start gap-6">
          <p className="flex items-center gap-3 text-xs font-bold tracking-[.2em] text-accent">
            <span aria-hidden className="h-px w-6 bg-accent" />
            ЯПОНСКАЯ КУХНЯ · ДОСТАВКА
          </p>
          <h1 className="font-serif text-display tracking-tight">
            Вкус, который
            <br />
            <em className="text-accent">объединяет.</em>
          </h1>
          <p className="max-w-md text-sm leading-loose text-muted">
            Искусство японской кухни в каждой детали. Роллы, суши и сеты, которыми хочется делиться.
          </p>
          <Link to="/catalog" className={`${primaryLink} md:mt-2`}>
            Смотреть меню <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        <figure className="relative my-4 min-w-0 md:my-0">
          <img
            src={hero}
            alt="Ассорти японских суши и роллов"
            fetchPriority="high"
            width={1200}
            height={800}
            className="h-60 w-full rounded-xs bg-surface object-cover brightness-[.82] sm:h-80 lg:h-hero"
          />
          <span
            aria-hidden
            className="pointer-events-none absolute -top-12 right-0 font-serif text-8xl text-brand/35"
          >
            波
          </span>
          <figcaption className="mt-3 text-right text-xs tracking-wider text-muted">
            Искусство вкуса
          </figcaption>
        </figure>
      </section>
      <section
        id="categories"
        className={`${shell} grid gap-7 border-t border-line py-12 md:py-16`}
      >
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="mb-2 text-xs font-bold tracking-widest text-accent">НАШЕ МЕНЮ</p>
            <h2 className="font-serif text-3xl md:text-4xl">Выбери своё настроение</h2>
          </div>
          <Link to="/catalog" className={textLink}>
            Всё меню <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        {categories.isPending ? (
          <Skeleton />
        ) : categories.isError ? (
          <ErrorState error={categories.error} retry={categories.refetch} />
        ) : categories.data.length ? (
          <CategoryNavigation categories={categories.data} />
        ) : (
          <EmptyState title="Категорий пока нет" />
        )}
      </section>
      <section className={`${shell} grid gap-7 border-t border-line py-12 md:py-16`}>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-serif text-3xl md:text-4xl">Блюда из меню</h2>
          <Link to="/catalog" className={textLink}>
            Смотреть всё <ArrowUpRight size={16} aria-hidden />
          </Link>
        </div>
        {products.isPending ? (
          <Skeleton />
        ) : products.isError ? (
          <ErrorState error={products.error} retry={products.refetch} />
        ) : products.data.content.length ? (
          <ProductGrid products={products.data.content} />
        ) : (
          <EmptyState title="В меню пока нет доступных блюд" />
        )}
      </section>
    </>
  )
}

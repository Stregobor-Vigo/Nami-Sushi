import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useParams } from 'react-router-dom'
import type { z } from 'zod'
import { useSession } from '../../features/auth'
import { useProduct, useReviews } from '../../features/catalog'
import { api } from '../../shared/api/client'
import { keys, queryClient } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'
import { formatDate, formatWeight, readId } from '../../shared/lib/values'
import { reviewSchema } from '../../shared/lib/validation'
import { Page } from '../../shared/ui/page'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorState,
  FormField,
  ImageWithFallback,
  MutationError,
  Pagination,
  PriceDisplay,
  QuantitySelector,
  Select,
  Skeleton,
  textLink,
} from '../../shared/ui/primitives'
import { fieldError } from '../../shared/ui/a11y'
import { FormTextarea } from '../../shared/ui/form'
import { AddToCart } from '../../widgets/ProductGrid'

function Reviews({ id }: { id: number }) {
  const [page, setPage] = useState(0)
  const [posted, setPosted] = useState(false)
  const { scope } = useSession()
  const reviews = useReviews(id, { page, size: 8 })
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof reviewSchema>>({
    resolver: zodResolver(reviewSchema),
    defaultValues: { rating: 5, comment: '' },
  })
  const save = useMutation({
    mutationFn: (data: z.infer<typeof reviewSchema>) =>
      api.postReview(id, { rating: data.rating, comment: data.comment || null }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: keys.reviewsRoot(id) })
      if (useSessionStore.getState().generation !== scope?.generation) return
      setPage(0)
      reset()
      setPosted(true)
    },
  })
  return (
    <section className="grid gap-5 border-t border-line pt-7">
      <h2 className="font-serif text-3xl">Отзывы</h2>
      {reviews.isPending ? (
        <Skeleton cards={1} />
      ) : reviews.isError ? (
        <ErrorState error={reviews.error} retry={reviews.refetch} />
      ) : (
        <>
          {reviews.data.content.length ? (
            <ul className="grid gap-3">
              {reviews.data.content.map((review) => (
                <li key={review.id}>
                  <Card className="grid gap-2 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <strong className="break-all">{review.username}</strong>
                      <Badge>{review.rating} из 5</Badge>
                    </div>
                    <time dateTime={review.createdAt} className="text-xs text-muted">
                      {formatDate(review.createdAt)}
                    </time>
                    {review.comment && (
                      <p className="break-words whitespace-pre-wrap">{review.comment}</p>
                    )}
                  </Card>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Отзывов пока нет" />
          )}
          <Pagination page={reviews.data.page} total={reviews.data.totalPages} onChange={setPage} />
        </>
      )}
      {scope ? (
        <form
          className="grid max-w-xl gap-4"
          noValidate
          onSubmit={handleSubmit((values) => save.mutate(values))}
        >
          <h3 className="font-serif text-xl">Оставить отзыв</h3>
          {posted && (
            <p role="status" className="text-success">
              Отзыв опубликован.
            </p>
          )}
          <MutationError error={save.error} conflict="Вы уже оставили отзыв для этого товара." />
          <FormField id="review-rating" label="Оценка" error={errors.rating?.message}>
            <Select
              id="review-rating"
              {...fieldError('review-rating', errors.rating?.message)}
              {...register('rating', { valueAsNumber: true })}
            >
              {[1, 2, 3, 4, 5].map((rating) => (
                <option key={rating} value={rating}>
                  {rating}
                </option>
              ))}
            </Select>
          </FormField>
          <FormTextarea
            id="review-comment"
            label="Комментарий к отзыву"
            maxLength={1000}
            error={errors.comment?.message}
            {...register('comment')}
          />
          <Button type="submit" busy={save.isPending} className="justify-self-start">
            Опубликовать отзыв
          </Button>
        </form>
      ) : (
        <Link className={textLink} to="/login" state={{ from: `/products/${id}` }}>
          Войти, чтобы оставить отзыв
        </Link>
      )}
    </section>
  )
}
function ProductDetails({ id }: { id: number }) {
  const result = useProduct(id)
  const [quantity, setQuantity] = useState(1)
  const { scope } = useSession()
  if (result.isPending)
    return (
      <Page title="Блюдо">
        <Skeleton cards={1} />
      </Page>
    )
  if (result.isError)
    return (
      <Page title="Блюдо">
        <ErrorState error={result.error} retry={result.refetch} />
      </Page>
    )
  const product = result.data
  return (
    <Page title={product.name} eyebrow={product.category.name}>
      <div className="grid gap-6 md:grid-cols-2 md:gap-9">
        <div className="aspect-[4/3] overflow-hidden bg-surface">
          <ImageWithFallback src={product.imageUrl} alt={product.name} priority />
        </div>
        <div className="grid content-start justify-items-start gap-5">
          <Badge tone={product.available ? 'success' : 'muted'}>
            {product.available ? 'В меню' : 'Сейчас недоступно'}
          </Badge>
          <p className="break-words whitespace-pre-wrap text-muted">{product.description}</p>
          <dl className="grid grid-cols-2 gap-x-6 gap-y-3">
            <dt className="text-muted">Вес</dt>
            <dd>{formatWeight(product.weight)}</dd>
            <dt className="text-muted">Цена</dt>
            <dd>
              <PriceDisplay value={product.price} />
            </dd>
          </dl>
          {product.available && scope && (
            <QuantitySelector value={quantity} onChange={setQuantity} />
          )}
          <AddToCart product={product} quantity={quantity} />
        </div>
      </div>
      <Reviews key={`${id}:${scope?.generation}`} id={id} />
    </Page>
  )
}
export default function ProductPage() {
  const id = readId(useParams().id)
  return id ? (
    <ProductDetails key={id} id={id} />
  ) : (
    <Page title="Блюдо">
      <EmptyState title="Блюдо не найдено" />
    </Page>
  )
}

import { useState } from 'react'
import { useForm, useWatch } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import type { z } from 'zod'
import { useSession } from '../../features/auth'
import { useCategories, useProduct } from '../../features/catalog'
import { refreshInventory } from '../../features/admin'
import { api } from '../../shared/api/client'
import type { ProductResponseDto } from '../../shared/api/contracts'
import type { Scope } from '../../shared/api/query'
import { productSchema } from '../../shared/lib/validation'
import { readId } from '../../shared/lib/values'
import { currency, weightUnit } from '../../shared/config/config'
import { Page } from '../../shared/ui/page'
import { FormInput, FormTextarea } from '../../shared/ui/form'
import {
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  FormField,
  ImageWithFallback,
  MutationError,
  Select,
  Skeleton,
  textLink,
} from '../../shared/ui/primitives'
import { fieldError } from '../../shared/ui/a11y'
import { notify } from '../../shared/ui/toast-store'

function Editor({ scope, product }: { scope: Scope; product?: ProductResponseDto }) {
  const navigate = useNavigate()
  const categories = useCategories()
  const [confirm, setConfirm] = useState(false)
  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<z.infer<typeof productSchema>>({
    resolver: zodResolver(productSchema),
    defaultValues: product
      ? { ...product, price: String(product.price), categoryId: product.category.id }
      : {
          name: '',
          description: '',
          price: '',
          weight: 0,
          categoryId: 0,
          imageUrl: '',
          available: true,
        },
  })
  const preview = useWatch({ control, name: 'imageUrl' })
  const save = useMutation({
    mutationFn: (values: z.infer<typeof productSchema>) => {
      const request = {
        name: values.name,
        description: values.description,
        price: Number(values.price.replace(',', '.')),
        weight: values.weight,
        imageUrl: values.imageUrl,
        categoryId: values.categoryId,
        available: values.available,
      }
      return product ? api.updateProduct(product.id, request) : api.createProduct(request)
    },
    onSuccess: async (result) => {
      await refreshInventory(scope, result.id)
      reset({ ...result, price: String(result.price), categoryId: result.category.id })
      notify('Товар сохранён.')
      if (!product) navigate(`/admin/products/${result.id}/edit`, { replace: true })
    },
  })
  const remove = useMutation({
    mutationFn: api.deleteProduct,
    onSuccess: async () => {
      setConfirm(false)
      notify('Товар удалён.')
      navigate('/admin/products', { replace: true })
      await refreshInventory(scope, product?.id)
    },
  })
  return (
    <Page title={product ? `Товар №${product.id}` : 'Новый товар'}>
      <Link to="/admin/products" className={textLink}>
        К списку товаров
      </Link>
      {categories.isPending ? (
        <Skeleton cards={1} />
      ) : categories.isError ? (
        <ErrorState error={categories.error} retry={categories.refetch} />
      ) : (
        <div className="grid gap-5 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
          <Card className="p-4 sm:p-6">
            <form
              className="grid gap-4"
              noValidate
              onSubmit={handleSubmit((values) => save.mutate(values))}
            >
              <MutationError error={save.error} />
              <FormInput
                id="product-name"
                label="Название товара"
                error={errors.name?.message}
                {...register('name')}
              />
              <FormTextarea
                id="product-description"
                label="Описание"
                error={errors.description?.message}
                {...register('description')}
              />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormInput
                  id="product-price"
                  label={`Цена, ${currency}`}
                  inputMode="decimal"
                  error={errors.price?.message}
                  {...register('price')}
                />
                <FormInput
                  id="product-weight"
                  label={`Вес, ${weightUnit}`}
                  type="number"
                  error={errors.weight?.message}
                  {...register('weight', { valueAsNumber: true })}
                />
              </div>
              <FormInput
                id="product-image"
                label="URL изображения"
                type="url"
                error={errors.imageUrl?.message}
                {...register('imageUrl')}
              />
              <FormField id="product-category" label="Категория" error={errors.categoryId?.message}>
                <Select
                  id="product-category"
                  {...fieldError('product-category', errors.categoryId?.message)}
                  {...register('categoryId', { valueAsNumber: true })}
                >
                  <option value={0}>Выберите категорию</option>
                  {categories.data.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </Select>
              </FormField>
              {!categories.data.length && (
                <Link to="/admin/categories" className={textLink}>
                  Сначала создайте категорию
                </Link>
              )}
              <Checkbox {...register('available')}>Доступен в меню</Checkbox>
              <div className="flex flex-wrap gap-3">
                <Button
                  type="submit"
                  busy={save.isPending}
                  disabled={!categories.data.length || remove.isPending}
                >
                  Сохранить товар
                </Button>
                {product && (
                  <Button
                    variant="danger"
                    disabled={save.isPending}
                    onClick={() => {
                      remove.reset()
                      setConfirm(true)
                    }}
                  >
                    Удалить товар
                  </Button>
                )}
              </div>
            </form>
          </Card>
          <Card className="grid h-fit gap-3 p-4">
            <h2 className="font-serif text-xl">Предпросмотр изображения</h2>
            <div className="aspect-[4/3] overflow-hidden">
              <ImageWithFallback src={preview} alt="Изображение товара" />
            </div>
          </Card>
        </div>
      )}
      {product && confirm && (
        <ConfirmDialog
          title="Удалить товар?"
          description="Товар исчезнет из меню. Позиции существующих заказов сохранятся."
          confirmLabel="Удалить"
          busy={remove.isPending}
          error={remove.error}
          onClose={() => setConfirm(false)}
          onConfirm={() => remove.mutate(product.id)}
        />
      )}
    </Page>
  )
}
function ExistingProduct({ scope, id }: { scope: Scope; id: number }) {
  const product = useProduct(id)
  if (product.isPending)
    return (
      <Page title={`Товар №${id}`}>
        <Skeleton cards={1} />
      </Page>
    )
  if (product.isError)
    return (
      <Page title={`Товар №${id}`}>
        <ErrorState error={product.error} retry={product.refetch} />
      </Page>
    )
  return <Editor scope={scope} product={product.data} />
}
export default function AdminProductEditor({ edit = false }: { edit?: boolean }) {
  const { scope } = useSession()
  const id = readId(useParams().id)
  if (!scope) return null
  if (!edit) return <Editor scope={scope} />
  return id ? (
    <ExistingProduct key={id} scope={scope} id={id} />
  ) : (
    <Page title="Товар">
      <EmptyState title="Товар не найден" />
    </Page>
  )
}

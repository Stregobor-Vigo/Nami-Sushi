import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useMutation } from '@tanstack/react-query'
import { useSession } from '../../features/auth'
import { useCategories } from '../../features/catalog'
import { refreshInventory } from '../../features/admin'
import { api } from '../../shared/api/client'
import { normalizeError } from '../../shared/api/errors'
import type { Scope } from '../../shared/api/query'
import type { CategoryResponseDto, CategoryRequest } from '../../shared/api/contracts'
import { categorySchema } from '../../shared/lib/validation'
import { Page } from '../../shared/ui/page'
import { FormInput } from '../../shared/ui/form'
import {
  Button,
  Card,
  ConfirmDialog,
  Dialog,
  EmptyState,
  ErrorState,
  MutationError,
  Skeleton,
} from '../../shared/ui/primitives'
import { notify } from '../../shared/ui/toast-store'

function CategoryEditor({
  item,
  scope,
  onClose,
}: {
  item?: CategoryResponseDto
  scope: Scope
  onClose: () => void
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CategoryRequest>({
    resolver: zodResolver(categorySchema),
    defaultValues: { name: item?.name ?? '' },
  })
  const write = useMutation({
    mutationFn: (data: CategoryRequest) =>
      item ? api.updateCategory(item.id, data) : api.createCategory(data),
    onSuccess: async () => {
      await refreshInventory(scope)
      notify('Категория сохранена.')
      onClose()
    },
    onError: () => {
      void refreshInventory(scope)
    },
  })
  return (
    <Dialog
      title={item ? 'Изменить категорию' : 'Новая категория'}
      onClose={onClose}
      busy={write.isPending}
    >
      <form className="grid gap-4" noValidate onSubmit={handleSubmit((data) => write.mutate(data))}>
        <MutationError error={write.error} conflict="Категория с таким именем уже существует." />
        <FormInput
          id="category-name"
          label="Название категории"
          error={errors.name?.message}
          {...register('name')}
        />
        <Button busy={write.isPending} type="submit">
          Сохранить категорию
        </Button>
      </form>
    </Dialog>
  )
}
function CategoryManager({ scope }: { scope: Scope }) {
  const categories = useCategories()
  const [editor, setEditor] = useState<{ item?: CategoryResponseDto } | null>(null)
  const [target, setTarget] = useState<CategoryResponseDto | null>(null)
  const remove = useMutation({
    mutationFn: api.deleteCategory,
    onSuccess: async () => {
      await refreshInventory(scope)
      notify('Категория удалена.')
      setTarget(null)
    },
    onError: () => {
      void refreshInventory(scope)
    },
  })
  return (
    <>
      <Button className="justify-self-start" onClick={() => setEditor({})}>
        Создать категорию
      </Button>
      {categories.isPending ? (
        <Skeleton />
      ) : categories.isError ? (
        <ErrorState error={categories.error} retry={categories.refetch} />
      ) : categories.data.length ? (
        <ul className="grid gap-3">
          {categories.data.map((item) => (
            <li key={item.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3 p-4">
                <strong className="break-all">{item.name}</strong>
                <div className="flex flex-wrap gap-2">
                  <Button variant="secondary" onClick={() => setEditor({ item })}>
                    Изменить
                  </Button>
                  <Button
                    variant="danger"
                    onClick={() => {
                      remove.reset()
                      setTarget(item)
                    }}
                  >
                    Удалить
                  </Button>
                </div>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="Категорий пока нет" />
      )}
      {editor && (
        <CategoryEditor item={editor.item} scope={scope} onClose={() => setEditor(null)} />
      )}
      {target && (
        <ConfirmDialog
          title="Удалить категорию?"
          description={`Категория «${target.name}» будет удалена, если с ней не связаны товары.`}
          confirmLabel="Удалить"
          busy={remove.isPending}
          error={
            remove.error && normalizeError(remove.error).status !== 409 ? remove.error : undefined
          }
          conflict={
            remove.error && normalizeError(remove.error).status === 409
              ? 'Категория используется товарами и не может быть удалена.'
              : undefined
          }
          onClose={() => setTarget(null)}
          onConfirm={() => remove.mutate(target.id)}
        />
      )}
    </>
  )
}
export default function AdminCategoriesPage() {
  const { scope } = useSession()
  return <Page title="Категории">{scope && <CategoryManager scope={scope} />}</Page>
}

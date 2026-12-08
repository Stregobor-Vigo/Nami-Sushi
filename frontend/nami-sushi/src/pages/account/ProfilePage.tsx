import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import type { z } from 'zod'
import type { UserResponseDto } from '../../shared/api/contracts'
import { api } from '../../shared/api/client'
import { keys, queryClient } from '../../shared/api/query'
import { useSessionStore } from '../../shared/api/session'
import { profileSchema } from '../../shared/lib/validation'
import { Button, Card, MutationError } from '../../shared/ui/primitives'
import { notify } from '../../shared/ui/toast-store'
import { FormInput } from '../../shared/ui/form'
import { Page } from '../../shared/ui/page'
import { signOut, useSession } from '../../features/auth'
import AccountNav from './AccountNav'

function ProfileForm({ user, generation }: { user: UserResponseDto; generation: number }) {
  const [error, setError] = useState<unknown>()
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof profileSchema>>({
    resolver: zodResolver(profileSchema),
    defaultValues: { name: user.name, phone: user.phone ?? '' },
  })
  return (
    <form
      className="grid gap-4"
      noValidate
      onSubmit={handleSubmit(async (values) => {
        setError(undefined)
        try {
          const updated = await api.updateProfile({
            name: values.name,
            phone: values.phone || null,
          })
          if (generation !== useSessionStore.getState().generation) return
          await queryClient.cancelQueries({ queryKey: keys.profile(generation) })
          if (generation !== useSessionStore.getState().generation) return
          queryClient.setQueryData(keys.profile(generation), updated)
          reset({ name: updated.name, phone: updated.phone ?? '' })
          notify('Профиль обновлён.')
        } catch (failure) {
          setError(failure)
        }
      })}
    >
      <MutationError error={error} />
      <FormInput
        id="profile-name"
        label="Имя"
        autoComplete="name"
        error={errors.name?.message}
        {...register('name')}
      />
      <FormInput
        id="profile-phone"
        label="Телефон"
        type="tel"
        autoComplete="tel"
        error={errors.phone?.message}
        {...register('phone')}
      />
      <Button type="submit" busy={isSubmitting} className="justify-self-start">
        Сохранить профиль
      </Button>
    </form>
  )
}
export default function ProfilePage() {
  const { user, scope } = useSession()
  if (!user || !scope) return null
  return (
    <Page title="Личный кабинет">
      <AccountNav />
      <Card className="grid max-w-xl gap-5 p-5 sm:p-7">
        <dl className="grid gap-2 break-all text-sm">
          <div>
            <dt className="text-muted">Логин</dt>
            <dd>{user.username}</dd>
          </div>
          <div>
            <dt className="text-muted">Email</dt>
            <dd>{user.email}</dd>
          </div>
        </dl>
        <ProfileForm key={scope.generation} user={user} generation={scope.generation} />
      </Card>
      <Button variant="secondary" className="justify-self-start" onClick={signOut}>
        Выйти из аккаунта
      </Button>
    </Page>
  )
}

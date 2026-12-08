import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { z } from 'zod'
import { api } from '../../shared/api/client'
import { Button, MutationError, textLink } from '../../shared/ui/primitives'
import { FormInput } from '../../shared/ui/form'
import { registerSchema } from '../../shared/lib/validation'
import { returnState } from '../../shared/lib/values'
import AuthFrame from './AuthFrame'

export default function RegisterPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const next = returnState(location.state).from
  const [error, setError] = useState<unknown>()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof registerSchema>>({
    resolver: zodResolver(registerSchema),
    defaultValues: { username: '', email: '', name: '', password: '', confirmation: '' },
  })
  return (
    <AuthFrame
      title="Регистрация"
      intro="Создайте аккаунт Nami Sushi."
      footer={
        <>
          Уже есть аккаунт?{' '}
          <Link className={textLink} to="/login" state={{ from: next }}>
            Войти
          </Link>
        </>
      }
    >
      <form
        className="grid gap-4"
        noValidate
        onSubmit={handleSubmit(async ({ username, email, name, password }) => {
          setError(undefined)
          try {
            await api.register({ username, email, name, password })
            navigate('/login', { state: { registered: true, from: next }, replace: true })
          } catch (failure) {
            setError(failure)
          }
        })}
      >
        <MutationError error={error} conflict="Этот логин или email уже используется." />
        <FormInput
          id="register-name"
          label="Имя"
          autoComplete="name"
          error={errors.name?.message}
          {...register('name')}
        />
        <FormInput
          id="register-username"
          label="Логин"
          autoComplete="username"
          error={errors.username?.message}
          {...register('username')}
        />
        <FormInput
          id="register-email"
          label="Email"
          autoComplete="email"
          type="email"
          error={errors.email?.message}
          {...register('email')}
        />
        <FormInput
          id="register-password"
          label="Пароль"
          autoComplete="new-password"
          type="password"
          error={errors.password?.message}
          {...register('password')}
        />
        <FormInput
          id="register-confirm"
          label="Подтверждение пароля"
          autoComplete="new-password"
          type="password"
          error={errors.confirmation?.message}
          {...register('confirmation')}
        />
        <Button type="submit" busy={isSubmitting}>
          Создать аккаунт
        </Button>
      </form>
    </AuthFrame>
  )
}

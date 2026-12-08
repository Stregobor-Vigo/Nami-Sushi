import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Eye, EyeOff } from 'lucide-react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { signIn, useSession } from '../../features/auth'
import {
  Alert,
  Button,
  FormField,
  IconButton,
  Input,
  MutationError,
  textLink,
} from '../../shared/ui/primitives'
import { fieldError } from '../../shared/ui/a11y'
import { FormInput } from '../../shared/ui/form'
import { loginSchema } from '../../shared/lib/validation'
import { returnState } from '../../shared/lib/values'
import type { LoginRequest } from '../../shared/api/contracts'
import AuthFrame from './AuthFrame'

export default function LoginPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { expired } = useSession()
  const [visible, setVisible] = useState(false)
  const [error, setError] = useState<unknown>()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginRequest>({
    resolver: zodResolver(loginSchema),
    defaultValues: { usernameOrEmail: '', password: '' },
  })
  const next = returnState(location.state).from
  const passwordError = errors.password?.message
  return (
    <AuthFrame
      title="Войти в аккаунт"
      intro="Войдите, чтобы оформить заказ и посмотреть историю."
      footer={
        <>
          Нет аккаунта?{' '}
          <Link className={textLink} to="/register" state={{ from: next }}>
            Зарегистрироваться
          </Link>
        </>
      }
    >
      <form
        className="grid gap-4"
        noValidate
        onSubmit={handleSubmit(async (values) => {
          setError(undefined)
          try {
            await signIn(values)
            navigate(next, { replace: true })
          } catch (failure) {
            setError(failure)
          }
        })}
      >
        {returnState(location.state).registered && (
          <Alert tone="success">Аккаунт создан. Войдите с вашими данными.</Alert>
        )}
        {expired && <Alert tone="notice">Сессия истекла. Войдите снова.</Alert>}
        <MutationError error={error} />
        <FormInput
          id="login-identifier"
          label="Логин или email"
          autoComplete="username"
          error={errors.usernameOrEmail?.message}
          {...register('usernameOrEmail')}
        />
        <FormField id="login-password" label="Пароль" error={passwordError}>
          <div className="flex gap-2">
            <Input
              id="login-password"
              autoComplete="current-password"
              type={visible ? 'text' : 'password'}
              {...fieldError('login-password', passwordError)}
              {...register('password')}
            />
            <IconButton
              aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
              aria-pressed={visible}
              onClick={() => setVisible(!visible)}
            >
              {visible ? <EyeOff size={18} aria-hidden /> : <Eye size={18} aria-hidden />}
            </IconButton>
          </div>
        </FormField>
        <Button type="submit" busy={isSubmitting}>
          Войти
        </Button>
      </form>
    </AuthFrame>
  )
}

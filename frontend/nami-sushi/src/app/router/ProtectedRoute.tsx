import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { useSession } from '../../features/auth'
import { returnState } from '../../shared/lib/values'
import { EmptyState, ErrorState, Spinner } from '../../shared/ui/primitives'

export default function ProtectedRoute({ admin = false }: { admin?: boolean }) {
  const { token, user, profile } = useSession()
  const { pathname, search, hash } = useLocation()
  if (!token) return <Navigate to="/login" state={{ from: pathname + search + hash }} replace />
  if (profile.isError && !user) return <ErrorState error={profile.error} retry={profile.refetch} />
  if (!user) return <Spinner label="Проверяем сессию…" />
  if (admin && user.role !== 'ROLE_ADMIN')
    return (
      <EmptyState title="Доступ запрещён" description="Этот раздел доступен администраторам." />
    )
  return <Outlet />
}

export function GuestRoute() {
  const { user } = useSession()
  const location = useLocation()
  if (user && !returnState(location.state).registered) return <Navigate to="/profile" replace />
  return <Outlet />
}

import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useSession } from '../../features/auth'
import { refreshAddresses, useAddress, useAddresses } from '../../features/account'
import AddressForm from '../../features/account/AddressForm'
import { api } from '../../shared/api/client'
import type { Scope } from '../../shared/api/query'
import { formatAddress, readId } from '../../shared/lib/values'
import { Page } from '../../shared/ui/page'
import {
  Button,
  Card,
  ConfirmDialog,
  EmptyState,
  ErrorState,
  Skeleton,
  primaryLink,
  textLink,
} from '../../shared/ui/primitives'
import { notify } from '../../shared/ui/toast-store'
import AccountNav from './AccountNav'

function AddressList({ scope }: { scope: Scope }) {
  const result = useAddresses(scope)
  return (
    <Page title="Адреса доставки">
      <AccountNav />
      <Link to="/profile/addresses/new" className={`${primaryLink} justify-self-start`}>
        Добавить адрес
      </Link>
      {result.isPending ? (
        <Skeleton />
      ) : result.isError ? (
        <ErrorState error={result.error} retry={result.refetch} />
      ) : result.data.length ? (
        <ul className="grid gap-3 sm:grid-cols-2">
          {result.data.map((address) => (
            <li key={address.id}>
              <Card className="grid gap-3 p-4">
                <p className="break-words">{formatAddress(address)}</p>
                <Link to={`/profile/addresses/${address.id}`} className={textLink}>
                  Открыть адрес
                </Link>
              </Card>
            </li>
          ))}
        </ul>
      ) : (
        <EmptyState title="У вас пока нет адресов" />
      )}
    </Page>
  )
}
function AddressEditor({ scope, id }: { scope: Scope; id: number }) {
  const detail = useAddress(scope, id)
  const navigate = useNavigate()
  const [confirm, setConfirm] = useState(false)
  const remove = useMutation({
    mutationFn: () => api.deleteAddress(id),
    onSuccess: async () => {
      setConfirm(false)
      await refreshAddresses(scope)
      notify('Адрес удалён.')
      navigate('/profile/addresses')
    },
  })
  return (
    <Page title="Адрес доставки">
      <AccountNav />
      {detail.isPending ? (
        <Skeleton cards={1} />
      ) : detail.isError ? (
        <ErrorState error={detail.error} retry={detail.refetch} />
      ) : (
        <>
          <Card className="grid max-w-xl gap-5 p-5 sm:p-7">
            <p className="break-words text-muted">{formatAddress(detail.data)}</p>
            <AddressForm
              address={detail.data}
              onSave={async (values) => {
                await api.updateAddress(id, values)
                await refreshAddresses(scope)
                notify('Адрес обновлён.')
              }}
            />
            <Button
              variant="danger"
              className="justify-self-start"
              onClick={() => {
                remove.reset()
                setConfirm(true)
              }}
            >
              Удалить адрес
            </Button>
          </Card>
          {confirm && (
            <ConfirmDialog
              title="Удалить адрес?"
              description="Адрес в уже созданных заказах сохранится."
              confirmLabel="Удалить"
              busy={remove.isPending}
              error={remove.error}
              onClose={() => setConfirm(false)}
              onConfirm={() => remove.mutate()}
            />
          )}
        </>
      )}
    </Page>
  )
}
export function AddressNewPage() {
  const { scope } = useSession()
  const navigate = useNavigate()
  if (!scope) return null
  return (
    <Page title="Новый адрес">
      <AccountNav />
      <Card className="max-w-xl p-5 sm:p-7">
        <AddressForm
          onSave={async (values) => {
            const address = await api.createAddress(values)
            await refreshAddresses(scope)
            notify('Адрес сохранён.')
            navigate(`/profile/addresses/${address.id}`)
          }}
        />
      </Card>
    </Page>
  )
}
export function AddressDetailsPage() {
  const { scope } = useSession()
  const id = readId(useParams().id)
  if (!scope) return null
  return id ? (
    <AddressEditor key={id} scope={scope} id={id} />
  ) : (
    <Page title="Адрес">
      <EmptyState title="Адрес не найден" />
    </Page>
  )
}
export default function AddressesPage() {
  const { scope } = useSession()
  return scope ? <AddressList scope={scope} /> : null
}

import { useEffect, useState } from 'react'
import { Menu, ShoppingBag } from 'lucide-react'
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom'
import Brand from './Brand'
import Dropdown from '../shared/ui/Dropdown'
import { useSession } from '../features/auth'
import { useCart } from '../features/cart'
import { Dialog, IconButton, secondaryLink, shell } from '../shared/ui/primitives'
import { Toast } from '../shared/ui/notifications'

const navLink =
  'inline-flex min-h-11 items-center text-sm text-muted hover:text-ink aria-[current=page]:text-accent'

function Navigation({
  isUser,
  admin,
  compact = false,
  onNavigate,
}: {
  isUser: boolean
  admin: boolean
  compact?: boolean
  onNavigate?: () => void
}) {
  return (
    <>
      <NavLink to="/" onClick={onNavigate} className={navLink}>
        Главная
      </NavLink>
      <NavLink to="/catalog" onClick={onNavigate} className={navLink}>
        Меню
      </NavLink>
      {isUser ? (
        compact ? (
          <NavLink to="/profile" onClick={onNavigate} className={navLink}>
            Профиль
          </NavLink>
        ) : (
          <Dropdown label="Аккаунт">
            <NavLink to="/profile" className={navLink}>
              Профиль
            </NavLink>
            <NavLink to="/orders" className={navLink}>
              Мои заказы
            </NavLink>
          </Dropdown>
        )
      ) : (
        <NavLink to="/login" onClick={onNavigate} className={navLink}>
          Войти
        </NavLink>
      )}
      {admin && (
        <NavLink to="/admin" onClick={onNavigate} className={navLink}>
          Управление
        </NavLink>
      )}
    </>
  )
}
function Header() {
  const [menu, setMenu] = useState(false)
  const { scope, user } = useSession()
  const cart = useCart(scope)
  const quantity = cart.data?.items.reduce((total, item) => total + item.quantity, 0) ?? 0
  const navigation = { isUser: Boolean(user), admin: user?.role === 'ROLE_ADMIN' }
  return (
    <header
      className={`${shell} flex min-h-18 items-center justify-between gap-3 border-b border-line md:min-h-22`}
    >
      <Brand />
      <nav aria-label="Основная навигация" className="hidden items-center gap-6 md:flex lg:gap-9">
        <Navigation {...navigation} />
      </nav>
      <div className="flex items-center gap-2">
        <Link to="/cart" className={secondaryLink}>
          <ShoppingBag size={17} aria-hidden />
          <span className="hidden sm:inline">Корзина</span>
          <span className="text-accent">{quantity}</span>
          <span className="sr-only sm:hidden"> в корзине</span>
        </Link>
        <IconButton
          className="md:hidden"
          aria-label="Открыть меню"
          aria-expanded={menu}
          onClick={() => setMenu(true)}
        >
          <Menu aria-hidden size={20} />
        </IconButton>
        {menu && (
          <Dialog drawer title="Навигация" onClose={() => setMenu(false)}>
            <nav aria-label="Мобильная навигация" className="flex flex-col">
              <Navigation {...navigation} compact onNavigate={() => setMenu(false)} />
            </nav>
          </Dialog>
        )}
      </div>
    </header>
  )
}
function Footer() {
  return (
    <footer
      id="footer"
      className={`${shell} flex min-h-27 flex-wrap items-center justify-between gap-4 border-t border-line py-6`}
    >
      <Brand />
      <p className="text-sm text-muted">Создано с любовью к японской кухне.</p>
      <small className="text-muted">© {new Date().getFullYear()} Nami Sushi</small>
    </footer>
  )
}
export default function SiteLayout() {
  const { pathname } = useLocation()
  useEffect(() => {
    window.scrollTo(0, 0)
    document.getElementById('main-content')?.focus({ preventScroll: true })
  }, [pathname])
  return (
    <div className="flex min-h-dvh flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:z-50 focus:bg-canvas focus:p-3"
      >
        К основному содержанию
      </a>
      <Header />
      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Outlet />
      </main>
      <Footer />
      <Toast />
    </div>
  )
}

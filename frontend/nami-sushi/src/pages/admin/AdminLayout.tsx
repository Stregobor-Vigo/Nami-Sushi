import { NavLink, Outlet } from 'react-router-dom'
import { secondaryLink, shell } from '../../shared/ui/primitives'

export default function AdminLayout() {
  const style = `${secondaryLink} justify-start aria-[current=page]:border-accent aria-[current=page]:text-accent`
  return (
    <div className={`${shell} grid gap-3 py-5 md:grid-cols-[11rem_minmax(0,1fr)] md:gap-6`}>
      <aside className="h-fit border border-line bg-surface p-3 md:sticky md:top-5">
        <p className="mb-3 text-sm font-semibold text-muted">Управление Nami Sushi</p>
        <nav aria-label="Административная навигация" className="flex flex-wrap gap-2 md:flex-col">
          <NavLink to="/admin/orders" className={style}>
            Заказы
          </NavLink>
          <NavLink to="/admin/products" className={style}>
            Товары
          </NavLink>
          <NavLink to="/admin/categories" className={style}>
            Категории
          </NavLink>
        </nav>
      </aside>
      <div className="min-w-0">
        <Outlet />
      </div>
    </div>
  )
}

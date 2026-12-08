import { NavLink } from 'react-router-dom'
import { secondaryLink } from '../../shared/ui/primitives'

export default function AccountNav() {
  return (
    <nav aria-label="Личный кабинет" className="flex flex-wrap gap-2">
      <NavLink end to="/profile" className={`${secondaryLink} aria-[current=page]:border-accent`}>
        Профиль
      </NavLink>
      <NavLink
        to="/profile/addresses"
        className={`${secondaryLink} aria-[current=page]:border-accent`}
      >
        Адреса
      </NavLink>
      <NavLink to="/orders" className={`${secondaryLink} aria-[current=page]:border-accent`}>
        Заказы
      </NavLink>
    </nav>
  )
}

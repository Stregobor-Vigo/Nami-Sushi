import { useLocation } from 'react-router-dom'

export default function TestLocation() {
  const { pathname, search } = useLocation()
  return (
    <span data-testid="path">
      {pathname}
      {search}
    </span>
  )
}

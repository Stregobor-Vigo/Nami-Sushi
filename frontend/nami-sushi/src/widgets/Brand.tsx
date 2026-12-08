import { Link } from 'react-router-dom'
export default function Brand() {
  return (
    <Link
      to="/"
      aria-label="Nami Sushi — главная"
      className="inline-flex shrink-0 flex-col leading-none"
    >
      <span className="text-[1.75rem] font-extrabold tracking-[.105em]">
        NAMI<span className="text-brand">.</span>
      </span>
      <span className="mt-1.5 text-[.58rem] font-bold tracking-[.28em] text-muted">
        SUSHI HOUSE
      </span>
    </Link>
  )
}

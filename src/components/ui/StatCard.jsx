import { Link } from 'react-router-dom'
import { cn } from '../../utils/cn'

export function StatCard({
  label,
  value,
  icon: Icon,
  tone = 'accent',
  hint,
  to,
  className,
}) {
  const content = (
    <>
      <span className={cn('stat-card__icon', `stat-card__icon--${tone}`)} aria-hidden="true">
        {Icon ? <Icon size={19} /> : null}
      </span>
      <span className="stat-card__content">
        <span className="stat-card__value">{value}</span>
        <span className="stat-card__label">{label}</span>
        {hint ? <span className="stat-card__hint">{hint}</span> : null}
      </span>
    </>
  )

  if (to) {
    return (
      <Link to={to} className={cn('stat-card', 'stat-card--link', className)}>
        {content}
      </Link>
    )
  }

  return <div className={cn('stat-card', className)}>{content}</div>
}

import { cn } from '../../utils/cn'

export function Card({ as: Tag = 'section', padded = true, className, children, ...props }) {
  return (
    <Tag className={cn('card', padded && 'card--padded', className)} {...props}>
      {children}
    </Tag>
  )
}

export function CardHeader({ title, description, action, className }) {
  return (
    <div className={cn('card__header', className)}>
      <div>
        <h2 className="card__title">{title}</h2>
        {description ? <p className="card__description">{description}</p> : null}
      </div>
      {action ? <div className="card__action">{action}</div> : null}
    </div>
  )
}

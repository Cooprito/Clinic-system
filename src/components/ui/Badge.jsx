import { cn } from '../../utils/cn'

export function Badge({ tone = 'neutral', children, className, dot = false, ...props }) {
  return (
    <span className={cn('badge', `badge--${tone}`, className)} {...props}>
      {dot ? <span className="badge__dot" aria-hidden="true" /> : null}
      {children}
    </span>
  )
}

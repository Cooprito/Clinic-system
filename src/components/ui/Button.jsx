import { Loader2 } from 'lucide-react'
import { cn } from '../../utils/cn'

export function Button({
  children,
  variant = 'secondary',
  size = 'md',
  className,
  loading = false,
  disabled = false,
  icon: Icon,
  iconRight: IconRight,
  block = false,
  type = 'button',
  ...props
}) {
  const iconSize = size === 'sm' ? 15 : size === 'lg' ? 19 : 17

  return (
    <button
      type={type}
      className={cn(
        'btn',
        `btn--${variant}`,
        `btn--${size}`,
        !children && 'btn--icon-only',
        block && 'btn--block',
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
        <Loader2 className="spin" size={iconSize} aria-hidden="true" />
      ) : Icon ? (
        <Icon size={iconSize} aria-hidden="true" />
      ) : null}
      {children ? <span>{children}</span> : null}
      {IconRight && !loading ? <IconRight size={iconSize} aria-hidden="true" /> : null}
    </button>
  )
}

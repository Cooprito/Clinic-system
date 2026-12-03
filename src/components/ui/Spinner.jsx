import { Loader2, Stethoscope } from 'lucide-react'
import { cn } from '../../utils/cn'

export function Spinner({ size = 18, className, label = 'Loading' }) {
  return (
    <Loader2
      size={size}
      className={cn('spin', className)}
      role="status"
      aria-label={label}
    />
  )
}

export function LoadingState({ label = 'Loading…', className }) {
  return (
    <div className={cn('loading-state', className)}>
      <Spinner size={22} label={label} />
      <span>{label}</span>
    </div>
  )
}

export function FullPageLoader({ label = 'Preparing your workspace…' }) {
  return (
    <div className="full-page-loader">
      <div className="full-page-loader__mark">
        <Stethoscope size={26} aria-hidden="true" />
      </div>
      <Spinner size={22} label={label} />
      <p>{label}</p>
    </div>
  )
}

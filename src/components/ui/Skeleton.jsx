import { cn } from '../../utils/cn'

export function Skeleton({ className }) {
  return <span className={cn('skeleton', className)} aria-hidden="true" />
}

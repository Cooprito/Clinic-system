import { cn } from '../../utils/cn'

export function BrandMark({ size = 40, className }) {
  return (
    <span
      className={cn('brand-mark', className)}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      <svg viewBox="0 0 64 64" width={size * 0.62} height={size * 0.62} fill="none">
        <path
          d="M32 12c-6.2 0-10.4 4.2-13.1 4.2-2.4 0-4.1-2-6.7-1.2-2.5.8-3.4 4.4-2.8 8.3.6 4 2.7 7.8 4.5 12.3 1.8 4.4 2.2 12.4 5.8 14.2 2.6 1.3 4.1-1.7 4.8-4.8.7-3.2 1.8-7.4 3.1-7.4s2.4 4.2 3.1 7.4c.7 3.1 2.2 6.1 4.8 4.8 3.6-1.8 4-9.8 5.8-14.2 1.8-4.5 3.9-8.3 4.5-12.3.6-3.9-.3-7.5-2.8-8.3-2.6-.8-4.3 1.2-6.7 1.2C42.4 16.2 38.2 12 32 12Z"
          fill="currentColor"
        />
      </svg>
    </span>
  )
}

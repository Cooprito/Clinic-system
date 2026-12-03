import { cn } from '../../utils/cn'
import { getInitials } from '../../utils/format'

const PALETTES = ['teal', 'blue', 'amber', 'rose', 'violet', 'lime']

function paletteFor(name) {
  const text = String(name ?? '')
  let total = 0
  for (let index = 0; index < text.length; index += 1) {
    total += text.charCodeAt(index)
  }
  return PALETTES[total % PALETTES.length]
}

export function Avatar({ name, size = 'md', className, title }) {
  return (
    <span
      className={cn(
        'avatar',
        `avatar--${size}`,
        `avatar--${paletteFor(name)}`,
        className,
      )}
      title={title || name}
      aria-hidden={title ? undefined : true}
    >
      {getInitials(name)}
    </span>
  )
}

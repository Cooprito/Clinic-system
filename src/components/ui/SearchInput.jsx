import { Search, X } from 'lucide-react'
import { cn } from '../../utils/cn'

/**
 * Search input whose onChange receives the value string (not the event).
 */
export function SearchInput({
  value,
  onChange,
  placeholder = 'Search…',
  ariaLabel = 'Search',
  className,
  ...props
}) {
  return (
    <div className={cn('search-input', className)}>
      <Search className="search-input__icon" size={17} aria-hidden="true" />
      <input
        type="search"
        className="search-input__field"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={ariaLabel}
        {...props}
      />
      {value ? (
        <button
          type="button"
          className="search-input__clear"
          onClick={() => onChange('')}
          aria-label="Clear search"
        >
          <X size={15} />
        </button>
      ) : null}
    </div>
  )
}

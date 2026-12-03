const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/

/**
 * Returns today's date in the user's local timezone as YYYY-MM-DD.
 * (toISOString() alone would shift the date for some timezones.)
 */
export function todayISO() {
  const now = new Date()
  const local = new Date(now.getTime() - now.getTimezoneOffset() * 60_000)
  return local.toISOString().slice(0, 10)
}

export function parseDate(value) {
  if (!value) return null
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? null : value
  if (typeof value?.toDate === 'function') return value.toDate()

  if (typeof value === 'string' && DATE_ONLY.test(value)) {
    const [year, month, day] = value.split('-').map(Number)
    return new Date(year, month - 1, day)
  }

  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? null : parsed
}

export function formatDate(value, fallback = '—') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatShortDate(value, fallback = '—') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
  }).format(date)
}

export function formatDateTime(value, fallback = '—') {
  const date = parseDate(value)
  if (!date) return fallback
  return new Intl.DateTimeFormat(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)
}

export function formatNoteTime(value) {
  const date = parseDate(value)
  if (!date) return ''
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)

  const sameDay = (a, b) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()

  const time = new Intl.DateTimeFormat(undefined, {
    hour: 'numeric',
    minute: '2-digit',
  }).format(date)

  if (sameDay(date, today)) return `Today, ${time}`
  if (sameDay(date, yesterday)) return `Yesterday, ${time}`

  const day = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    year: date.getFullYear() === today.getFullYear() ? undefined : 'numeric',
  }).format(date)

  return `${day}, ${time}`
}

/**
 * Difference in whole days between an ISO date string and today.
 * Negative values mean the date is in the past.
 */
export function daysFromToday(value) {
  const date = parseDate(value)
  if (!date) return null
  const today = parseDate(todayISO())
  const ms = date.getTime() - today.getTime()
  return Math.round(ms / 86_400_000)
}

export function describeRelativeDay(value) {
  const days = daysFromToday(value)
  if (days == null) return ''
  if (days === 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  if (days === -1) return 'Yesterday'
  if (days > 1) return `In ${days} days`
  return `${Math.abs(days)} days ago`
}

export function isPastDate(value) {
  const days = daysFromToday(value)
  return days != null && days < 0
}

export function isWithinDays(value, days) {
  const diff = daysFromToday(value)
  return diff != null && diff >= 0 && diff <= days
}

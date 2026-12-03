import { TITLE_LABELS, USERNAME_DOMAIN } from '../constants'

export function titleLabel(title) {
  return TITLE_LABELS[title] || title || '—'
}

export function getInitials(name, fallback = '?') {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean)

  if (!parts.length) return fallback
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export function pluralize(count, singular, plural = `${singular}s`) {
  return `${count} ${count === 1 ? singular : plural}`
}

export function usernameToEmail(username) {
  const value = String(username ?? '').trim().toLowerCase()
  if (!value) return ''
  return value.includes('@') ? value : `${value}${USERNAME_DOMAIN}`
}

export function emailToUsername(email) {
  return String(email ?? '')
    .toLowerCase()
    .replace(USERNAME_DOMAIN, '')
}

export function truncate(value, max = 120) {
  const text = String(value ?? '').trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trimEnd()}…`
}

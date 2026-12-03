import { DEMO_LIMITS } from '../constants'

export const USERNAME_PATTERN = /^[a-z0-9._-]{3,}$/i

export function normalizeUsername(value) {
  return String(value ?? '').trim().toLowerCase()
}

export function validateUsername(username) {
  const value = normalizeUsername(username)
  if (!value) return 'Choose a username.'
  if (!USERNAME_PATTERN.test(value)) {
    return 'Use at least 3 letters, numbers, dots, dashes or underscores.'
  }
  if (value.length > DEMO_LIMITS.maxUsernameLength) {
    return `Keep the username under ${DEMO_LIMITS.maxUsernameLength} characters.`
  }
  return null
}

export function validatePassword(password) {
  if (!password) return 'Choose a password.'
  if (password.length < DEMO_LIMITS.minPasswordLength) {
    return `Use at least ${DEMO_LIMITS.minPasswordLength} characters.`
  }
  return null
}

export function validatePatient(patient) {
  const errors = {}
  const pid = String(patient?.pid ?? '').trim()
  if (!pid) errors.pid = 'Add a file number or initials.'
  else if (pid.length > DEMO_LIMITS.maxPidLength) {
    errors.pid = `Keep this under ${DEMO_LIMITS.maxPidLength} characters.`
  }
  return errors
}

export function validateNewMember(member) {
  const errors = {}
  const name = String(member?.name ?? '').trim()
  if (!name) errors.name = 'Add the member’s name.'
  else if (name.length > DEMO_LIMITS.maxNameLength) {
    errors.name = `Keep the name under ${DEMO_LIMITS.maxNameLength} characters.`
  }

  const usernameError = validateUsername(member?.username)
  if (usernameError) errors.username = usernameError

  const passwordError = validatePassword(member?.password)
  if (passwordError) errors.password = passwordError

  return errors
}

export function validateCase(caseData) {
  const errors = {}
  if (!caseData?.title) errors.title = 'Choose a case type.'
  if (!caseData?.patientId) errors.patientId = 'Choose a patient.'
  return errors
}

export function hasErrors(errors) {
  return Object.keys(errors).length > 0
}

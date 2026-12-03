import { TERMINAL_STATUSES } from '../constants'
import { isPastDate } from './date'

export function isActiveCase(caseItem) {
  return Boolean(caseItem) && !TERMINAL_STATUSES.includes(caseItem.status)
}

export function isOverdueCase(caseItem) {
  return isActiveCase(caseItem) && Boolean(caseItem.nextVisit) && isPastDate(caseItem.nextVisit)
}

export function isUrgentCase(caseItem) {
  return isActiveCase(caseItem) && caseItem.priority === 'Urgent'
}

export function sortCasesByAttention(a, b) {
  const aUrgent = a.priority === 'Urgent' ? 0 : 1
  const bUrgent = b.priority === 'Urgent' ? 0 : 1
  if (aUrgent !== bUrgent) return aUrgent - bUrgent

  const aVisit = a.nextVisit || '9999-12-31'
  const bVisit = b.nextVisit || '9999-12-31'
  if (aVisit !== bVisit) return aVisit.localeCompare(bVisit)

  return String(a.pid || '').localeCompare(String(b.pid || ''))
}

export function caseMatchesSearch(caseItem, patient, searchTerm) {
  const term = String(searchTerm ?? '').trim().toLowerCase()
  if (!term) return true

  const values = [
    caseItem?.pid,
    patient?.pid,
    caseItem?.teeth,
    caseItem?.diagnosis,
    caseItem?.complaint,
    caseItem?.plan,
    caseItem?.title,
    caseItem?.status,
  ]

  return values.some((value) => String(value ?? '').toLowerCase().includes(term))
}

export function getCasePatient(caseItem, patientsById) {
  if (!caseItem) return null
  return patientsById?.get(caseItem.patientId) || null
}

export function getCasePatientLabel(caseItem, patientsById) {
  return getCasePatient(caseItem, patientsById)?.pid || caseItem?.pid || 'Patient'
}

// A procedure (and its scheduled visit) belongs to the operator it is assigned
// to. Admins can manage every case; everyone else can only edit their own.
export function canEditCase(caseItem, memberId, isAdmin) {
  if (!caseItem) return false
  if (isAdmin) return true
  return Boolean(memberId) && caseItem.assignee === memberId
}

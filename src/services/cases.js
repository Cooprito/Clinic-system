import {
  addDoc,
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  updateDoc,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { CASE_STATUSES, COLLECTIONS, PRIORITIES } from '../constants'
import { normalizeAttachments } from '../utils/attachments'
import { todayISO } from '../utils/date'

function cleanCase(data) {
  return {
    title: String(data.title ?? ''),
    assignee: String(data.assignee ?? ''),
    status: CASE_STATUSES.includes(data.status) ? data.status : CASE_STATUSES[0],
    priority: PRIORITIES.includes(data.priority) ? data.priority : PRIORITIES[0],
    teeth: String(data.teeth ?? '').trim(),
    nextVisit: String(data.nextVisit ?? '').trim(),
    complaint: String(data.complaint ?? '').trim(),
    diagnosis: String(data.diagnosis ?? '').trim(),
    plan: String(data.plan ?? '').trim(),
    patientId: String(data.patientId ?? ''),
    pid: String(data.pid ?? '').trim(),
    attachments: normalizeAttachments(data.attachments),
  }
}

export async function createCase(data, userId) {
  const payload = {
    ...cleanCase(data),
    notes: [],
    by: userId,
    created: todayISO(),
    updatedAt: new Date().toISOString(),
  }
  const ref = await addDoc(collection(db, COLLECTIONS.cases), payload)
  return ref.id
}

export async function updateCase(caseId, data) {
  return updateDoc(doc(db, COLLECTIONS.cases, caseId), {
    ...cleanCase(data),
    updatedAt: new Date().toISOString(),
  })
}

export async function deleteCase(caseId) {
  return deleteDoc(doc(db, COLLECTIONS.cases, caseId))
}

export async function addCaseNote(caseId, { text, userId }) {
  const note = {
    at: new Date().toISOString(),
    by: userId,
    t: text.trim(),
  }

  await updateDoc(doc(db, COLLECTIONS.cases, caseId), {
    notes: arrayUnion(note),
    updatedAt: note.at,
  })

  return note
}

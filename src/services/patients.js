import {
  addDoc,
  collection,
  doc,
  writeBatch,
} from 'firebase/firestore'
import { db } from '../firebase/config'
import { COLLECTIONS } from '../constants'
import { todayISO } from '../utils/date'

function cleanPatient(data) {
  return {
    pid: String(data.pid ?? '').trim(),
    age: String(data.age ?? '').trim(),
    sex: String(data.sex ?? '').trim(),
    alerts: String(data.alerts ?? '').trim(),
  }
}

export async function createPatient(data, userId) {
  const payload = {
    ...cleanPatient(data),
    by: userId,
    created: todayISO(),
  }
  const ref = await addDoc(collection(db, COLLECTIONS.patients), payload)
  return ref.id
}

/**
 * Updates the patient and keeps the denormalised `pid` on related cases in
 * sync. Only case ids the current user can see/update should be passed in.
 */
export async function updatePatient(patientId, data, relatedCaseIds = []) {
  const payload = cleanPatient(data)
  const batch = writeBatch(db)

  batch.update(doc(db, COLLECTIONS.patients, patientId), payload)
  relatedCaseIds.forEach((caseId) => {
    batch.update(doc(db, COLLECTIONS.cases, caseId), { pid: payload.pid })
  })

  await batch.commit()
}

export async function deletePatient(patientId, relatedCaseIds = []) {
  const batch = writeBatch(db)

  relatedCaseIds.forEach((caseId) => {
    batch.delete(doc(db, COLLECTIONS.cases, caseId))
  })
  batch.delete(doc(db, COLLECTIONS.patients, patientId))

  await batch.commit()
}

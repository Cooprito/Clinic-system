import { doc, setDoc } from 'firebase/firestore'
import { db } from '../firebase/config'
import { COLLECTIONS, TITLES_SETTINGS_DOC } from '../constants'

export async function saveTitles(titles) {
  return setDoc(
    doc(db, COLLECTIONS.settings, TITLES_SETTINGS_DOC),
    { list: Array.isArray(titles) ? titles : [] },
    { merge: true },
  )
}

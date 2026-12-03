import { deleteApp, initializeApp } from 'firebase/app'
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  signOut,
} from 'firebase/auth'
import { deleteDoc, doc, setDoc, updateDoc } from 'firebase/firestore'
import { db, firebaseConfig } from '../firebase/config'
import { COLLECTIONS, ROLES } from '../constants'
import { usernameToEmail } from '../utils/format'
import { normalizeUsername } from '../utils/validation'

/**
 * Creates a Firebase Auth account in a throwaway secondary app so the admin
 * stays signed in, then writes the matching Firestore member document.
 * If the Firestore write fails, the new Auth account is removed again.
 */
export async function createMember({ name, username, password, titles }) {
  const safeUsername = normalizeUsername(username)
  const appName = `dcm-member-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  const secondaryApp = initializeApp(firebaseConfig, appName)
  const secondaryAuth = getAuth(secondaryApp)
  let createdUser = null

  try {
    const credential = await createUserWithEmailAndPassword(
      secondaryAuth,
      usernameToEmail(safeUsername),
      password,
    )
    createdUser = credential.user

    await setDoc(doc(db, COLLECTIONS.members, createdUser.uid), {
      username: safeUsername,
      name: name.trim() || safeUsername,
      role: ROLES.member,
      titles: Array.isArray(titles) ? titles : [],
    })

    return createdUser.uid
  } catch (error) {
    if (createdUser) {
      try {
        await deleteUser(createdUser)
      } catch {
        // Best effort cleanup. The admin can still remove the orphaned login.
      }
    }
    throw error
  } finally {
    try {
      await signOut(secondaryAuth)
    } catch {
      // Ignore cleanup errors.
    }
    await deleteApp(secondaryApp).catch(() => {})
  }
}

export async function updateMember(memberId, { name, titles }) {
  return updateDoc(doc(db, COLLECTIONS.members, memberId), {
    name: name.trim(),
    titles: Array.isArray(titles) ? titles : [],
  })
}

export async function updateMemberTitles(memberId, titles) {
  return updateDoc(doc(db, COLLECTIONS.members, memberId), {
    titles: Array.isArray(titles) ? titles : [],
  })
}

export async function removeMember(memberId) {
  return deleteDoc(doc(db, COLLECTIONS.members, memberId))
}

import {
  signInWithEmailAndPassword,
  signOut,
  updatePassword,
  updateProfile,
} from 'firebase/auth'
import { auth } from './config'
import { usernameToEmail } from '../utils/format'

export async function signInWithUsername(username, password) {
  const email = usernameToEmail(username)
  return signInWithEmailAndPassword(auth, email, password)
}

export async function signOutUser() {
  return signOut(auth)
}

export async function changeCurrentPassword(newPassword) {
  if (!auth.currentUser) throw new Error('You are not signed in.')
  return updatePassword(auth.currentUser, newPassword)
}

export async function updateCurrentDisplayName(name) {
  if (!auth.currentUser) throw new Error('You are not signed in.')
  return updateProfile(auth.currentUser, { displayName: name })
}

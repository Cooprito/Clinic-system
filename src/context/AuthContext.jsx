import { createContext, useCallback, useEffect, useMemo, useState } from 'react'
import { onAuthStateChanged } from 'firebase/auth'
import { doc, onSnapshot } from 'firebase/firestore'
import { auth, db } from '../firebase/config'
import { signInWithUsername, signOutUser, changeCurrentPassword } from '../firebase/auth'
import { COLLECTIONS, ROLES } from '../constants'

export const AuthContext = createContext(null)

export const PROFILE_STATUS = {
  idle: 'idle',
  loading: 'loading',
  ready: 'ready',
  missing: 'missing',
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [member, setMember] = useState(null)
  const [authReady, setAuthReady] = useState(false)
  const [profileStatus, setProfileStatus] = useState(PROFILE_STATUS.idle)

  useEffect(() => {
    let unsubscribeMember = null

    const unsubscribeAuth = onAuthStateChanged(auth, (nextUser) => {
      unsubscribeMember?.()
      unsubscribeMember = null

      setUser(nextUser)
      setAuthReady(true)

      if (!nextUser) {
        setMember(null)
        setProfileStatus(PROFILE_STATUS.idle)
        return
      }

      setProfileStatus(PROFILE_STATUS.loading)
      unsubscribeMember = onSnapshot(
        doc(db, COLLECTIONS.members, nextUser.uid),
        (snapshot) => {
          if (snapshot.exists()) {
            setMember({ id: snapshot.id, ...snapshot.data() })
            setProfileStatus(PROFILE_STATUS.ready)
          } else {
            setMember(null)
            setProfileStatus(PROFILE_STATUS.missing)
          }
        },
        (error) => {
          // A signed-in account without a member document is denied by the
          // rules. That simply means the admin has not set the member up yet.
          if (error?.code !== 'permission-denied') {
            console.error('Could not load member profile:', error)
          }
          setMember(null)
          setProfileStatus(PROFILE_STATUS.missing)
        },
      )
    })

    return () => {
      unsubscribeMember?.()
      unsubscribeAuth()
    }
  }, [])

  const signIn = useCallback(async (username, password) => {
    return signInWithUsername(username, password)
  }, [])

  const signOut = useCallback(async () => {
    return signOutUser()
  }, [])

  const changePassword = useCallback(async (newPassword) => {
    return changeCurrentPassword(newPassword)
  }, [])

  const value = useMemo(
    () => ({
      user,
      member,
      memberId: member?.id ?? null,
      authReady,
      authLoading: !authReady,
      profileStatus,
      isAdmin: member?.role === ROLES.admin,
      isMember: Boolean(member),
      signIn,
      signOut,
      changePassword,
    }),
    [user, member, authReady, profileStatus, signIn, signOut, changePassword],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { collection, doc, onSnapshot, query, where } from 'firebase/firestore'
import { db } from '../firebase/config'
import {
  COLLECTIONS,
  DEFAULT_TITLES,
  ROLES,
  TITLES_SETTINGS_DOC,
} from '../constants'
import { useAuth } from '../hooks/useAuth'
import { useToast } from '../hooks/useToast'
import { firebaseErrorMessage } from '../utils/errors'

export const ClinicDataContext = createContext(null)

const REQUIRED_SOURCES = ['members', 'titles', 'patients', 'cases']

function mapDocs(snapshot) {
  return snapshot.docs.map((entry) => ({ id: entry.id, ...entry.data() }))
}

export function ClinicDataProvider({ children }) {
  const { user, member } = useAuth()
  const toast = useToast()

  const [members, setMembers] = useState([])
  const [titles, setTitles] = useState(DEFAULT_TITLES)
  const [patients, setPatients] = useState([])
  const [cases, setCases] = useState([])
  const [loaded, setLoaded] = useState({ sessionId: null, sources: {} })

  const memberId = member?.id ?? null
  const role = member?.role ?? null
  const titlesKey = JSON.stringify(member?.titles ?? [])
  const sessionId = memberId

  const markLoaded = useCallback(
    (source) => {
      setLoaded((previous) => {
        const base =
          previous.sessionId === sessionId
            ? previous
            : { sessionId, sources: {} }

        if (base.sources[source]) return base

        return {
          sessionId,
          sources: { ...base.sources, [source]: true },
        }
      })
    },
    [sessionId],
  )

  // Clear stale data as soon as the signed-in member changes.
  useEffect(() => {
    if (!memberId) {
      setMembers([])
      setTitles(DEFAULT_TITLES)
      setPatients([])
      setCases([])
    }
  }, [memberId])

  // Team directory. Readable by every member, writable only by admins.
  useEffect(() => {
    if (!memberId) return undefined

    return onSnapshot(
      collection(db, COLLECTIONS.members),
      (snapshot) => {
        setMembers(mapDocs(snapshot))
        markLoaded('members')
      },
      (error) => {
        toast.error(firebaseErrorMessage(error))
        markLoaded('members')
      },
    )
  }, [memberId, markLoaded, toast])

  // Editable case-type list.
  useEffect(() => {
    if (!memberId) return undefined

    return onSnapshot(
      doc(db, COLLECTIONS.settings, TITLES_SETTINGS_DOC),
      (snapshot) => {
        const stored = snapshot.exists() ? snapshot.data().list : null
        setTitles(Array.isArray(stored) && stored.length ? stored : DEFAULT_TITLES)
        markLoaded('titles')
      },
      (error) => {
        toast.error(firebaseErrorMessage(error))
        markLoaded('titles')
      },
    )
  }, [memberId, markLoaded, toast])

  // Patients are visible to the whole team.
  useEffect(() => {
    if (!memberId) return undefined

    return onSnapshot(
      collection(db, COLLECTIONS.patients),
      (snapshot) => {
        setPatients(mapDocs(snapshot))
        markLoaded('patients')
      },
      (error) => {
        toast.error(firebaseErrorMessage(error))
        markLoaded('patients')
      },
    )
  }, [memberId, markLoaded, toast])

  // Admins read every case. Members subscribe only to the queries their
  // security rules allow: cases they created, are assigned to, or whose title
  // matches one of their assigned titles.
  useEffect(() => {
    if (!memberId || !user?.uid) return undefined

    if (role === ROLES.admin) {
      return onSnapshot(
        collection(db, COLLECTIONS.cases),
        (snapshot) => {
          setCases(mapDocs(snapshot))
          markLoaded('cases')
        },
        (error) => {
          toast.error(firebaseErrorMessage(error))
          markLoaded('cases')
        },
      )
    }

    const titleList = [...new Set(JSON.parse(titlesKey))]
    const definitions = [
      ['assignee', user.uid],
      ['by', user.uid],
      ...titleList.map((title) => ['title', title]),
    ]

    const buckets = new Map()
    const resolved = new Set()
    const unsubscribes = []

    const finishOne = (key) => {
      resolved.add(key)
      if (resolved.size >= definitions.length) markLoaded('cases')
    }

    definitions.forEach(([field, value], index) => {
      const key = `${field}:${value}:${index}`
      const casesQuery = query(
        collection(db, COLLECTIONS.cases),
        where(field, '==', value),
      )

      unsubscribes.push(
        onSnapshot(
          casesQuery,
          (snapshot) => {
            buckets.set(key, mapDocs(snapshot))

            const merged = new Map()
            buckets.forEach((items) => {
              items.forEach((item) => merged.set(item.id, item))
            })
            setCases(Array.from(merged.values()))
            finishOne(key)
          },
          (error) => {
            toast.error(firebaseErrorMessage(error))
            finishOne(key)
          },
        ),
      )
    })

    return () => {
      unsubscribes.forEach((unsubscribe) => unsubscribe())
    }
  }, [memberId, user?.uid, role, titlesKey, markLoaded, toast])

  const membersById = useMemo(
    () => new Map(members.map((entry) => [entry.id, entry])),
    [members],
  )

  const patientsById = useMemo(
    () => new Map(patients.map((entry) => [entry.id, entry])),
    [patients],
  )

  const membersSorted = useMemo(
    () =>
      [...members].sort((a, b) =>
        String(a.name || a.username || '').localeCompare(
          String(b.name || b.username || ''),
        ),
      ),
    [members],
  )

  const patientsSorted = useMemo(
    () =>
      [...patients].sort((a, b) =>
        String(a.pid ?? '').localeCompare(String(b.pid ?? ''), undefined, {
          numeric: true,
        }),
      ),
    [patients],
  )

  const isLoading =
    Boolean(memberId) &&
    (loaded.sessionId !== sessionId ||
      REQUIRED_SOURCES.some((source) => !loaded.sources[source]))

  const value = useMemo(
    () => ({
      members,
      membersSorted,
      membersById,
      titles,
      patients,
      patientsSorted,
      patientsById,
      cases,
      isLoading,
      currentMember: member,
      isAdmin: member?.role === ROLES.admin,
    }),
    [
      members,
      membersSorted,
      membersById,
      titles,
      patients,
      patientsSorted,
      patientsById,
      cases,
      isLoading,
      member,
    ],
  )

  return (
    <ClinicDataContext.Provider value={value}>
      {children}
    </ClinicDataContext.Provider>
  )
}

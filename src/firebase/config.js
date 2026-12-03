import { initializeApp } from 'firebase/app'
import { getAuth } from 'firebase/auth'
import { getFirestore } from 'firebase/firestore'

/**
 * Firebase web app configuration.
 *
 * These values are public identifiers, not secrets. Access is controlled by
 * Firebase Authentication and the rules in `firestore.rules`.
 *
 * You can override every value with Vite environment variables (see
 * `.env.example`) without touching this file.
 */
const fallbackConfig = {
  apiKey: 'AIzaSyDGD00V7OATptLpDsTl0tz79tSPLQAFCUA',
  authDomain: 'dental-clinic-b3c56.firebaseapp.com',
  projectId: 'dental-clinic-b3c56',
  storageBucket: 'dental-clinic-b3c56.firebasestorage.app',
  messagingSenderId: '1037469453273',
  appId: '1:1037469453273:web:793f19df63d3a7ae4da7c8',
  measurementId: 'G-67Z7FCXJRW',
}

export const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || fallbackConfig.apiKey,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || fallbackConfig.authDomain,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || fallbackConfig.projectId,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || fallbackConfig.storageBucket,
  messagingSenderId:
    import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || fallbackConfig.messagingSenderId,
  appId: import.meta.env.VITE_FIREBASE_APP_ID || fallbackConfig.appId,
  measurementId: import.meta.env.VITE_FIREBASE_MEASUREMENT_ID || fallbackConfig.measurementId,
}

const app = initializeApp(firebaseConfig)

export const auth = getAuth(app)
export const db = getFirestore(app)
export default app

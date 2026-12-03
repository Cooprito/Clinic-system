const MESSAGES = {
  'auth/invalid-credential': 'Wrong username or password.',
  'auth/invalid-email': 'That username is not valid.',
  'auth/user-not-found': 'Wrong username or password.',
  'auth/wrong-password': 'Wrong username or password.',
  'auth/email-already-in-use': 'That username is already taken.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/requires-recent-login': 'Please sign out, sign in again, then retry.',
  'auth/network-request-failed': 'Network error. Check your connection and try again.',
  'auth/too-many-requests': 'Too many attempts. Please wait a moment and try again.',
  'auth/user-disabled': 'This account has been disabled.',
  'permission-denied': 'You do not have permission to do that.',
  unavailable: 'The server is unavailable right now. Please try again.',
  'failed-precondition': 'This action needs a Firestore index that is not set up yet.',
}

export function firebaseErrorMessage(error) {
  const code = error?.code || ''
  return MESSAGES[code] || error?.message || 'Something went wrong. Please try again.'
}

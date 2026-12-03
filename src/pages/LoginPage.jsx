import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import {
  ArrowRight,
  ClipboardList,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  Users,
} from 'lucide-react'
import { PROFILE_STATUS } from '../context/AuthContext'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { firebaseErrorMessage } from '../utils/errors'
import { Button } from '../components/ui/Button'
import { BrandMark } from '../components/ui/BrandMark'
import { Field, Input } from '../components/ui/Field'
import { FullPageLoader } from '../components/ui/Spinner'

export function LoginPage() {
  useDocumentTitle('Sign in')

  const { user, member, authLoading, profileStatus, signIn } = useAuth()
  const location = useLocation()

  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)

  const requestedPath = location.state?.from?.pathname
  const redirectTo =
    requestedPath && !['/login', '/no-access'].includes(requestedPath)
      ? requestedPath
      : '/'

  if (authLoading) return <FullPageLoader />

  if (user) {
    if (
      profileStatus === PROFILE_STATUS.loading ||
      profileStatus === PROFILE_STATUS.idle
    ) {
      return <FullPageLoader label="Opening your workspace…" />
    }
    return <Navigate to={member ? redirectTo : '/no-access'} replace />
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setError('')

    if (!username.trim() || !password) {
      setError('Enter your username and password.')
      return
    }

    setSubmitting(true)
    try {
      await signIn(username, password)
    } catch (requestError) {
      setError(firebaseErrorMessage(requestError))
      setSubmitting(false)
    }
  }

  return (
    <div className="login-page">
      <section className="login-aside">
        <div className="login-aside__brand">
          <BrandMark size={46} />
          <div>
            <span className="login-aside__brand-title">Dental Case Monitor</span>
            <span className="login-aside__brand-subtitle">Clinic workspace</span>
          </div>
        </div>

        <div className="login-aside__body">
          <p className="login-aside__eyebrow">One calm place for every case</p>
          <h1 className="login-aside__title">
            Keep the whole clinic on the same page.
          </h1>
          <p className="login-aside__description">
            Track patients, procedures, lab stages, follow-ups and progress notes
            without digging through paper files.
          </p>

          <ul className="login-features">
            <li>
              <span className="login-features__icon">
                <ClipboardList size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Cases that stay visible</strong>
                Urgent work and overdue follow-ups rise to the top automatically.
              </span>
            </li>
            <li>
              <span className="login-features__icon">
                <Users size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Access by specialty</strong>
                Each member only sees the case types the admin assigns to them.
              </span>
            </li>
            <li>
              <span className="login-features__icon">
                <ShieldCheck size={18} aria-hidden="true" />
              </span>
              <span>
                <strong>Private by default</strong>
                Accounts are created by the clinic admin, not open sign-up.
              </span>
            </li>
          </ul>
        </div>

        <p className="login-aside__footnote">
          Built for small dental teams. No advertising, no patient portal.
        </p>
      </section>

      <main className="login-main">
        <div className="login-card">
          <div className="login-card__mobile-brand">
            <BrandMark size={40} />
            <span>Case Monitor</span>
          </div>

          <div className="login-card__heading">
            <span className="login-card__badge">
              <LockKeyhole size={13} aria-hidden="true" />
              Team sign in
            </span>
            <h2>Welcome back</h2>
            <p>Use the username and password your clinic admin gave you.</p>
          </div>

          <form className="form-stack" onSubmit={handleSubmit}>
            {error ? (
              <p className="form-alert" role="alert">
                {error}
              </p>
            ) : null}

            <Field label="Username" htmlFor="login-username">
              <Input
                id="login-username"
                value={username}
                onChange={(event) => {
                  setUsername(event.target.value)
                  if (error) setError('')
                }}
                placeholder="e.g. sara"
                autoComplete="username"
                autoCapitalize="none"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
              />
            </Field>

            <Field label="Password" htmlFor="login-password">
              <div className="input-with-action">
                <Input
                  id="login-password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value)
                    if (error) setError('')
                  }}
                  placeholder="Your password"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="input-action"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </Field>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              block
              loading={submitting}
              iconRight={ArrowRight}
            >
              Sign in
            </Button>
          </form>

          <p className="login-card__hint">
            No account? Ask the clinic admin to create one for you. Passwords can
            be changed from the header after signing in.
          </p>
        </div>

        <p className="login-main__footer">
          Dental Case Monitor · Internal clinic use
        </p>
      </main>
    </div>
  )
}

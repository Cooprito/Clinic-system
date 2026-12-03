import { useState } from 'react'
import { Navigate } from 'react-router-dom'
import { LogOut, ShieldAlert } from 'lucide-react'
import { useAuth } from '../hooks/useAuth'
import { useDocumentTitle } from '../hooks/useDocumentTitle'
import { useToast } from '../hooks/useToast'
import { Button } from '../components/ui/Button'
import { BrandMark } from '../components/ui/BrandMark'
import { FullPageLoader } from '../components/ui/Spinner'

export function NoAccessPage() {
  useDocumentTitle('No access')

  const { user, member, authLoading, profileStatus, signOut } = useAuth()
  const toast = useToast()
  const [signingOut, setSigningOut] = useState(false)

  if (authLoading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  if (member) return <Navigate to="/" replace />

  const handleSignOut = async () => {
    setSigningOut(true)
    try {
      await signOut()
    } catch {
      toast.error('Could not sign out. Please try again.')
      setSigningOut(false)
    }
  }

  return (
    <div className="standalone-page">
      <div className="standalone-card">
        <BrandMark size={46} />
        <span className="standalone-card__icon">
          <ShieldAlert size={24} aria-hidden="true" />
        </span>
        <h1>Your account is not set up yet</h1>
        <p>
          You signed in successfully, but no clinic member record is linked to
          this account. Ask the admin to add you to the team.
        </p>
        {user?.email ? (
          <p className="standalone-card__account">{user.email}</p>
        ) : null}
        <Button
          variant="secondary"
          icon={LogOut}
          onClick={handleSignOut}
          loading={signingOut}
        >
          Sign out
        </Button>
        {profileStatus === 'missing' ? (
          <p className="standalone-card__small">
            If the admin just added you, sign out and sign in again.
          </p>
        ) : null}
      </div>
    </div>
  )
}

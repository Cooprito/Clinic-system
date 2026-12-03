import { useLocation } from 'react-router-dom'
import { KeyRound, LogOut, Menu, Moon, Sun } from 'lucide-react'
import { useTheme } from '../../hooks/useTheme'
import { useToast } from '../../hooks/useToast'
import { useAuth } from '../../hooks/useAuth'
import { Avatar } from '../ui/Avatar'

function pageLabel(pathname) {
  if (pathname === '/') return 'Dashboard'
  if (pathname === '/patients') return 'Patients'
  if (pathname.startsWith('/patients/')) return 'Patient file'
  if (pathname === '/cases') return 'Cases'
  if (pathname === '/team') return 'Team'
  return 'Case Monitor'
}

export function Topbar({ onOpenSidebar, onChangePassword }) {
  const { pathname } = useLocation()
  const { isDark, toggleTheme } = useTheme()
  const { member, signOut } = useAuth()
  const toast = useToast()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      toast.error('Could not sign out. Please try again.')
    }
  }

  return (
    <header className="topbar">
      <div className="topbar__left">
        <button
          type="button"
          className="icon-btn topbar__menu"
          onClick={onOpenSidebar}
          aria-label="Open navigation"
        >
          <Menu size={20} />
        </button>
        <div className="topbar__heading">
          <span className="topbar__eyebrow">Workspace</span>
          <span className="topbar__page">{pageLabel(pathname)}</span>
        </div>
      </div>

      <div className="topbar__right">
        <button
          type="button"
          className="icon-btn"
          onClick={toggleTheme}
          aria-label={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
          title={isDark ? 'Switch to light theme' : 'Switch to dark theme'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>
        <button
          type="button"
          className="icon-btn"
          onClick={onChangePassword}
          aria-label="Change password"
          title="Change password"
        >
          <KeyRound size={18} />
        </button>
        <button
          type="button"
          className="icon-btn topbar__signout"
          onClick={handleSignOut}
          aria-label="Sign out"
          title="Sign out"
        >
          <LogOut size={18} />
        </button>
        <span className="topbar__avatar">
          <Avatar name={member?.name || member?.username} size="sm" />
        </span>
      </div>
    </header>
  )
}

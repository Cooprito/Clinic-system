import { useEffect, useState } from 'react'
import { Outlet, useLocation } from 'react-router-dom'
import { useScrollToTop } from '../../hooks/useScrollToTop'
import { cn } from '../../utils/cn'
import { ChangePasswordModal } from '../ChangePasswordModal'
import { Sidebar } from './Sidebar'
import { Topbar } from './Topbar'

export function AppLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [passwordOpen, setPasswordOpen] = useState(false)
  const { pathname } = useLocation()

  useScrollToTop()

  useEffect(() => {
    setSidebarOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!sidebarOpen) return undefined

    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setSidebarOpen(false)
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [sidebarOpen])

  return (
    <div className={cn('app-shell', sidebarOpen && 'app-shell--nav-open')}>
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <button
        type="button"
        className="sidebar-backdrop"
        aria-label="Close navigation"
        onClick={() => setSidebarOpen(false)}
        tabIndex={sidebarOpen ? 0 : -1}
      />
      <div className="app-main">
        <Topbar
          onOpenSidebar={() => setSidebarOpen(true)}
          onChangePassword={() => setPasswordOpen(true)}
        />
        <main className="app-content">
          <Outlet />
        </main>
      </div>
      <ChangePasswordModal open={passwordOpen} onClose={() => setPasswordOpen(false)} />
    </div>
  )
}

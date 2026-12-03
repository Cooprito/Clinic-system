import { NavLink } from 'react-router-dom'
import {
  ClipboardList,
  LayoutDashboard,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react'
import { NAV_ITEMS, ROLES } from '../../constants'
import { useAuth } from '../../hooks/useAuth'
import { useClinicData } from '../../hooks/useClinicData'
import { cn } from '../../utils/cn'
import { Avatar } from '../ui/Avatar'
import { BrandMark } from '../ui/BrandMark'

const NAV_ICONS = {
  dashboard: LayoutDashboard,
  patients: Users,
  cases: ClipboardList,
  team: ShieldCheck,
}

export function Sidebar({ open, onClose }) {
  const { isAdmin, member } = useAuth()
  const { cases } = useClinicData()

  const activeCases = cases.filter((caseItem) => caseItem.status !== 'Completed').length

  return (
    <aside className={cn('sidebar', open && 'sidebar--open')} aria-label="Main navigation">
      <div className="sidebar__brand">
        <BrandMark size={40} />
        <div className="sidebar__brand-text">
          <span className="sidebar__brand-title">Case Monitor</span>
          <span className="sidebar__brand-subtitle">Dental clinic</span>
        </div>
        <button
          type="button"
          className="icon-btn sidebar__close"
          onClick={onClose}
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      <nav className="sidebar__nav">
        <p className="sidebar__nav-label">Workspace</p>
        {NAV_ITEMS.filter((item) => !item.adminOnly || isAdmin).map((item) => {
          const Icon = NAV_ICONS[item.icon]
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) =>
                cn('sidebar__link', isActive && 'sidebar__link--active')
              }
              onClick={onClose}
            >
              <span className="sidebar__link-icon">
                <Icon size={18} aria-hidden="true" />
              </span>
              <span>{item.label}</span>
              {item.to === '/cases' && activeCases > 0 ? (
                <span className="sidebar__count">{activeCases}</span>
              ) : null}
            </NavLink>
          )
        })}
      </nav>

      <div className="sidebar__footer">
        <div className="sidebar__user">
          <Avatar name={member?.name || member?.username} size="sm" />
          <div className="sidebar__user-text">
            <span className="sidebar__user-name">{member?.name || 'Member'}</span>
            <span className="sidebar__user-meta">
              @{member?.username || 'member'}
              {member?.role === ROLES.admin ? ' · Admin' : ''}
            </span>
            {isAdmin && member?.adminMarker ? (
              <span className="sidebar__user-marker">{member.adminMarker}</span>
            ) : null}
          </div>
        </div>
        <p className="sidebar__note">
          Records stay inside your clinic. Keep patient identifiers minimal.
        </p>
      </div>
    </aside>
  )
}

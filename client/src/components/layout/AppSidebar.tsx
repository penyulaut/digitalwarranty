import {
  LayoutDashboard,
  LogOut,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import { getInitials } from '../../lib/electronics'
import type { View } from '../../types/electronics'

interface AppSidebarProps {
  view: View
  expiringCount: number
  mobileNavOpen: boolean
  userName: string
  userEmail: string
  onViewChange: (view: View) => void
  onCloseMobileNav: () => void
  onSignOut: () => void
}

export function AppSidebar({
  view,
  expiringCount,
  mobileNavOpen,
  userName,
  userEmail,
  onViewChange,
  onCloseMobileNav,
  onSignOut,
}: AppSidebarProps) {
  function navigate(nextView: View) {
    onViewChange(nextView)
    onCloseMobileNav()
  }

  return (
    <>
      <aside className={`sidebar${mobileNavOpen ? ' open' : ''}`}>
        <div className="brand">
          <span className="brand-mark"><ShieldCheck size={19} /></span>
          <span>
            <strong>Electronics Vault</strong>
            <small>Brankas aset digital Anda</small>
          </span>
        </div>
        <p className="nav-label">Workspace</p>
        <nav className="nav-list" aria-label="Navigasi utama">
          <NavButton active={view === 'dashboard'} icon={LayoutDashboard} onClick={() => navigate('dashboard')}>
            Dashboard
          </NavButton>
          <NavButton active={view === 'warranty'} icon={ShieldAlert} count={expiringCount || undefined} onClick={() => navigate('warranty')}>
            Garansi
          </NavButton>
          <NavButton active={view === 'services'} icon={Wrench} onClick={() => navigate('services')}>
            Riwayat servis
          </NavButton>
        </nav>
        <div className="sidebar-spacer" />
        <div className="profile">
          <span className="avatar">{getInitials(userName)}</span>
          <span className="profile-copy">
            <strong>{userName}</strong>
            <small title={userEmail}>{userEmail}</small>
          </span>
          <button
            className="icon-button profile-menu"
            type="button"
            aria-label="Keluar dari akun"
            title="Keluar"
            onClick={onSignOut}
          >
            <LogOut size={15} />
          </button>
        </div>
      </aside>
      {mobileNavOpen && (
        <button className="mobile-backdrop" aria-label="Tutup navigasi" onClick={onCloseMobileNav} />
      )}
    </>
  )
}

function NavButton({
  active,
  icon: Icon,
  count,
  children,
  onClick,
}: {
  active: boolean
  icon: LucideIcon
  count?: number
  children: React.ReactNode
  onClick: () => void
}) {
  return (
    <button className={`nav-item${active ? ' active' : ''}`} type="button" onClick={onClick}>
      <Icon size={17} /><span>{children}</span>{count ? <span className="count">{count}</span> : null}
    </button>
  )
}

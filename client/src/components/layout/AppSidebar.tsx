import {
  LayoutDashboard,
  MoreHorizontal,
  ShieldAlert,
  ShieldCheck,
  Wrench,
  type LucideIcon,
} from 'lucide-react'
import type { View } from '../../types/electronics'

interface AppSidebarProps {
  view: View
  expiringCount: number
  mobileNavOpen: boolean
  onViewChange: (view: View) => void
  onCloseMobileNav: () => void
}

export function AppSidebar({
  view,
  expiringCount,
  mobileNavOpen,
  onViewChange,
  onCloseMobileNav,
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
        {/* <div className="storage-card">
          <div className="storage-top"><span>Penyimpanan</span><strong>—</strong></div>
          <p>Penyimpanan lokal browser</p>
          <div className="storage-line"><span /></div>
        </div> */}
        <div className="profile">
          <span className="avatar">AP</span>
          <span className="profile-copy"><strong>Ayu Pratama</strong><small>Mode frontend lokal</small></span>
          <button className="icon-button profile-menu" type="button" aria-label="Menu akun (belum tersedia)">
            <MoreHorizontal size={17} />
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

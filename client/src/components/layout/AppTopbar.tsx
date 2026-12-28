import { Menu, Moon, Plus, Search, Sun } from 'lucide-react'

interface AppTopbarProps {
  title: string
  search: string
  theme: 'light' | 'dark'
  onSearchChange: (value: string) => void
  onToggleTheme: () => void
  onAddAsset: () => void
  onOpenMobileNav: () => void
}

export function AppTopbar({
  title,
  search,
  theme,
  onSearchChange,
  onToggleTheme,
  onAddAsset,
  onOpenMobileNav,
}: AppTopbarProps) {
  return (
    <header className="topbar">
      <div className="topbar-title">
        <button className="icon-button mobile-menu" type="button" aria-label="Buka navigasi" onClick={onOpenMobileNav}>
          <Menu size={17} />
        </button>
        <span className="breadcrumb">Workspace /</span>
        <h1>{title}</h1>
      </div>
      <div className="top-actions">
        <SearchBox value={search} onChange={onSearchChange} />
        <button
          className="icon-button"
          type="button"
          onClick={onToggleTheme}
          aria-label={theme === 'dark' ? 'Gunakan tema terang' : 'Gunakan tema gelap'}
          title={theme === 'dark' ? 'Gunakan tema terang' : 'Gunakan tema gelap'}
        >
          {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>
        <button className="button button-primary add-button" type="button" onClick={onAddAsset}>
          <Plus size={16} /><span>Tambah Barang</span>
        </button>
      </div>
    </header>
  )
}

export function SearchBox({
  value,
  onChange,
  compact = false,
}: {
  value: string
  onChange: (value: string) => void
  compact?: boolean
}) {
  return (
    <label className={`search-box${compact ? ' compact-search' : ''}`}>
      <Search size={15} />
      <input
        id={compact ? undefined : 'asset-search'}
        type="search"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Cari aset, merek, nomor seri..."
        aria-label="Cari aset"
      />
      {!compact && <kbd>⌘ K</kbd>}
    </label>
  )
}

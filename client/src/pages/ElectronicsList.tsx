import { ArrowDownWideNarrow, PackageSearch, Wrench } from 'lucide-react'
import { AssetCard } from '../components/electronics/AssetCard'
import { SearchBox } from '../components/layout/AppTopbar'
import { categories } from '../lib/electronics'
import type { Asset, View } from '../types/electronics'

interface ElectronicsListProps {
  view: View
  heading: string
  subtitle: string
  assets: Asset[]
  totalAssets: number
  search: string
  categoryFilter: string
  statusFilter: string
  sortNewest: boolean
  onSearchChange: (value: string) => void
  onCategoryChange: (value: string) => void
  onStatusChange: (value: string) => void
  onSortChange: () => void
  onOpenAsset: (asset: Asset) => void
}

export function ElectronicsList({
  view,
  heading,
  subtitle,
  assets,
  totalAssets,
  search,
  categoryFilter,
  statusFilter,
  sortNewest,
  onSearchChange,
  onCategoryChange,
  onStatusChange,
  onSortChange,
  onOpenAsset,
}: ElectronicsListProps) {
  return (
    <section className="asset-section">
      <div className="section-heading">
        <div><h3>{heading}</h3><p>{subtitle}</p></div>
        <button className="text-link sort-button" type="button" onClick={onSortChange}>
          {sortNewest ? 'Terbaru' : 'Garansi terdekat'}
          <ArrowDownWideNarrow size={14} />
        </button>
      </div>
      <div className="filters">
        <SearchBox value={search} onChange={onSearchChange} compact />
        <select className="filter-select" aria-label="Filter kategori" value={categoryFilter} onChange={(event) => onCategoryChange(event.target.value)}>
          <option value="all">Semua kategori</option>
          {categories.map((item) => <option key={item}>{item}</option>)}
        </select>
        <select className="filter-select" aria-label="Filter status garansi" value={statusFilter} onChange={(event) => onStatusChange(event.target.value)}>
          <option value="all">Semua status</option>
          <option value="active">Garansi aktif</option>
          <option value="expiring">Hampir habis</option>
          <option value="expired">Kedaluwarsa</option>
        </select>
        <span className="filter-count">{assets.length} dari {totalAssets} aset</span>
      </div>
      <div className="asset-grid">
        {assets.length
          ? assets.map((asset) => <AssetCard key={asset.id} asset={asset} onOpen={() => onOpenAsset(asset)} />)
          : <div className="empty-state">
              {view === 'services' ? <Wrench size={28} /> : <PackageSearch size={28} />}
              <strong>{view === 'services' ? 'Belum ada riwayat servis' : 'Aset tidak ditemukan'}</strong>
              <p>{view === 'services'
                ? 'Riwayat servis akan muncul setelah Anda menambahkannya di detail barang.'
                : 'Coba ubah kata kunci atau filter, atau tambahkan barang baru.'}</p>
            </div>}
      </div>
    </section>
  )
}

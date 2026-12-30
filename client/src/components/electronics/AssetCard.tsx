import { ArrowUpRight, MapPin, Paperclip } from 'lucide-react'
import { categoryArt, categoryIcons, isImageAttachment, warrantyStatus } from '../../lib/electronics'
import type { Asset, WarrantyState } from '../../types/electronics'

export function AssetCard({ asset, onOpen }: { asset: Asset; onOpen: () => void }) {
  const status = warrantyStatus(asset)
  const photo = asset.attachments.find(
    (attachment) => attachment.file_type === 'product_photo' && isImageAttachment(attachment),
  )
  const Icon = categoryIcons[asset.category]
  const art = categoryArt[asset.category]
  const progress = status.days < 0
    ? 0
    : Math.min(100, (status.days / Math.max(1, asset.warranty_duration_months * 30)) * 100)

  return (
    <article
      className="asset-card"
      tabIndex={0}
      role="button"
      onClick={onOpen}
      onKeyDown={(event) => {
        if (event.key === 'Enter' || event.key === ' ') {
          event.preventDefault()
          onOpen()
        }
      }}
      aria-label={`Detail ${asset.name}`}
    >
      <div
        className={`asset-art${photo ? ' has-image' : ''}`}
        style={{
          backgroundColor: art.background,
          color: art.color,
          ...(photo ? { backgroundImage: `url("${photo.url}")` } : {}),
        }}
      >
        {!photo && <Icon size={47} strokeWidth={1.3} />}
        <span className="category-pill">{asset.category}</span>
      </div>
      <div className="asset-card-body">
        <div className="asset-title-row">
          <div className="asset-title">
            <h4>{asset.name}</h4>
            <p>{[asset.brand, asset.model_number].filter(Boolean).join(' · ') || 'Merek belum diisi'}</p>
          </div>
          <span className="card-more" aria-hidden="true"><ArrowUpRight size={16} /></span>
        </div>
        <div className="warranty-row">
          <StatusBadge status={status.key}>{status.label}</StatusBadge>
          <span className="warranty-days">{status.days >= 0 ? `${status.days} hari tersisa` : `Lewat ${Math.abs(status.days)} hari`}</span>
        </div>
        <div className="progress-track">
          <div className={`progress-fill ${status.key}`} style={{ width: `${progress}%` }} />
        </div>
        <div className="asset-footer">
          <span><MapPin size={12} />{asset.location || 'Lokasi belum diatur'}</span>
          <span><Paperclip size={12} />{asset.attachments.length} lampiran</span>
        </div>
      </div>
    </article>
  )
}

export function MetricCard({
  label,
  value,
  note,
  icon: Icon,
}: {
  label: string
  value: string
  note: string
  icon: React.ComponentType<{ size?: number }>
}) {
  return (
    <article className="metric">
      <div className="metric-head"><span>{label}</span><span className="metric-icon"><Icon size={16} /></span></div>
      <div className="metric-value">{value}</div>
      <div className="metric-note">{note}</div>
    </article>
  )
}

export function StatusBadge({ status, children }: { status: WarrantyState; children: React.ReactNode }) {
  return <span className={`status ${status}`}>{children}</span>
}

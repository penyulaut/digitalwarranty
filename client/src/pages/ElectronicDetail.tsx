import { useState, type FormEvent } from 'react'
import { AssetDetailContent, Modal } from '../components/electronics/AssetDetail'
import { formatDate } from '../lib/electronics'
import type { Asset, Attachment, DetailTab } from '../types/electronics'

interface ElectronicDetailProps {
  asset: Asset
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onOpenAttachment: (attachment: Attachment) => void
  onRemoveAttachment: (attachment: Attachment) => void
  onAddService: (event: FormEvent<HTMLFormElement>) => void
}

export function ElectronicDetail({
  asset,
  onClose,
  onEdit,
  onDelete,
  onOpenAttachment,
  onRemoveAttachment,
  onAddService,
}: ElectronicDetailProps) {
  const [tab, setTab] = useState<DetailTab>('attachments')
  const [filter, setFilter] = useState('all')

  return (
    <Modal title="Detail barang" subtitle={`${asset.category} · ditambahkan ${formatDate(asset.created_at)}`} wide onClose={onClose}>
      <AssetDetailContent
        asset={asset}
        tab={tab}
        onTabChange={setTab}
        filter={filter}
        onFilterChange={setFilter}
        onOpenAttachment={onOpenAttachment}
        onRemoveAttachment={onRemoveAttachment}
        onAddService={onAddService}
        onEdit={onEdit}
        onDelete={onDelete}
      />
    </Modal>
  )
}

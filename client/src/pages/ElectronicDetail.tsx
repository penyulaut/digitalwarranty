import { useState, type FormEvent } from 'react'
import { AssetDetailContent, Modal } from '../components/electronics/AssetDetail'
import { formatDate } from '../lib/electronics'
import type { Asset, Attachment, AttachmentType, DetailTab, ServiceLog } from '../types/electronics'

interface ElectronicDetailProps {
  asset: Asset
  isBusy?: boolean
  onClose: () => void
  onEdit: () => void
  onDelete: () => void
  onOpenAttachment: (attachment: Attachment) => void
  onUploadAttachments: (type: AttachmentType, files: FileList | File[]) => void
  onRemoveAttachment: (attachment: Attachment) => void
  onAddService: (event: FormEvent<HTMLFormElement>) => void
  onRemoveService: (service: ServiceLog) => void
  onNotify: (message: string, error?: boolean) => void
}

export function ElectronicDetail({
  asset,
  isBusy = false,
  onClose,
  onEdit,
  onDelete,
  onOpenAttachment,
  onUploadAttachments,
  onRemoveAttachment,
  onAddService,
  onRemoveService,
  onNotify,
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
        onUploadAttachments={onUploadAttachments}
        onRemoveAttachment={onRemoveAttachment}
        onAddService={onAddService}
        onRemoveService={onRemoveService}
        onEdit={onEdit}
        onDelete={onDelete}
        onNotify={onNotify}
        isBusy={isBusy}
      />
    </Modal>
  )
}

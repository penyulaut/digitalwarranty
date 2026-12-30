import type { LucideIcon } from 'lucide-react'

export type Category =
  | 'Laptop'
  | 'Smartphone'
  | 'Audio'
  | 'TV'
  | 'Peralatan Rumah'
  | 'Kamera'
  | 'Tablet'
  | 'Lainnya'

export type AttachmentType = 'product_photo' | 'receipt' | 'warranty_card' | 'other'
export type WarrantyState = 'active' | 'expiring' | 'expired'
export type View = 'dashboard' | 'warranty' | 'services'
export type DetailTab = 'attachments' | 'services'

export interface Attachment {
  id: string
  file_type: AttachmentType
  name: string
  mime_type?: string
  url: string | null
  uploaded_at?: string
}

export interface ServiceLog {
  id: string
  service_date: string
  description: string
  cost: number | null
  service_center: string | null
}

export interface Asset {
  id: string
  name: string
  category: Category
  brand: string | null
  model_number: string | null
  serial_number: string | null
  purchase_date: string
  purchase_price: number | null
  warranty_duration_months: number
  warranty_expiry_date: string
  store_name: string | null
  location: string | null
  notes: string | null
  created_at: string
  attachments: Attachment[]
  services: ServiceLog[]
}

export interface DraftAttachment {
  id: string
  file_type: AttachmentType
  name: string
  mime_type: string
  url: string
  file: File
}

export interface AssetValues {
  name: string
  category: Category
  brand: string
  model_number: string
  serial_number: string
  purchase_date: string
  purchase_price: string
  warranty_duration_months: string
  store_name: string
  location: string
  notes: string
}

export interface CategoryArtwork {
  background: string
  color: string
}

export type CategoryIconMap = Record<Category, LucideIcon>

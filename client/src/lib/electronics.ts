import {
  Camera,
  Headphones,
  Laptop,
  Package,
  Smartphone,
  Tv,
  Wind,
} from 'lucide-react'
import type {
  Asset,
  AssetValues,
  AttachmentType,
  Category,
  CategoryArtwork,
  CategoryIconMap,
  WarrantyState,
} from '../types/electronics'

export const ASSET_STORAGE_KEY = 'electronics-vault-assets-v1'
export const THEME_STORAGE_KEY = 'electronics-vault-theme'
export const MAX_FILE_SIZE = 5 * 1024 * 1024
export const MAX_COMPRESSED_SIZE = 1024 * 1024

export const categories: Category[] = [
  'Laptop',
  'Smartphone',
  'Audio',
  'TV',
  'Peralatan Rumah',
  'Kamera',
  'Tablet',
  'Lainnya',
]

export const attachmentLabels: Record<AttachmentType, string> = {
  product_photo: 'Foto produk',
  receipt: 'Struk pembelian',
  warranty_card: 'Kartu garansi',
  other: 'Lainnya',
}

export const categoryIcons: CategoryIconMap = {
  Laptop,
  Smartphone,
  Audio: Headphones,
  TV: Tv,
  'Peralatan Rumah': Wind,
  Kamera: Camera,
  Tablet: Package,
  Lainnya: Package,
}

export const categoryArt: Record<Category, CategoryArtwork> = {
  Laptop: { background: '#e8eaf2', color: '#59647c' },
  Smartphone: { background: '#ece8e3', color: '#827b74' },
  Audio: { background: '#eee9e4', color: '#70665e' },
  TV: { background: '#e7ebed', color: '#5c6870' },
  'Peralatan Rumah': { background: '#e8e9e4', color: '#69735e' },
  Kamera: { background: '#eae8e6', color: '#5f5d5b' },
  Tablet: { background: '#e9e8f4', color: '#666080' },
  Lainnya: { background: '#eef2f7', color: '#64748b' },
}

export function localDateString(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

export function todayDate() {
  const date = new Date()
  date.setHours(0, 0, 0, 0)
  return date
}

export function dateOffset(days: number) {
  const date = todayDate()
  date.setDate(date.getDate() + days)
  return localDateString(date)
}

function monthOffset(months: number, day: number) {
  const date = todayDate()
  date.setDate(1)
  date.setMonth(date.getMonth() - months)
  date.setDate(Math.min(day, new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate()))
  return localDateString(date)
}

export function addMonths(dateValue: string, months: number) {
  const [year, month, day] = dateValue.split('-').map(Number)
  const result = new Date(year, month - 1, 1)
  result.setMonth(result.getMonth() + months)
  const lastDay = new Date(result.getFullYear(), result.getMonth() + 1, 0).getDate()
  result.setDate(Math.min(day, lastDay))
  return localDateString(result)
}

export function dayDifference(dateValue: string) {
  const [year, month, day] = dateValue.split('-').map(Number)
  const [todayYear, todayMonth, todayDay] = localDateString(todayDate()).split('-').map(Number)
  return Math.round(
    (Date.UTC(year, month - 1, day) - Date.UTC(todayYear, todayMonth - 1, todayDay)) /
      86_400_000,
  )
}

export function warrantyStatus(asset: Asset): { key: WarrantyState; label: string; days: number } {
  const days = dayDifference(asset.warranty_expiry_date)
  if (days < 0) return { key: 'expired', label: 'Kedaluwarsa', days }
  if (days <= 30) return { key: 'expiring', label: 'Hampir habis', days }
  return { key: 'active', label: 'Aktif', days }
}

export function formatMoney(value: number | null) {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(value ?? 0)
}

export function formatDate(value: string, options?: Intl.DateTimeFormatOptions) {
  if (!value) return '—'
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('id-ID', options ?? {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(year, month - 1, day))
}

export function makeId(prefix: string) {
  return `${prefix}-${globalThis.crypto?.randomUUID?.() ?? `${Date.now()}-${Math.random().toString(16).slice(2)}`}`
}

function seedAssets(): Asset[] {
  return [
    {
      id: 'asset-1',
      name: 'MacBook Pro 14″',
      category: 'Laptop',
      brand: 'Apple',
      model_number: 'MacBook Pro M3 Pro',
      serial_number: 'C02XQ1ABJGH5',
      purchase_date: monthOffset(9, 12),
      purchase_price: 32999000,
      warranty_duration_months: 12,
      warranty_expiry_date: dateOffset(92),
      store_name: 'iBox — Grand Indonesia',
      location: 'Ruang kerja',
      notes: 'Untuk pekerjaan desain dan pengembangan.',
      created_at: dateOffset(-12),
      attachments: [
        { id: 'sample-1a', file_type: 'product_photo', name: 'MacBook Pro.jpg', url: null },
        { id: 'sample-1b', file_type: 'receipt', name: 'Struk iBox.pdf', url: null },
        { id: 'sample-1c', file_type: 'warranty_card', name: 'AppleCare.pdf', url: null },
      ],
      services: [],
    },
    {
      id: 'asset-2',
      name: 'iPhone 15 Pro',
      category: 'Smartphone',
      brand: 'Apple',
      model_number: 'A3102',
      serial_number: 'F2LQ4V9H2N',
      purchase_date: monthOffset(11, 21),
      purchase_price: 21999000,
      warranty_duration_months: 12,
      warranty_expiry_date: dateOffset(18),
      store_name: 'Digimap Plaza Senayan',
      location: 'Tas kerja',
      notes: 'Titanium natural, 256 GB.',
      created_at: dateOffset(-16),
      attachments: [
        { id: 'sample-2a', file_type: 'product_photo', name: 'iPhone 15 Pro.jpg', url: null },
        { id: 'sample-2b', file_type: 'receipt', name: 'Nota Digimap.pdf', url: null },
      ],
      services: [],
    },
    {
      id: 'asset-3',
      name: 'Sony WH-1000XM5',
      category: 'Audio',
      brand: 'Sony',
      model_number: 'WH-1000XM5/B',
      serial_number: 'S01-4839207',
      purchase_date: monthOffset(11, 2),
      purchase_price: 5499000,
      warranty_duration_months: 12,
      warranty_expiry_date: dateOffset(8),
      store_name: 'Sony Center Senayan City',
      location: 'Meja kerja',
      notes: 'Noise cancelling untuk perjalanan.',
      created_at: dateOffset(-24),
      attachments: [
        { id: 'sample-3a', file_type: 'product_photo', name: 'Sony XM5.jpg', url: null },
        { id: 'sample-3b', file_type: 'receipt', name: 'Receipt Sony.pdf', url: null },
        { id: 'sample-3c', file_type: 'warranty_card', name: 'Kartu garansi.jpg', url: null },
      ],
      services: [
        {
          id: 'svc-1',
          service_date: dateOffset(-103),
          description: 'Penggantian earpad karena aus.',
          cost: 450000,
          service_center: 'Sony Service Center',
        },
      ],
    },
    {
      id: 'asset-4',
      name: 'Samsung Neo QLED 55″',
      category: 'TV',
      brand: 'Samsung',
      model_number: 'QA55QN90C',
      serial_number: '0B9A3CQW100276',
      purchase_date: monthOffset(13, 17),
      purchase_price: 18999000,
      warranty_duration_months: 12,
      warranty_expiry_date: dateOffset(-38),
      store_name: 'Electronic City',
      location: 'Ruang keluarga',
      notes: 'Garansi panel hingga 2 tahun.',
      created_at: dateOffset(-35),
      attachments: [
        { id: 'sample-4a', file_type: 'product_photo', name: 'Samsung Neo QLED.jpg', url: null },
        { id: 'sample-4b', file_type: 'receipt', name: 'EC Receipt.pdf', url: null },
      ],
      services: [],
    },
    {
      id: 'asset-5',
      name: 'Dyson V12 Detect Slim',
      category: 'Peralatan Rumah',
      brand: 'Dyson',
      model_number: 'V12 Detect Slim',
      serial_number: 'DYV12-9A73B281',
      purchase_date: monthOffset(6, 3),
      purchase_price: 11499000,
      warranty_duration_months: 24,
      warranty_expiry_date: dateOffset(548),
      store_name: 'Dyson Indonesia — Online',
      location: 'Lemari utility',
      notes: 'Termasuk laser slim fluffy cleaner head.',
      created_at: dateOffset(-44),
      attachments: [
        { id: 'sample-5a', file_type: 'product_photo', name: 'Dyson V12.jpg', url: null },
        { id: 'sample-5b', file_type: 'receipt', name: 'Invoice Dyson.pdf', url: null },
        { id: 'sample-5c', file_type: 'warranty_card', name: 'Warranty V12.pdf', url: null },
      ],
      services: [],
    },
    {
      id: 'asset-6',
      name: 'Fujifilm X-T5',
      category: 'Kamera',
      brand: 'Fujifilm',
      model_number: 'X-T5 Black',
      serial_number: '34A18271',
      purchase_date: monthOffset(11, 10),
      purchase_price: 27999000,
      warranty_duration_months: 12,
      warranty_expiry_date: dateOffset(27),
      store_name: 'Focus Nusantara',
      location: 'Tas kamera',
      notes: 'Body only, garansi resmi Fujifilm Indonesia.',
      created_at: dateOffset(-57),
      attachments: [
        { id: 'sample-6a', file_type: 'product_photo', name: 'Fujifilm XT5.jpg', url: null },
        { id: 'sample-6b', file_type: 'receipt', name: 'Invoice Focus.pdf', url: null },
      ],
      services: [],
    },
  ]
}

export function loadAssets(): Asset[] {
  try {
    const saved = localStorage.getItem(ASSET_STORAGE_KEY)
    if (!saved) return seedAssets()
    const parsed: unknown = JSON.parse(saved)
    if (!Array.isArray(parsed)) throw new Error('Data aset tersimpan tidak valid.')
    return parsed as Asset[]
  } catch (error) {
    console.error('Gagal membaca aset tersimpan:', error)
    return seedAssets()
  }
}

export function readFile(file: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(reader.error ?? new Error('Gagal membaca file.'))
    reader.readAsDataURL(file)
  })
}

export async function compressImage(file: File): Promise<Blob> {
  if (typeof createImageBitmap !== 'function') return file
  const bitmap = await createImageBitmap(file)
  try {
    const scale = Math.min(1, 1920 / Math.max(bitmap.width, bitmap.height))
    const canvas = document.createElement('canvas')
    canvas.width = Math.max(1, Math.round(bitmap.width * scale))
    canvas.height = Math.max(1, Math.round(bitmap.height * scale))
    const context = canvas.getContext('2d')
    if (!context) throw new Error('Browser tidak dapat memproses gambar.')
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    let quality = 0.82
    let blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) => result ? resolve(result) : reject(new Error('Kompresi gambar gagal.')),
        'image/webp',
        quality,
      )
    })
    while (blob.size > MAX_COMPRESSED_SIZE && quality > 0.58) {
      quality = Math.max(0.58, quality - 0.12)
      blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (result) => result ? resolve(result) : reject(new Error('Kompresi gambar gagal.')),
          'image/webp',
          quality,
        )
      })
    }
    return blob
  } finally {
    bitmap.close()
  }
}

export function emptyValues(): AssetValues {
  return {
    name: '',
    category: '' as Category,
    brand: '',
    model_number: '',
    serial_number: '',
    purchase_date: dateOffset(0),
    purchase_price: '',
    warranty_duration_months: '12',
    store_name: '',
    location: '',
    notes: '',
  }
}

export function valuesFromAsset(asset: Asset): AssetValues {
  return {
    name: asset.name,
    category: asset.category,
    brand: asset.brand ?? '',
    model_number: asset.model_number ?? '',
    serial_number: asset.serial_number ?? '',
    purchase_date: asset.purchase_date,
    purchase_price: asset.purchase_price?.toString() ?? '',
    warranty_duration_months: asset.warranty_duration_months.toString(),
    store_name: asset.store_name ?? '',
    location: asset.location ?? '',
    notes: asset.notes ?? '',
  }
}

export function valuesFromForm(form: HTMLFormElement): AssetValues {
  const formData = new FormData(form)
  return {
    name: String(formData.get('name') ?? '').trim(),
    category: String(formData.get('category') ?? '') as Category,
    brand: String(formData.get('brand') ?? '').trim(),
    model_number: String(formData.get('model_number') ?? '').trim(),
    serial_number: String(formData.get('serial_number') ?? '').trim(),
    purchase_date: String(formData.get('purchase_date') ?? ''),
    purchase_price: String(formData.get('purchase_price') ?? ''),
    warranty_duration_months: String(formData.get('warranty_duration_months') ?? ''),
    store_name: String(formData.get('store_name') ?? '').trim(),
    location: String(formData.get('location') ?? '').trim(),
    notes: String(formData.get('notes') ?? '').trim(),
  }
}

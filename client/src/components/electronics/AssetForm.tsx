import { useState, type FormEvent, type ReactNode } from 'react'
import { Check, FileText, FileUp, Image as ImageIcon, Loader2, Plus, ScanLine, Sparkles, X } from 'lucide-react'
import { useOcrScan } from '../../hooks/useOcrScan'
import { getApiErrorMessage } from '../../lib/api'
import {
  attachmentLabels,
  categories,
  compressImage,
  dateOffset,
  emptyValues,
  MAX_FILE_SIZE,
  valuesFromAsset,
} from '../../lib/electronics'
import type { Asset, AttachmentType, DraftAttachment } from '../../types/electronics'

const OCR_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp'])

interface AssetFormProps {
  asset?: Asset
  files?: DraftAttachment[]
  isSubmitting?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFiles?: (type: AttachmentType, files: FileList | File[]) => void
  onRemoveFile?: (id: string) => void
  onNotify?: (message: string, error?: boolean) => void
  onCancel: () => void
}

export function AssetForm({
  asset,
  files = [],
  isSubmitting = false,
  onSubmit,
  onFiles,
  onRemoveFile,
  onNotify,
  onCancel,
}: AssetFormProps) {
  const initial = asset ? valuesFromAsset(asset) : emptyValues()
  const attachmentTypes: AttachmentType[] = ['product_photo', 'receipt', 'warranty_card', 'other']

  const [name, setName] = useState(initial.name)
  const [brand, setBrand] = useState(initial.brand)
  const [storeName, setStoreName] = useState(initial.store_name)
  const [purchaseDate, setPurchaseDate] = useState(initial.purchase_date)
  const [purchasePrice, setPurchasePrice] = useState(initial.purchase_price)
  const [ocrMessage, setOcrMessage] = useState<{ text: string; isError?: boolean } | null>(null)
  const { scanReceipt, isScanning } = useOcrScan()

  async function handleScanReceipt(file: File) {
    setOcrMessage(null)
    if (!OCR_IMAGE_TYPES.has(file.type)) {
      const msg = 'Foto struk harus berformat JPG, PNG, atau WebP.'
      setOcrMessage({ text: msg, isError: true })
      onNotify?.(msg, true)
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      const msg = `${file.name} melebihi batas maksimal 5 MB.`
      setOcrMessage({ text: msg, isError: true })
      onNotify?.(msg, true)
      return
    }

    try {
      const compressed = await compressImage(file)
      const prepared = new File([compressed], file.name, {
        type: compressed.type || file.type,
        lastModified: Date.now(),
      })

      const extracted = await scanReceipt(prepared)
      const filledFields: string[] = []
      if (extracted.name) {
        setName(extracted.name)
        filledFields.push('nama barang')
      }
      if (extracted.brand) {
        setBrand(extracted.brand)
        filledFields.push('merek')
      }
      if (extracted.storeName) {
        setStoreName(extracted.storeName)
        filledFields.push('toko')
      }
      if (extracted.purchaseDate) {
        setPurchaseDate(extracted.purchaseDate)
        filledFields.push('tanggal beli')
      }
      if (extracted.purchasePrice !== null) {
        setPurchasePrice(String(extracted.purchasePrice))
        filledFields.push('harga beli')
      }

      onFiles?.('receipt', [prepared])

      if (filledFields.length > 0) {
        const msg = `Berhasil mengisi ${filledFields.join(', ')}. Silakan tinjau sebelum menyimpan.`
        setOcrMessage({ text: msg })
        onNotify?.('Data struk berhasil diekstrak secara otomatis.')
      } else {
        const msg = 'Struk berhasil dilampirkan, namun belum ada detail yang terdeteksi otomatis.'
        setOcrMessage({ text: msg, isError: true })
      }
    } catch (error) {
      const msg = getApiErrorMessage(error)
      setOcrMessage({ text: msg, isError: true })
      onNotify?.(msg, true)
    }
  }

  return (
    <form className="asset-form" onSubmit={onSubmit}>
      <div className="modal-body">
        {!asset && (
          <div className="ocr-banner">
            <div className="ocr-banner-copy">
              <strong>
                <Sparkles size={13} />
                Scan Struk (Auto-Fill)
              </strong>
              <span>Unggah atau foto struk untuk mengisi nama barang, toko, tanggal, dan harga otomatis.</span>
            </div>
            <label className={`button button-secondary ocr-trigger${isScanning || isSubmitting ? ' disabled' : ''}`}>
              {isScanning ? <Loader2 size={14} className="spin" /> : <ScanLine size={14} />}
              <span>{isScanning ? 'Memindai...' : 'Scan Struk'}</span>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                capture="environment"
                disabled={isScanning || isSubmitting}
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void handleScanReceipt(file)
                  event.target.value = ''
                }}
              />
            </label>
            {ocrMessage && (
              <p className={`ocr-status${ocrMessage.isError ? ' error' : ''}`} role={ocrMessage.isError ? 'alert' : 'status'}>
                {ocrMessage.text}
              </p>
            )}
          </div>
        )}
        <div className="form-grid">
          <Field id="asset-name" label="Nama barang" required>
            <input
              id="asset-name"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Contoh: MacBook Pro 14″"
              required
              maxLength={120}
            />
          </Field>
          <Field id="asset-category" label="Kategori" required>
            <select id="asset-category" name="category" defaultValue={initial.category} required>
              <option value="">Pilih kategori</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </Field>
          <Field id="asset-brand" label="Merek" optional>
            <input
              id="asset-brand"
              name="brand"
              value={brand}
              onChange={(event) => setBrand(event.target.value)}
              placeholder="Contoh: Apple"
            />
          </Field>
          <Field id="asset-model" label="Nomor model" optional>
            <input id="asset-model" name="model_number" defaultValue={initial.model_number} placeholder="Contoh: A3102" />
          </Field>
          <Field id="asset-serial" label="Nomor seri (SN)" optional>
            <input id="asset-serial" name="serial_number" defaultValue={initial.serial_number} placeholder="Nomor seri perangkat" />
          </Field>
          <Field id="asset-price" label="Harga pembelian" optional>
            <input
              id="asset-price"
              name="purchase_price"
              type="number"
              min="0"
              step="1000"
              value={purchasePrice}
              onChange={(event) => setPurchasePrice(event.target.value)}
              placeholder="Contoh: 15000000"
            />
          </Field>
          <Field id="asset-date" label="Tanggal pembelian" required>
            <input
              id="asset-date"
              name="purchase_date"
              type="date"
              max={dateOffset(0)}
              value={purchaseDate}
              onChange={(event) => setPurchaseDate(event.target.value)}
              required
            />
          </Field>
          <Field id="asset-duration" label="Durasi garansi" required hint="Isi 0 jika barang tidak memiliki garansi.">
            <div className="month-input">
              <input id="asset-duration" name="warranty_duration_months" type="number" min="0" max="120" step="1" defaultValue={initial.warranty_duration_months} required />
              <span>bulan</span>
            </div>
          </Field>
          <Field id="asset-store" label="Toko / e-commerce" optional>
            <input
              id="asset-store"
              name="store_name"
              value={storeName}
              onChange={(event) => setStoreName(event.target.value)}
              placeholder="Tempat pembelian"
            />
          </Field>
          <Field id="asset-location" label="Lokasi penyimpanan" optional>
            <input id="asset-location" name="location" defaultValue={initial.location} placeholder="Contoh: Ruang kerja" />
          </Field>
          <Field id="asset-notes" label="Catatan tambahan" optional full>
            <textarea id="asset-notes" name="notes" defaultValue={initial.notes} placeholder="Informasi lain tentang barang..." />
          </Field>
          {!asset && onFiles && onRemoveFile && (
            <div className="field full">
              <label>Lampiran <span className="optional">(opsional)</span></label>
              <div className="upload-grid">
                {attachmentTypes.map((type) => (
                  <label
                    key={type}
                    className={`dropzone${type === files.at(-1)?.file_type ? ' dragging' : ''}`}
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault()
                      if (event.dataTransfer.files.length) onFiles(type, event.dataTransfer.files)
                    }}
                  >
                    {type === 'product_photo' ? <ImageIcon size={18} /> : <FileUp size={18} />}
                    <strong>{attachmentLabels[type]}</strong>
                    <span>JPG, PNG, WebP, PDF · maks. 5 MB</span>
                    <input
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(event) => {
                        if (event.target.files?.length) onFiles(type, event.target.files)
                        event.target.value = ''
                      }}
                    />
                  </label>
                ))}
              </div>
              <span className="field-hint">Gambar dikompresi otomatis sebelum disimpan. Maksimal 5 MB per file.</span>
              {files.length > 0 && (
                <div className="draft-list">
                  {files.map((file) => (
                    <div className="draft-file" key={file.id}>
                      {file.mime_type.startsWith('image/') ? <img src={file.url} alt="" /> : <FileText size={18} />}
                      <span>{attachmentLabels[file.file_type]}: {file.name}</span>
                      <button type="button" aria-label={`Hapus ${file.name}`} onClick={() => onRemoveFile(file.id)}><X size={14} /></button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <footer className="modal-footer">
        <span className="field-hint"><span className="required-mark">*</span> Wajib diisi</span>
        <div className="footer-right">
          <button className="button button-secondary" type="button" onClick={onCancel} disabled={isSubmitting || isScanning}>Batal</button>
          <button className="button button-primary" type="submit" disabled={isSubmitting || isScanning}>
            {asset ? <Check size={15} /> : <Plus size={15} />}
            {isSubmitting ? 'Menyimpan...' : asset ? 'Simpan perubahan' : 'Simpan barang'}
          </button>
        </div>
      </footer>
    </form>
  )
}

export function Field({
  id,
  label,
  required,
  optional,
  hint,
  full,
  children,
}: {
  id: string
  label: string
  required?: boolean
  optional?: boolean
  hint?: string
  full?: boolean
  children: ReactNode
}) {
  return (
    <div className={`field${full ? ' full' : ''}`}>
      <label htmlFor={id}>
        <span>{label} {required && <span className="required-mark">*</span>} {optional && <span className="optional">(opsional)</span>}</span>
      </label>
      {children}
      {hint && <span className="field-hint">{hint}</span>}
    </div>
  )
}

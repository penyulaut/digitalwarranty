import type { FormEvent, ReactNode } from 'react'
import { Check, FileText, FileUp, Image as ImageIcon, Plus, X } from 'lucide-react'
import { attachmentLabels, categories, dateOffset, emptyValues, valuesFromAsset } from '../../lib/electronics'
import type { Asset, AttachmentType, DraftAttachment } from '../../types/electronics'

interface AssetFormProps {
  asset?: Asset
  files?: DraftAttachment[]
  isSubmitting?: boolean
  onSubmit: (event: FormEvent<HTMLFormElement>) => void
  onFiles?: (type: AttachmentType, files: FileList | File[]) => void
  onRemoveFile?: (id: string) => void
  onCancel: () => void
}

export function AssetForm({
  asset,
  files = [],
  isSubmitting = false,
  onSubmit,
  onFiles,
  onRemoveFile,
  onCancel,
}: AssetFormProps) {
  const initial = asset ? valuesFromAsset(asset) : emptyValues()
  const attachmentTypes: AttachmentType[] = ['product_photo', 'receipt', 'warranty_card', 'other']

  return (
    <form className="asset-form" onSubmit={onSubmit}>
      <div className="modal-body">
        <div className="form-grid">
          <Field id="asset-name" label="Nama barang" required>
            <input id="asset-name" name="name" defaultValue={initial.name} placeholder="Contoh: MacBook Pro 14″" required maxLength={120} />
          </Field>
          <Field id="asset-category" label="Kategori" required>
            <select id="asset-category" name="category" defaultValue={initial.category} required>
              <option value="">Pilih kategori</option>
              {categories.map((category) => (
                <option key={category}>{category}</option>
              ))}
            </select>
          </Field>
          <Field id="asset-brand" label="Merek" optional><input id="asset-brand" name="brand" defaultValue={initial.brand} placeholder="Contoh: Apple" /></Field>
          <Field id="asset-model" label="Nomor model" optional><input id="asset-model" name="model_number" defaultValue={initial.model_number} placeholder="Contoh: A3102" /></Field>
          <Field id="asset-serial" label="Nomor seri (SN)" optional><input id="asset-serial" name="serial_number" defaultValue={initial.serial_number} placeholder="Nomor seri perangkat" /></Field>
          <Field id="asset-price" label="Harga pembelian" optional><input id="asset-price" name="purchase_price" type="number" min="0" step="1000" defaultValue={initial.purchase_price} placeholder="Contoh: 15000000" /></Field>
          <Field id="asset-date" label="Tanggal pembelian" required>
            <input id="asset-date" name="purchase_date" type="date" max={dateOffset(0)} defaultValue={initial.purchase_date} required />
          </Field>
          <Field id="asset-duration" label="Durasi garansi" required hint="Isi 0 jika barang tidak memiliki garansi.">
            <div className="month-input"><input id="asset-duration" name="warranty_duration_months" type="number" min="0" max="120" step="1" defaultValue={initial.warranty_duration_months} required /><span>bulan</span></div>
          </Field>
          <Field id="asset-store" label="Toko / e-commerce" optional><input id="asset-store" name="store_name" defaultValue={initial.store_name} placeholder="Tempat pembelian" /></Field>
          <Field id="asset-location" label="Lokasi penyimpanan" optional><input id="asset-location" name="location" defaultValue={initial.location} placeholder="Contoh: Ruang kerja" /></Field>
          <Field id="asset-notes" label="Catatan tambahan" optional full><textarea id="asset-notes" name="notes" defaultValue={initial.notes} placeholder="Informasi lain tentang barang..." /></Field>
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
          <button className="button button-secondary" type="button" onClick={onCancel} disabled={isSubmitting}>Batal</button>
          <button className="button button-primary" type="submit" disabled={isSubmitting}>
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

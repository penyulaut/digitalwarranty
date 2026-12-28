import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Package,
  ShieldCheck,
  Timer,
  Wallet,
} from 'lucide-react'
import { AssetForm } from '../components/electronics/AssetForm'
import { Lightbox, Modal } from '../components/electronics/AssetDetail'
import { MetricCard } from '../components/electronics/AssetCard'
import { AppSidebar } from '../components/layout/AppSidebar'
import { AppTopbar } from '../components/layout/AppTopbar'
import { useElectronics } from '../hooks/useElectronics'
import {
  addMonths,
  compressImage,
  dateOffset,
  dayDifference,
  formatDate,
  formatMoney,
  makeId,
  MAX_FILE_SIZE,
  readFile,
  THEME_STORAGE_KEY,
  warrantyStatus,
  valuesFromForm,
} from '../lib/electronics'
import { ElectronicDetail } from './ElectronicDetail'
import { ElectronicsList } from './ElectronicsList'
import type {
  Asset,
  Attachment,
  AttachmentType,
  DraftAttachment,
  ServiceLog,
  View,
} from '../types/electronics'

type DialogState =
  | { type: 'add' }
  | { type: 'edit'; assetId: string }
  | { type: 'detail'; assetId: string }
  | null

export function Dashboard() {
  const [view, setView] = useState<View>('dashboard')
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortNewest, setSortNewest] = useState(true)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch (error) {
      console.error('Preferensi tema tidak dapat dibaca:', error)
      return 'light'
    }
  })
  const [dialog, setDialog] = useState<DialogState>(null)
  const [lightboxAttachment, setLightboxAttachment] = useState<Attachment | null>(null)
  const [lightboxScale, setLightboxScale] = useState(1)
  const [draftFiles, setDraftFiles] = useState<DraftAttachment[]>([])
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)

  const notify = useCallback((message: string, error = false) => {
    setToast({ message, error })
  }, [])
  const onPersistenceError = useCallback((message: string) => notify(message, true), [notify])
  const { assets, updateAssets } = useElectronics(onPersistenceError)

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch (error) {
      console.error('Preferensi tema tidak dapat disimpan:', error)
    }
  }, [theme])

  useEffect(() => {
    if (toastTimeout.current) clearTimeout(toastTimeout.current)
    if (toast) toastTimeout.current = setTimeout(() => setToast(null), 3400)
    return () => {
      if (toastTimeout.current) clearTimeout(toastTimeout.current)
    }
  }, [toast])

  useEffect(() => {
    if (!dialog && !lightboxAttachment) return
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (lightboxAttachment) setLightboxAttachment(null)
        else setDialog(null)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => {
      document.body.style.overflow = previousOverflow
      window.removeEventListener('keydown', onKeyDown)
    }
  }, [dialog, lightboxAttachment])

  useEffect(() => {
    const onShortcut = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        document.querySelector<HTMLInputElement>('#asset-search')?.focus()
      }
      if (event.key === 'Escape') setMobileNavOpen(false)
    }
    window.addEventListener('keydown', onShortcut)
    return () => window.removeEventListener('keydown', onShortcut)
  }, [])

  const currentAsset = dialog && dialog.type !== 'add'
    ? assets.find((asset) => asset.id === dialog.assetId) ?? null
    : null

  const metrics = useMemo(() => {
    const result = { total: assets.length, value: 0, active: 0, expiring: 0, expired: 0 }
    assets.forEach((asset) => {
      result.value += Number(asset.purchase_price) || 0
      result[warrantyStatus(asset).key] += 1
    })
    return result
  }, [assets])

  const expiringAssets = useMemo(
    () => assets
      .filter((asset) => warrantyStatus(asset).key === 'expiring')
      .sort((a, b) => dayDifference(a.warranty_expiry_date) - dayDifference(b.warranty_expiry_date)),
    [assets],
  )

  const visibleAssets = useMemo(() => {
    const query = search.trim().toLocaleLowerCase('id-ID')
    const result = assets.filter((asset) => {
      const searchable = [
        asset.name,
        asset.brand,
        asset.model_number,
        asset.serial_number,
      ].filter(Boolean).join(' ').toLocaleLowerCase('id-ID')
      return (!query || searchable.includes(query))
        && (categoryFilter === 'all' || asset.category === categoryFilter)
        && (statusFilter === 'all' || warrantyStatus(asset).key === statusFilter)
        && (view !== 'warranty' || warrantyStatus(asset).key === 'expiring')
        && (view !== 'services' || asset.services.length > 0)
    })
    result.sort((a, b) => sortNewest
      ? b.created_at.localeCompare(a.created_at)
      : dayDifference(a.warranty_expiry_date) - dayDifference(b.warranty_expiry_date))
    return result
  }, [assets, categoryFilter, search, sortNewest, statusFilter, view])

  function openAddForm() {
    setDraftFiles([])
    setDialog({ type: 'add' })
  }

  function openDetail(assetId: string) {
    setDialog({ type: 'detail', assetId })
  }

  function changeView(nextView: View) {
    setView(nextView)
    setMobileNavOpen(false)
  }

  function submitAsset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const values = valuesFromForm(form)
    const asset: Asset = {
      id: makeId('asset'),
      ...values,
      brand: values.brand || null,
      model_number: values.model_number || null,
      serial_number: values.serial_number || null,
      purchase_price: values.purchase_price ? Number(values.purchase_price) : null,
      warranty_duration_months: Number(values.warranty_duration_months),
      warranty_expiry_date: addMonths(values.purchase_date, Number(values.warranty_duration_months)),
      store_name: values.store_name || null,
      location: values.location || null,
      notes: values.notes || null,
      created_at: dateOffset(0),
      attachments: draftFiles.map(({ id, file_type, name, mime_type, url }) => ({
        id,
        file_type,
        name,
        mime_type,
        url,
        uploaded_at: dateOffset(0),
      })),
      services: [],
    }
    updateAssets([asset, ...assets])
    setDialog(null)
    notify(`${asset.name} berhasil ditambahkan.`)
  }

  function submitEdit(event: FormEvent<HTMLFormElement>, asset: Asset) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const values = valuesFromForm(form)
    updateAssets(assets.map((item) => item.id === asset.id
      ? {
          ...item,
          ...values,
          brand: values.brand || null,
          model_number: values.model_number || null,
          serial_number: values.serial_number || null,
          purchase_price: values.purchase_price ? Number(values.purchase_price) : null,
          warranty_duration_months: Number(values.warranty_duration_months),
          warranty_expiry_date: addMonths(values.purchase_date, Number(values.warranty_duration_months)),
          store_name: values.store_name || null,
          location: values.location || null,
          notes: values.notes || null,
        }
      : item))
    setDialog(null)
    notify('Informasi barang berhasil diperbarui.')
  }

  function deleteAsset(asset: Asset) {
    if (!window.confirm(`Hapus ${asset.name} beserta seluruh lampiran dan riwayat servis?`)) return
    updateAssets(assets.filter((item) => item.id !== asset.id))
    setDialog(null)
    notify('Barang dan seluruh datanya telah dihapus.')
  }

  function submitService(event: FormEvent<HTMLFormElement>, asset: Asset) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const service: ServiceLog = {
      id: makeId('service'),
      service_date: String(data.get('service_date')),
      description: String(data.get('description')).trim(),
      cost: data.get('cost') ? Number(data.get('cost')) : null,
      service_center: String(data.get('service_center')).trim() || null,
    }
    updateAssets(assets.map((item) => item.id === asset.id
      ? { ...item, services: [...item.services, service] }
      : item))
    form.reset()
    notify('Riwayat servis berhasil ditambahkan.')
  }

  async function handleFiles(type: AttachmentType, files: FileList | File[]) {
    const accepted = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
    for (const file of Array.from(files)) {
      if (!accepted.includes(file.type)) {
        notify('Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.', true)
        continue
      }
      if (file.size > MAX_FILE_SIZE) {
        notify(`${file.name} melebihi batas maksimal 5 MB.`, true)
        continue
      }
      try {
        const payload = file.type.startsWith('image/') ? await compressImage(file) : file
        const url = await readFile(payload)
        setDraftFiles((existing) => [...existing, {
          id: makeId('attachment'),
          file_type: type,
          name: file.name,
          mime_type: payload.type || file.type,
          url,
        }])
      } catch (error) {
        console.error(`Gagal memproses file ${file.name}:`, error)
        notify(`${file.name} tidak dapat diproses.`, true)
      }
    }
  }

  function removeAttachment(asset: Asset, attachment: Attachment) {
    if (!window.confirm(`Hapus lampiran "${attachment.name}"?`)) return
    updateAssets(assets.map((item) => item.id === asset.id
      ? { ...item, attachments: item.attachments.filter((file) => file.id !== attachment.id) }
      : item))
    notify('Lampiran berhasil dihapus.')
  }

  const title = view === 'services'
    ? 'Riwayat servis'
    : view === 'warranty'
      ? 'Garansi hampir habis'
      : 'Dashboard'
  const heading = view === 'services'
    ? 'Aset dengan riwayat servis'
    : view === 'warranty'
      ? 'Segera berakhir'
      : 'Semua aset elektronik'
  const subtitle = view === 'services'
    ? 'Barang dengan catatan perbaikan atau klaim.'
    : view === 'warranty'
      ? 'Barang dengan sisa masa garansi 30 hari atau kurang.'
      : 'Cari dan kelola seluruh aset serta masa garansinya di sini.'
  const today = new Date()
  const greeting = today.getHours() < 11
    ? 'Selamat pagi'
    : today.getHours() < 15
      ? 'Selamat siang'
      : today.getHours() < 18
        ? 'Selamat sore'
        : 'Selamat malam'
  const userDate = new Intl.DateTimeFormat('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(today)

  return (
    <div className="app-shell" data-theme={theme}>
      <AppSidebar
        view={view}
        expiringCount={metrics.expiring}
        mobileNavOpen={mobileNavOpen}
        onViewChange={setView}
        onCloseMobileNav={() => setMobileNavOpen(false)}
      />
      <main className="main-content">
        <AppTopbar
          title={title}
          search={search}
          theme={theme}
          onSearchChange={setSearch}
          onToggleTheme={() => setTheme((current) => current === 'dark' ? 'light' : 'dark')}
          onAddAsset={openAddForm}
          onOpenMobileNav={() => setMobileNavOpen(true)}
        />

        <div className="content">
          <section className="welcome">
            <div>
              <p className="eyebrow">{userDate}</p>
              <h2>{greeting}, Ayu <span aria-hidden="true">✦</span></h2>
              <p>Ini ringkasan aset dan perlindungan garansi Anda.</p>
            </div>
            <div className="date-chip"><CalendarDays size={14} />{formatDate(dateOffset(0), { day: 'numeric', month: 'long', year: 'numeric' })}</div>
          </section>

          <section className="metrics" aria-label="Ringkasan aset">
            <MetricCard label="Total Aset" value={metrics.total.toString()} note="barang tersimpan" icon={Package} />
            <MetricCard label="Total Nilai Pembelian" value={formatMoney(metrics.value)} note="akumulasi harga pembelian" icon={Wallet} />
            <MetricCard label="Garansi Aktif" value={metrics.active.toString()} note="lebih dari 30 hari tersisa" icon={ShieldCheck} />
            <MetricCard label="Hampir Habis" value={metrics.expiring.toString()} note="garansi ≤ 30 hari" icon={Timer} />
          </section>

          {view !== 'services' && (
            <section className="notice">
              <span className="notice-icon"><BellRing size={17} /></span>
              <div className="notice-copy">
                <strong>{expiringAssets.length ? `${expiringAssets.length} garansi akan segera berakhir` : 'Semua garansi dalam kondisi baik'}</strong>
                <span>
                  {expiringAssets.length
                    ? `${expiringAssets[0].name} berakhir dalam ${warrantyStatus(expiringAssets[0]).days} hari. Pastikan bukti pembelian Anda tersimpan.`
                    : 'Belum ada barang dengan masa garansi yang akan habis dalam 30 hari.'}
                </span>
              </div>
              <button className="text-link notice-link" type="button" onClick={() => changeView('warranty')}>
                Lihat semua <ArrowRight size={14} />
              </button>
            </section>
          )}

          <ElectronicsList
            view={view}
            heading={heading}
            subtitle={subtitle}
            assets={visibleAssets}
            totalAssets={assets.length}
            search={search}
            categoryFilter={categoryFilter}
            statusFilter={statusFilter}
            sortNewest={sortNewest}
            onSearchChange={setSearch}
            onCategoryChange={setCategoryFilter}
            onStatusChange={setStatusFilter}
            onSortChange={() => setSortNewest((current) => !current)}
            onOpenAsset={(asset) => openDetail(asset.id)}
          />
        </div>
      </main>

      {dialog?.type === 'add' && (
        <Modal title="Tambah barang baru" subtitle="Catat aset dan simpan bukti pembelian Anda." onClose={() => setDialog(null)}>
          <AssetForm
            onSubmit={submitAsset}
            files={draftFiles}
            onFiles={handleFiles}
            onRemoveFile={(id) => setDraftFiles((existing) => existing.filter((file) => file.id !== id))}
            onCancel={() => setDialog(null)}
          />
        </Modal>
      )}
      {dialog?.type === 'edit' && currentAsset && (
        <Modal title="Edit barang" subtitle="Perbarui informasi aset elektronik." onClose={() => setDialog(null)}>
          <AssetForm
            key={currentAsset.id}
            asset={currentAsset}
            onSubmit={(event) => submitEdit(event, currentAsset)}
            onCancel={() => setDialog(null)}
          />
        </Modal>
      )}
      {dialog?.type === 'detail' && currentAsset && (
        <ElectronicDetail
          asset={currentAsset}
          onClose={() => setDialog(null)}
          onEdit={() => setDialog({ type: 'edit', assetId: currentAsset.id })}
          onDelete={() => deleteAsset(currentAsset)}
          onOpenAttachment={(attachment) => {
            setLightboxScale(1)
            setLightboxAttachment(attachment)
          }}
          onRemoveAttachment={(attachment) => removeAttachment(currentAsset, attachment)}
          onAddService={(event) => submitService(event, currentAsset)}
        />
      )}
      {lightboxAttachment && (
        <Lightbox
          attachment={lightboxAttachment}
          scale={lightboxScale}
          onZoom={(amount) => setLightboxScale((current) => Math.max(0.5, Math.min(3, current + amount)))}
          onClose={() => setLightboxAttachment(null)}
        />
      )}
      {toast && (
        <div className={`toast${toast.error ? ' error' : ''}`} role={toast.error ? 'alert' : 'status'}>
          {toast.error ? <CircleAlert size={16} /> : <CircleCheck size={16} />}
          <span>{toast.message}</span>
        </div>
      )}
    </div>
  )
}

import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from 'react'
import {
  ArrowRight,
  BellRing,
  CalendarDays,
  CircleAlert,
  CircleCheck,
  Loader2,
  Package,
  RefreshCw,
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
import { getApiErrorMessage } from '../lib/api'
import { electronicsApi } from '../lib/electronics-api'
import {
  compressImage,
  dateOffset,
  dayDifference,
  formatDate,
  formatMoney,
  makeId,
  MAX_FILE_SIZE,
  THEME_STORAGE_KEY,
  valuesFromForm,
  warrantyStatus,
} from '../lib/electronics'
import { assetFormSchema, serviceFormSchema } from '../lib/schemas'
import { ElectronicDetail } from './ElectronicDetail'
import { ElectronicsList } from './ElectronicsList'
import { ServicesView } from './ServicesView'
import { WarrantyView } from './WarrantyView'
import type {
  Asset,
  Attachment,
  AttachmentType,
  DraftAttachment,
  ServiceLog,
  View,
  WarrantyState,
} from '../types/electronics'

const ACCEPTED_FILE_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'application/pdf',
])

type DialogState =
  | { type: 'add' }
  | { type: 'edit'; assetId: string }
  | { type: 'detail'; assetId: string }
  | null

function parseDetailRouteId(pathname: string): string | null {
  const match = /^\/electronics\/([a-f0-9]{24})\/?$/i.exec(pathname)
  return match ? match[1] : null
}

function syncDetailUrl(assetId: string | null) {
  const targetPath = assetId ? `/electronics/${assetId}` : '/'
  if (window.location.pathname !== targetPath) {
    window.history.replaceState(null, '', targetPath)
  }
}

interface DashboardUser {
  id: string
  name: string
  email: string
}

interface DashboardProps {
  user: DashboardUser
  onSignOut: () => Promise<void>
}

export function Dashboard({ user, onSignOut }: DashboardProps) {
  const [view, setView] = useState<View>('dashboard')
  const [search, setSearch] = useState('')
  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')
  const [sortNewest, setSortNewest] = useState(true)
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_STORAGE_KEY) === 'dark' ? 'dark' : 'light'
    } catch {
      return 'light'
    }
  })
  const [dialog, setDialog] = useState<DialogState>(() => {
    const routeId = parseDetailRouteId(window.location.pathname)
    return routeId ? { type: 'detail', assetId: routeId } : null
  })
  const [lightboxAttachment, setLightboxAttachment] = useState<Attachment | null>(null)
  const [lightboxScale, setLightboxScale] = useState(1)
  const [draftFiles, setDraftFiles] = useState<DraftAttachment[]>([])
  const [toast, setToast] = useState<{ message: string; error?: boolean } | null>(null)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)
  const toastTimeout = useRef<ReturnType<typeof setTimeout> | null>(null)
  const draftUrlsRef = useRef<string[]>([])

  const notify = useCallback((message: string, error = false) => {
    setToast({ message, error })
  }, [])

  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(search), 250)
    return () => clearTimeout(timer)
  }, [search])

  const effectiveStatus: WarrantyState | undefined = view === 'warranty'
    ? 'expiring'
    : statusFilter !== 'all'
      ? (statusFilter as WarrantyState)
      : undefined

  const {
    assets,
    allAssets,
    expiringAssets,
    summary,
    isLoading,
    error,
    refetch,
    createAsset,
    updateAsset,
    deleteAsset,
    uploadAttachments,
    removeAttachment,
    addService,
    removeService,
    isMutating,
  } = useElectronics({
    search: debouncedSearch,
    category: categoryFilter,
    status: effectiveStatus,
  })

  const revokeDraftUrls = useCallback((files: DraftAttachment[]) => {
    files.forEach((file) => URL.revokeObjectURL(file.url))
    const removed = new Set(files.map((file) => file.url))
    draftUrlsRef.current = draftUrlsRef.current.filter((url) => !removed.has(url))
  }, [])

  useEffect(() => {
    return () => {
      draftUrlsRef.current.forEach((url) => URL.revokeObjectURL(url))
      draftUrlsRef.current = []
    }
  }, [])

  useEffect(() => {
    try {
      localStorage.setItem(THEME_STORAGE_KEY, theme)
    } catch {
      // Ignore storage errors (e.g. private browsing restrictions).
    }
  }, [theme])

  useEffect(() => {
    if (toastTimeout.current) clearTimeout(toastTimeout.current)
    if (toast) toastTimeout.current = setTimeout(() => setToast(null), 3800)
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

  const dialogAssetId = dialog && dialog.type !== 'add' ? dialog.assetId : null
  const [deepLinkAsset, setDeepLinkAsset] = useState<Asset | null>(null)
  const localCurrentAsset = useMemo(() => {
    if (!dialogAssetId) return null
    return (
      allAssets.find((asset) => asset.id === dialogAssetId)
      ?? assets.find((asset) => asset.id === dialogAssetId)
      ?? expiringAssets.find((asset) => asset.id === dialogAssetId)
      ?? null
    )
  }, [allAssets, assets, dialogAssetId, expiringAssets])

  const currentAsset = localCurrentAsset
    ?? (deepLinkAsset?.id === dialogAssetId ? deepLinkAsset : null)

  useEffect(() => {
    if (dialog?.type === 'detail' || dialog?.type === 'edit') {
      syncDetailUrl(dialog.assetId)
    } else if (parseDetailRouteId(window.location.pathname)) {
      syncDetailUrl(null)
    }
  }, [dialog])

  useEffect(() => {
    if (!dialogAssetId || localCurrentAsset) return
    let cancelled = false
    electronicsApi.getById(dialogAssetId)
      .then((asset) => {
        if (!cancelled) setDeepLinkAsset(asset)
      })
      .catch(() => {
        if (cancelled) return
        notify('Barang tidak ditemukan atau Anda tidak memiliki akses.', true)
        syncDetailUrl(null)
        setDialog(null)
      })
    return () => {
      cancelled = true
    }
  }, [dialogAssetId, localCurrentAsset, notify])

  const sortedExpiring = useMemo(
    () => [...expiringAssets].sort(
      (a, b) => dayDifference(a.warranty_expiry_date) - dayDifference(b.warranty_expiry_date),
    ),
    [expiringAssets],
  )

  const visibleAssets = useMemo(() => {
    const list = view === 'services'
      ? assets.filter((asset) => asset.services.length > 0)
      : [...assets]
    list.sort((a, b) => sortNewest
      ? b.created_at.localeCompare(a.created_at)
      : dayDifference(a.warranty_expiry_date) - dayDifference(b.warranty_expiry_date))
    return list
  }, [assets, sortNewest, view])

  const metrics = {
    total: summary?.totalAssets ?? 0,
    value: summary?.totalValue ?? 0,
    active: summary?.activeWarranties ?? 0,
    expiring: summary?.expiringWarranties ?? 0,
  }

  function closeDialog() {
    if (dialog?.type === 'add' && draftFiles.length) {
      revokeDraftUrls(draftFiles)
      setDraftFiles([])
    }
    setDialog(null)
  }

  function openAddForm() {
    if (draftFiles.length) revokeDraftUrls(draftFiles)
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

  async function prepareFile(file: File): Promise<File | null> {
    if (!ACCEPTED_FILE_TYPES.has(file.type)) {
      notify('Format file tidak didukung. Gunakan JPG, PNG, WebP, atau PDF.', true)
      return null
    }
    if (file.size > MAX_FILE_SIZE) {
      notify(`${file.name} melebihi batas maksimal 5 MB.`, true)
      return null
    }
    if (!file.type.startsWith('image/')) return file
    const compressed = await compressImage(file)
    return new File([compressed], file.name, {
      type: compressed.type || file.type,
      lastModified: Date.now(),
    })
  }

  async function handleDraftFiles(type: AttachmentType, files: FileList | File[]) {
    for (const file of Array.from(files)) {
      try {
        const prepared = await prepareFile(file)
        if (!prepared) continue
        const previewUrl = URL.createObjectURL(prepared)
        draftUrlsRef.current.push(previewUrl)
        setDraftFiles((existing) => [...existing, {
          id: makeId('draft'),
          file_type: type,
          name: file.name,
          mime_type: prepared.type || file.type,
          url: previewUrl,
          file: prepared,
        }])
      } catch (err) {
        notify(`${file.name} tidak dapat diproses: ${getApiErrorMessage(err)}`, true)
      }
    }
  }

  function removeDraftFile(id: string) {
    setDraftFiles((existing) => {
      const target = existing.find((item) => item.id === id)
      if (target) revokeDraftUrls([target])
      return existing.filter((item) => item.id !== id)
    })
  }

  async function submitAsset(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const parsed = assetFormSchema.safeParse(valuesFromForm(form))
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Data barang tidak valid.', true)
      return
    }

    try {
      const created = await createAsset(parsed.data)
      if (draftFiles.length > 0) {
        const grouped = new Map<AttachmentType, File[]>()
        draftFiles.forEach((draft) => {
          const bucket = grouped.get(draft.file_type) ?? []
          bucket.push(draft.file)
          grouped.set(draft.file_type, bucket)
        })
        const failedTypes: string[] = []
        for (const [fileType, fileList] of grouped.entries()) {
          try {
            await uploadAttachments({ id: created.id, type: fileType, files: fileList })
          } catch {
            failedTypes.push(fileType)
          }
        }
        revokeDraftUrls(draftFiles)
        setDraftFiles([])
        if (failedTypes.length) {
          notify(`${created.name} disimpan, namun sebagian lampiran gagal diunggah. Anda dapat mengunggah ulang dari detail barang.`, true)
          setDialog({ type: 'detail', assetId: created.id })
          return
        }
      }
      setDialog(null)
      notify(`${created.name} berhasil ditambahkan.`)
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  const syncDeepLink = useCallback((updated: Asset) => {
    setDeepLinkAsset((current) => (current?.id === updated.id ? updated : current))
  }, [])

  async function submitEdit(event: FormEvent<HTMLFormElement>, asset: Asset) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const parsed = assetFormSchema.safeParse(valuesFromForm(form))
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Data barang tidak valid.', true)
      return
    }

    try {
      const updated = await updateAsset({ id: asset.id, values: parsed.data })
      syncDeepLink(updated)
      setDialog({ type: 'detail', assetId: asset.id })
      notify('Informasi barang berhasil diperbarui.')
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function handleDeleteAsset(asset: Asset) {
    if (!window.confirm(`Hapus ${asset.name} beserta seluruh lampiran dan riwayat servis?`)) return
    try {
      await deleteAsset(asset.id)
      setDeepLinkAsset((current) => (current?.id === asset.id ? null : current))
      setDialog(null)
      notify('Barang dan seluruh datanya telah dihapus.')
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function handleUploadAttachments(asset: Asset, type: AttachmentType, files: FileList | File[]) {
    const preparedFiles: File[] = []
    for (const file of Array.from(files)) {
      try {
        const prepared = await prepareFile(file)
        if (prepared) preparedFiles.push(prepared)
      } catch (err) {
        notify(`${file.name} tidak dapat diproses: ${getApiErrorMessage(err)}`, true)
      }
    }
    if (!preparedFiles.length) return
    try {
      const updated = await uploadAttachments({ id: asset.id, type, files: preparedFiles })
      syncDeepLink(updated)
      notify(`${preparedFiles.length} lampiran berhasil diunggah.`)
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function handleRemoveAttachment(asset: Asset, attachment: Attachment) {
    if (!window.confirm(`Hapus lampiran "${attachment.name}"?`)) return
    try {
      const updated = await removeAttachment({ assetId: asset.id, attachmentId: attachment.id })
      syncDeepLink(updated)
      notify('Lampiran berhasil dihapus.')
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function submitService(event: FormEvent<HTMLFormElement>, asset: Asset) {
    event.preventDefault()
    const form = event.currentTarget
    if (!form.reportValidity()) return
    const data = new FormData(form)
    const parsed = serviceFormSchema.safeParse({
      service_date: String(data.get('service_date') ?? ''),
      description: String(data.get('description') ?? ''),
      cost: String(data.get('cost') ?? ''),
      service_center: String(data.get('service_center') ?? ''),
    })
    if (!parsed.success) {
      notify(parsed.error.issues[0]?.message ?? 'Data riwayat servis tidak valid.', true)
      return
    }
    try {
      const updated = await addService({
        assetId: asset.id,
        service: {
          service_date: parsed.data.service_date,
          description: parsed.data.description,
          cost: parsed.data.cost !== '' ? Number(parsed.data.cost) : null,
          service_center: parsed.data.service_center || null,
        },
      })
      syncDeepLink(updated)
      form.reset()
      notify('Riwayat servis berhasil ditambahkan.')
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function handleRemoveService(asset: Asset, service: ServiceLog) {
    if (!window.confirm('Hapus catatan riwayat servis ini?')) return
    try {
      const updated = await removeService({ assetId: asset.id, serviceId: service.id })
      syncDeepLink(updated)
      notify('Riwayat servis berhasil dihapus.')
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
  }

  async function handleSignOut() {
    try {
      await onSignOut()
    } catch (err) {
      notify(getApiErrorMessage(err), true)
    }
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
  const firstName = user.name.trim().split(/\s+/)[0] || user.name

  return (
    <div className="app-shell" data-theme={theme}>
      <AppSidebar
        view={view}
        expiringCount={metrics.expiring}
        mobileNavOpen={mobileNavOpen}
        userName={user.name}
        userEmail={user.email}
        onViewChange={setView}
        onCloseMobileNav={() => setMobileNavOpen(false)}
        onSignOut={handleSignOut}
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
          {error && (
            <section className="error-banner" role="alert">
              <CircleAlert size={16} />
              <span>{getApiErrorMessage(error)}</span>
              <button className="button button-secondary" type="button" onClick={() => void refetch()}>
                <RefreshCw size={14} />
                Coba lagi
              </button>
            </section>
          )}

          {view === 'warranty' ? (
            isLoading ? (
              <div className="loading-state" role="status" aria-live="polite">
                <Loader2 size={20} className="spin" />
                <span>Memuat jadwal garansi dari server...</span>
              </div>
            ) : (
              <WarrantyView
                assets={allAssets}
                search={search}
                onSearchChange={setSearch}
                onOpenAsset={(asset) => openDetail(asset.id)}
              />
            )
          ) : view === 'services' ? (
            isLoading ? (
              <div className="loading-state" role="status" aria-live="polite">
                <Loader2 size={20} className="spin" />
                <span>Memuat riwayat servis dari server...</span>
              </div>
            ) : (
              <ServicesView
                assets={allAssets}
                search={search}
                isBusy={isMutating}
                onSearchChange={setSearch}
                onOpenAsset={(asset) => openDetail(asset.id)}
                onRemoveService={handleRemoveService}
              />
            )
          ) : (
            <>
              <section className="welcome">
                <div>
                  <p className="eyebrow">{userDate}</p>
                  <h2>{greeting}, {firstName} <span aria-hidden="true">✦</span></h2>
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

              <section className="notice">
                <span className="notice-icon"><BellRing size={17} /></span>
                <div className="notice-copy">
                  <strong>{sortedExpiring.length ? `${sortedExpiring.length} garansi akan segera berakhir` : 'Semua garansi dalam kondisi baik'}</strong>
                  <span>
                    {sortedExpiring.length
                      ? `${sortedExpiring[0].name} berakhir dalam ${warrantyStatus(sortedExpiring[0]).days} hari. Pastikan bukti pembelian Anda tersimpan.`
                      : 'Belum ada barang dengan masa garansi yang akan habis dalam 30 hari.'}
                  </span>
                </div>
                <button className="text-link notice-link" type="button" onClick={() => changeView('warranty')}>
                  Lihat semua <ArrowRight size={14} />
                </button>
              </section>

              {isLoading ? (
                <div className="loading-state" role="status" aria-live="polite">
                  <Loader2 size={20} className="spin" />
                  <span>Memuat data aset dari server...</span>
                </div>
              ) : (
                <ElectronicsList
                  view={view}
                  heading={heading}
                  subtitle={subtitle}
                  assets={visibleAssets}
                  totalAssets={metrics.total}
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
              )}
            </>
          )}
        </div>
      </main>

      {dialog?.type === 'add' && (
        <Modal title="Tambah barang baru" subtitle="Catat aset dan simpan bukti pembelian Anda." onClose={closeDialog}>
          <AssetForm
            onSubmit={submitAsset}
            files={draftFiles}
            isSubmitting={isMutating}
            onFiles={handleDraftFiles}
            onRemoveFile={removeDraftFile}
            onNotify={notify}
            onCancel={closeDialog}
          />
        </Modal>
      )}
      {dialog?.type === 'edit' && currentAsset && (
        <Modal title="Edit barang" subtitle="Perbarui informasi aset elektronik." onClose={closeDialog}>
          <AssetForm
            key={currentAsset.id}
            asset={currentAsset}
            isSubmitting={isMutating}
            onSubmit={(event) => submitEdit(event, currentAsset)}
            onNotify={notify}
            onCancel={() => setDialog({ type: 'detail', assetId: currentAsset.id })}
          />
        </Modal>
      )}
      {dialog?.type === 'detail' && currentAsset && (
        <ElectronicDetail
          asset={currentAsset}
          isBusy={isMutating}
          onClose={closeDialog}
          onEdit={() => setDialog({ type: 'edit', assetId: currentAsset.id })}
          onDelete={() => handleDeleteAsset(currentAsset)}
          onOpenAttachment={(attachment) => {
            setLightboxScale(1)
            setLightboxAttachment(attachment)
          }}
          onUploadAttachments={(type, files) => handleUploadAttachments(currentAsset, type, files)}
          onRemoveAttachment={(attachment) => handleRemoveAttachment(currentAsset, attachment)}
          onAddService={(event) => submitService(event, currentAsset)}
          onRemoveService={(service) => handleRemoveService(currentAsset, service)}
          onNotify={notify}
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

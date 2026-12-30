import { useState, type FormEvent, type ReactNode } from "react";
import {
  Download,
  FileCheck2,
  FileText,
  FileUp,
  Image as ImageIcon,
  Pencil,
  Plus,
  ScanText,
  Trash2,
  Wrench,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { Field } from "./AssetForm";
import { ClaimPackButton } from "./ClaimPackButton";
import { QRCodeLabel } from "./QRCodeLabel";
import { ServiceCenterButton } from "./ServiceCenterButton";
import {
  attachmentLabels,
  categoryArt,
  categoryIcons,
  dateOffset,
  formatDate,
  formatMoney,
  isImageAttachment,
  warrantyStatus,
  withDownloadParam,
} from "../../lib/electronics";
import type {
  Asset,
  Attachment,
  AttachmentType,
  DetailTab,
  ServiceLog,
  WarrantyState,
} from "../../types/electronics";

export function Modal({
  title,
  subtitle,
  wide = false,
  onClose,
  children,
}: {
  title: string;
  subtitle: string;
  wide?: boolean;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="modal-backdrop"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        className={`modal${wide ? " wide" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-label={title}
      >
        <header className="modal-header">
          <div>
            <h2>{title}</h2>
            <p>{subtitle}</p>
          </div>
          <button
            className="icon-button"
            type="button"
            aria-label="Tutup dialog"
            onClick={onClose}
          >
            <X size={16} />
          </button>
        </header>
        {children}
      </section>
    </div>
  );
}

export function AssetDetailContent({
  asset,
  tab,
  onTabChange,
  filter,
  onFilterChange,
  onOpenAttachment,
  onUploadAttachments,
  onRemoveAttachment,
  onAddService,
  onRemoveService,
  onEdit,
  onDelete,
  onNotify,
  isBusy = false,
}: {
  asset: Asset;
  tab: DetailTab;
  onTabChange: (tab: DetailTab) => void;
  filter: string;
  onFilterChange: (filter: string) => void;
  onOpenAttachment: (attachment: Attachment) => void;
  onUploadAttachments: (type: AttachmentType, files: FileList | File[]) => void;
  onRemoveAttachment: (attachment: Attachment) => void;
  onAddService: (event: FormEvent<HTMLFormElement>) => void;
  onRemoveService: (service: ServiceLog) => void;
  onEdit: () => void;
  onDelete: () => void;
  onNotify: (message: string, error?: boolean) => void;
  isBusy?: boolean;
}) {
  const [uploadType, setUploadType] = useState<AttachmentType>("receipt");
  const status = warrantyStatus(asset);
  const Icon = categoryIcons[asset.category];
  const art = categoryArt[asset.category];
  const productPhoto = asset.attachments.find(
    (attachment) =>
      attachment.file_type === "product_photo" && isImageAttachment(attachment),
  );
  const filteredAttachments =
    filter === "all"
      ? asset.attachments
      : asset.attachments.filter(
          (attachment) => attachment.file_type === filter,
        );
  const services = [...asset.services].sort((a, b) =>
    b.service_date.localeCompare(a.service_date),
  );

  return (
    <>
      <div className="modal-body detail-body">
        <div className="detail-hero">
          <span
            className={`detail-art${productPhoto ? " has-image" : ""}`}
            style={{
              backgroundColor: art.background,
              color: art.color,
              ...(productPhoto
                ? { backgroundImage: `url("${productPhoto.url}")` }
                : {}),
            }}
          >
            {!productPhoto && <Icon size={30} />}
          </span>
          <div className="detail-hero-copy">
            <h3>{asset.name}</h3>
            <p>
              {[asset.brand, asset.model_number].filter(Boolean).join(" · ") ||
                asset.category}
            </p>
            <div className="detail-hero-meta">
              <StatusBadge status={status.key}>{status.label}</StatusBadge>
              <span>
                {status.days >= 0
                  ? `${status.days} hari tersisa`
                  : `Berakhir ${formatDate(asset.warranty_expiry_date)}`}
              </span>
            </div>
          </div>
        </div>
        <div className="detail-columns">
          <section className="detail-panel">
            <h4>
              <ScanText size={15} />
              Informasi barang
            </h4>
            <div className="metadata">
              <Meta label="Kategori" value={asset.category} />
              <Meta label="Merek" value={asset.brand || "—"} />
              <Meta label="Nomor model" value={asset.model_number || "—"} />
              <Meta
                label="Nomor seri (SN)"
                value={asset.serial_number || "—"}
              />
              <Meta
                label="Tanggal pembelian"
                value={formatDate(asset.purchase_date)}
              />
              <Meta
                label="Harga pembelian"
                value={
                  asset.purchase_price ? formatMoney(asset.purchase_price) : "—"
                }
              />
              <Meta
                label="Durasi garansi"
                value={`${asset.warranty_duration_months} bulan`}
              />
              <Meta
                label="Garansi berakhir"
                value={formatDate(asset.warranty_expiry_date)}
              />
              <Meta label="Toko / e-commerce" value={asset.store_name || "—"} />
              <Meta label="Lokasi " value={asset.location || "—"} />
              <Meta
                label="Catatan"
                value={asset.notes || "Tidak ada catatan."}
                full
              />
              <Meta
                label="Dicatat pada"
                value={formatDate(asset.created_at || asset.purchase_date)}
                full
              />
            </div>
            <ServiceCenterButton brand={asset.brand} />
            <QRCodeLabel asset={asset} />
          </section>
          <section className="detail-panel">
            <h4>
              <FileCheck2 size={15} />
              Dokumen & aktivitas
            </h4>
            <div
              className="detail-tabs"
              role="tablist"
              aria-label="Dokumen dan aktivitas"
            >
              <button
                type="button"
                role="tab"
                aria-selected={tab === "attachments"}
                className={`tab-button${tab === "attachments" ? " active" : ""}`}
                onClick={() => onTabChange("attachments")}
              >
                Lampiran{" "}
                <span className="tab-count">{asset.attachments.length}</span>
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "services"}
                className={`tab-button${tab === "services" ? " active" : ""}`}
                onClick={() => onTabChange("services")}
              >
                Riwayat servis{" "}
                <span className="tab-count">{asset.services.length}</span>
              </button>
            </div>
            {tab === "attachments" ? (
              <>
                <div className="detail-upload-bar">
                  <select
                    className="filter-select"
                    aria-label="Jenis lampiran baru"
                    value={uploadType}
                    onChange={(event) => setUploadType(event.target.value as AttachmentType)}
                    disabled={isBusy}
                  >
                    {Object.entries(attachmentLabels).map(([type, label]) => (
                      <option key={type} value={type}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <label className={`button button-secondary upload-trigger${isBusy ? " disabled" : ""}`}>
                    <FileUp size={14} />
                    <span>Tambah lampiran</span>
                    <input
                      type="file"
                      multiple
                      disabled={isBusy}
                      accept="image/jpeg,image/png,image/webp,application/pdf"
                      onChange={(event) => {
                        if (event.target.files?.length) {
                          onUploadAttachments(uploadType, event.target.files);
                        }
                        event.target.value = "";
                      }}
                    />
                  </label>
                </div>
                <div className="attachment-filter">
                  <select
                    className="filter-select"
                    aria-label="Filter jenis lampiran"
                    value={filter}
                    onChange={(event) => onFilterChange(event.target.value)}
                  >
                    <option value="all">Semua lampiran</option>
                    {Object.entries(attachmentLabels).map(([type, label]) => (
                      <option key={type} value={type}>
                        {label}
                      </option>
                    ))}
                  </select>
                  <span>Klik untuk memperbesar</span>
                </div>
                <div className="attachment-grid">
                  {filteredAttachments.length ? (
                    filteredAttachments.map((attachment) => (
                      <div className="attachment-wrap" key={attachment.id}>
                        <button
                          className="attachment"
                          type="button"
                          onClick={() => onOpenAttachment(attachment)}
                          aria-label={`Buka ${attachment.name}`}
                        >
                          <span className="attachment-image">
                            {isImageAttachment(attachment) ? (
                              <img src={attachment.url ?? ""} alt={attachment.name} />
                            ) : attachment.mime_type === "application/pdf" ? (
                              <FileText size={24} />
                            ) : (
                              <ImageIcon size={24} />
                            )}
                          </span>
                          <span className="attachment-info">
                            <FileText size={12} />
                            <span>{attachment.name}</span>
                          </span>
                        </button>
                        <button
                          className="remove-attachment"
                          type="button"
                          disabled={isBusy}
                          aria-label={`Hapus lampiran ${attachment.name}`}
                          onClick={() => onRemoveAttachment(attachment)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    ))
                  ) : (
                    <div className="attach-empty">
                      Belum ada lampiran untuk kategori ini.
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <div className="service-list">
                  {services.length ? (
                    services.map((service) => (
                      <article className="service-entry" key={service.id}>
                        <span className="service-icon">
                          <Wrench size={15} />
                        </span>
                        <div className="service-entry-copy">
                          <h5>{service.service_center || "Pusat servis"}</h5>
                          <p>{service.description}</p>
                          {service.cost !== null && (
                            <p className="service-cost">
                              {formatMoney(service.cost)}
                            </p>
                          )}
                        </div>
                        <div className="service-meta">
                          <span className="service-date">
                            {formatDate(service.service_date)}
                          </span>
                          <button
                            className="remove-service"
                            type="button"
                            disabled={isBusy}
                            aria-label={`Hapus riwayat servis ${service.description}`}
                            title="Hapus riwayat"
                            onClick={() => onRemoveService(service)}
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      </article>
                    ))
                  ) : (
                    <div className="attach-empty">
                      Belum ada riwayat servis. Tambahkan catatan pertama di
                      bawah.
                    </div>
                  )}
                </div>
                <form className="service-form" onSubmit={onAddService}>
                  <h4>Tambah riwayat servis</h4>
                  <div className="form-grid">
                    <Field id="service-date" label="Tanggal servis" required>
                      <input
                        id="service-date"
                        name="service_date"
                        type="date"
                        max={dateOffset(0)}
                        required
                      />
                    </Field>
                    <Field id="service-center" label="Tempat servis" optional>
                      <input
                        id="service-center"
                        name="service_center"
                        placeholder="Nama pusat servis"
                      />
                    </Field>
                    <Field
                      id="service-description"
                      label="Masalah / perbaikan"
                      required
                      full
                    >
                      <textarea
                        id="service-description"
                        name="description"
                        placeholder="Jelaskan kerusakan atau tindakan servis..."
                        required
                      />
                    </Field>
                    <Field id="service-cost" label="Biaya" optional>
                      <input
                        id="service-cost"
                        name="cost"
                        type="number"
                        min="0"
                        step="1000"
                        placeholder="Rp"
                      />
                    </Field>
                    <div className="field field-submit">
                      <button className="button button-primary" type="submit">
                        <Plus size={15} />
                        Simpan riwayat
                      </button>
                    </div>
                  </div>
                </form>
              </>
            )}
          </section>
        </div>
      </div>
      <footer className="modal-footer detail-footer">
        <span className="field-hint">
          {asset.attachments.length} lampiran · {asset.services.length} catatan
          servis
        </span>
        <div className="footer-right detail-actions">
          <ClaimPackButton asset={asset} onNotify={onNotify} />
          <button
            className="button button-secondary"
            type="button"
            onClick={onEdit}
          >
            <Pencil size={14} />
            Edit
          </button>
          <button
            className="button button-danger"
            type="button"
            onClick={onDelete}
          >
            <Trash2 size={14} />
            Hapus
          </button>
        </div>
      </footer>
    </>
  );
}

export function Lightbox({
  attachment,
  scale,
  onZoom,
  onClose,
}: {
  attachment: Attachment;
  scale: number;
  onZoom: (amount: number) => void;
  onClose: () => void;
}) {
  const isImage = isImageAttachment(attachment);
  const canDownload = Boolean(attachment.url);
  return (
    <div
      className="lightbox"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="lightbox-toolbar">
        <span>{attachment.name}</span>
        {isImage && (
          <>
            <button
              type="button"
              aria-label="Perkecil"
              onClick={() => onZoom(-0.25)}
            >
              <ZoomOut size={16} />
            </button>
            <button
              type="button"
              aria-label="Perbesar"
              onClick={() => onZoom(0.25)}
            >
              <ZoomIn size={16} />
            </button>
          </>
        )}
        {canDownload && (
          <a
            href={attachment.url ? withDownloadParam(attachment.url) : undefined}
            download={attachment.name}
            aria-label="Unduh lampiran"
          >
            <Download size={16} />
          </a>
        )}
        <button type="button" aria-label="Tutup pratinjau" onClick={onClose}>
          <X size={16} />
        </button>
      </div>
      {isImage ? (
        <img
          className="lightbox-image"
          src={attachment.url ?? ""}
          alt={attachment.name}
          style={{ transform: `scale(${scale})` }}
        />
      ) : attachment.url && attachment.mime_type === "application/pdf" ? (
        <iframe
          className="pdf-frame"
          src={attachment.url}
          title={attachment.name}
        />
      ) : (
        <div className="pdf-preview">
          <FileText size={42} />
          <strong>{attachment.name}</strong>
          <span>
            {attachmentLabels[attachment.file_type]} · Pratinjau tidak tersedia
          </span>
        </div>
      )}
    </div>
  );
}

function StatusBadge({
  status,
  children,
}: {
  status: WarrantyState;
  children: ReactNode;
}) {
  return <span className={`status ${status}`}>{children}</span>;
}

function Meta({
  label,
  value,
  full,
}: {
  label: string;
  value: string;
  full?: boolean;
}) {
  return (
    <div className={`meta-item${full ? " full" : ""}`}>
      <small>{label}</small>
      <strong>{value}</strong>
    </div>
  );
}

import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  CalendarClock,
  CircleAlert,
  ExternalLink,
  ShieldCheck,
  ShieldOff,
  Timer,
} from "lucide-react";
import { SearchBox } from "../components/layout/AppTopbar";
import { StatusBadge } from "../components/electronics/AssetCard";
import {
  categories,
  categoryArt,
  categoryIcons,
  dayDifference,
  formatDate,
  isImageAttachment,
  warrantyStatus,
} from "../lib/electronics";
import { resolveServiceCenter } from "../lib/serviceCenters";
import type { Asset } from "../types/electronics";

type WarrantyTab = "all" | "critical" | "expiring" | "active" | "expired";

interface WarrantyViewProps {
  assets: Asset[];
  search: string;
  onSearchChange: (value: string) => void;
  onOpenAsset: (asset: Asset) => void;
}

export function WarrantyView({
  assets,
  search,
  onSearchChange,
  onOpenAsset,
}: WarrantyViewProps) {
  const [tab, setTab] = useState<WarrantyTab>("all");
  const [category, setCategory] = useState("all");

  const stats = useMemo(() => {
    let active = 0;
    let critical = 0;
    let expiring = 0;
    let expired = 0;

    assets.forEach((asset) => {
      const status = warrantyStatus(asset);
      if (status.key === "expired") expired += 1;
      else if (status.key === "expiring") {
        expiring += 1;
        if (status.days <= 7) critical += 1;
      } else {
        active += 1;
      }
    });

    const total = assets.length;
    return {
      total,
      active,
      critical,
      expiring,
      expired,
      activePct: total ? Math.round((active / total) * 100) : 0,
      expiringPct: total ? Math.round((expiring / total) * 100) : 0,
      expiredPct: total ? Math.round((expired / total) * 100) : 0,
    };
  }, [assets]);

  const rows = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    return assets
      .map((asset) => ({ asset, status: warrantyStatus(asset) }))
      .filter(({ asset, status }) => {
        if (category !== "all" && asset.category !== category) return false;
        if (tab === "critical" && !(status.key === "expiring" && status.days <= 7)) return false;
        if (tab === "expiring" && status.key !== "expiring") return false;
        if (tab === "active" && status.key !== "active") return false;
        if (tab === "expired" && status.key !== "expired") return false;
        if (query) {
          const haystack = [
            asset.name,
            asset.brand,
            asset.model_number,
            asset.serial_number,
            asset.store_name,
          ]
            .filter(Boolean)
            .join(" ")
            .toLocaleLowerCase("id-ID");
          if (!haystack.includes(query)) return false;
        }
        return true;
      })
      .sort((a, b) => {
        const order = { expiring: 0, active: 1, expired: 2 };
        if (order[a.status.key] !== order[b.status.key]) {
          return order[a.status.key] - order[b.status.key];
        }
        if (a.status.key === "expired") {
          return (
            dayDifference(b.asset.warranty_expiry_date) -
            dayDifference(a.asset.warranty_expiry_date)
          );
        }
        return (
          dayDifference(a.asset.warranty_expiry_date) -
          dayDifference(b.asset.warranty_expiry_date)
        );
      });
  }, [assets, category, search, tab]);

  const tabItems: Array<{ key: WarrantyTab; label: string; count: number }> = [
    { key: "all", label: "Semua", count: stats.total },
    { key: "critical", label: "Kritis ≤ 7 hari", count: stats.critical },
    { key: "expiring", label: "Hampir habis", count: stats.expiring },
    { key: "active", label: "Aktif", count: stats.active },
    { key: "expired", label: "Kedaluwarsa", count: stats.expired },
  ];

  return (
    <div className="subview">
      <section className="subview-hero warranty-hero">
        <div>
          <p className="eyebrow">Pemantauan Masa Berlaku</p>
          <h2>Status &amp; Jadwal Garansi</h2>
          <p>
            Pantau perangkat yang membutuhkan tindakan klaim segera (H-7 dan H-30),
            lengkap dengan tautan langsung ke service center resmi.
          </p>
        </div>       
      </section>

      <section className="metrics" aria-label="Ringkasan status garansi">
        <article className="metric metric-tone-danger">
          <div className="metric-head">
            <span>Kritis ≤ 7 Hari</span>
            <span className="metric-icon tone-danger"><CircleAlert size={16} /></span>
          </div>
          <div className="metric-value">{stats.critical}</div>
          <div className="metric-note">prioritas pengingat H-7</div>
        </article>
        <article className="metric metric-tone-warning">
          <div className="metric-head">
            <span>Hampir Habis</span>
            <span className="metric-icon tone-warning"><Timer size={16} /></span>
          </div>
          <div className="metric-value">{stats.expiring}</div>
          <div className="metric-note">berakhir dalam 1–30 hari</div>
        </article>
        <article className="metric metric-tone-success">
          <div className="metric-head">
            <span>Garansi Aktif</span>
            <span className="metric-icon tone-success"><ShieldCheck size={16} /></span>
          </div>
          <div className="metric-value">{stats.active}</div>
          <div className="metric-note">lebih dari 30 hari tersisa</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Kedaluwarsa</span>
            <span className="metric-icon tone-muted"><ShieldOff size={16} /></span>
          </div>
          <div className="metric-value">{stats.expired}</div>
          <div className="metric-note">masa garansi telah lewat</div>
        </article>
      </section>

      <section className="panel-card">
        <div className="pill-tabs" role="tablist" aria-label="Filter status garansi">
          {tabItems.map((item) => (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={tab === item.key}
              className={`pill-tab${tab === item.key ? " active" : ""}${item.key === "critical" && item.count > 0 ? " urgent" : ""}`}
              onClick={() => setTab(item.key)}
            >
              <span>{item.label}</span>
              <span className="pill-count">{item.count}</span>
            </button>
          ))}
        </div>

        <div className="filters subview-filters">
          <SearchBox value={search} onChange={onSearchChange} compact />
          <select
            className="filter-select"
            aria-label="Filter kategori"
            value={category}
            onChange={(event) => setCategory(event.target.value)}
          >
            <option value="all">Semua kategori</option>
            {categories.map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <span className="filter-count">{rows.length} perangkat</span>
        </div>

        {rows.length > 0 ? (
          <div className="warranty-list">
            {rows.map(({ asset, status }) => {
              const Icon = categoryIcons[asset.category];
              const art = categoryArt[asset.category];
              const photo = asset.attachments.find(
                (att) => att.file_type === "product_photo" && isImageAttachment(att),
              );
              const totalDays = Math.max(1, asset.warranty_duration_months * 30);
              const pct = status.days < 0 ? 0 : Math.min(100, (status.days / totalDays) * 100);
              const isCritical = status.key === "expiring" && status.days <= 7;
              const center = resolveServiceCenter(asset.brand);

              return (
                <article
                  key={asset.id}
                  className={`warranty-row-card${isCritical ? " critical" : ""}`}
                >
                  <button
                    type="button"
                    className="warranty-row-main"
                    onClick={() => onOpenAsset(asset)}
                  >
                    <span
                      className={`row-thumb${photo ? " has-image" : ""}`}
                      style={{
                        backgroundColor: art.background,
                        color: art.color,
                        ...(photo ? { backgroundImage: `url("${photo.url}")` } : {}),
                      }}
                    >
                      {!photo && <Icon size={20} strokeWidth={1.6} />}
                    </span>
                    <div className="row-identity">
                      <strong>{asset.name}</strong>
                      <span>
                        {[asset.brand, asset.model_number, asset.serial_number ? `SN ${asset.serial_number}` : null]
                          .filter(Boolean)
                          .join(" · ") || asset.category}
                      </span>
                    </div>
                    <div className="row-dates">
                      <small>Berakhir</small>
                      <strong>{formatDate(asset.warranty_expiry_date)}</strong>
                      <span>Beli {formatDate(asset.purchase_date)} · {asset.warranty_duration_months} bln</span>
                    </div>
                    <div className="row-countdown">
                      <div className="row-countdown-top">
                        <StatusBadge status={status.key}>
                          {isCritical ? "Kritis" : status.label}
                        </StatusBadge>
                        <span className={`days-pill${isCritical ? " critical" : ""}`}>
                          {status.days >= 0
                            ? status.days === 0
                              ? "Hari ini"
                              : `${status.days} hari lagi`
                            : `Lewat ${Math.abs(status.days)} hari`}
                        </span>
                      </div>
                      <div className="progress-track">
                        <div
                          className={`progress-fill ${status.key}`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  </button>
                  <div className="warranty-row-actions">
                    {center && (
                      <a
                        className="row-action-link"
                        href={center.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        title={center.isOfficial ? `Service center resmi ${center.brand}` : `Cari ${center.brand} di Google Maps`}
                      >
                        <span>{center.isOfficial ? `SC ${center.brand}` : "Cari SC"}</span>
                        <ExternalLink size={12} />
                      </a>
                    )}
                    <button
                      type="button"
                      className="icon-button row-open-btn"
                      aria-label={`Buka detail ${asset.name}`}
                      onClick={() => onOpenAsset(asset)}
                    >
                      <ArrowUpRight size={15} />
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="empty-state">
            <CalendarClock size={28} />
            <strong>Tidak ada perangkat pada filter ini</strong>
            <p>Coba pilih tab status lain atau ubah kata kunci pencarian Anda.</p>
          </div>
        )}
      </section>
    </div>
  );
}

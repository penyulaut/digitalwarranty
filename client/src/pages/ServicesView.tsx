import { useMemo, useState } from "react";
import {
  ArrowUpRight,
  Calculator,
  ClipboardList,
  Layers,
  Trash2,
  Wallet,
  Wrench,
} from "lucide-react";
import { SearchBox } from "../components/layout/AppTopbar";
import {
  categories,
  categoryArt,
  categoryIcons,
  formatDate,
  formatMoney,
} from "../lib/electronics";
import type { Asset, ServiceLog } from "../types/electronics";

type ServiceSort = "newest" | "oldest" | "cost";

interface FlattenedService {
  asset: Asset;
  service: ServiceLog;
}

interface ServicesViewProps {
  assets: Asset[];
  search: string;
  isBusy?: boolean;
  onSearchChange: (value: string) => void;
  onOpenAsset: (asset: Asset) => void;
  onRemoveService: (asset: Asset, service: ServiceLog) => void;
}

export function ServicesView({
  assets,
  search,
  isBusy = false,
  onSearchChange,
  onOpenAsset,
  onRemoveService,
}: ServicesViewProps) {
  const [category, setCategory] = useState("all");
  const [assetFilter, setAssetFilter] = useState("all");
  const [sortBy, setSortBy] = useState<ServiceSort>("newest");

  const allEntries = useMemo<FlattenedService[]>(() => {
    const entries: FlattenedService[] = [];
    assets.forEach((asset) => {
      asset.services.forEach((service) => {
        entries.push({ asset, service });
      });
    });
    return entries;
  }, [assets]);

  const stats = useMemo(() => {
    const totalLogs = allEntries.length;
    let totalCost = 0;
    let paidCount = 0;
    const assetIds = new Set<string>();

    allEntries.forEach(({ asset, service }) => {
      assetIds.add(asset.id);
      if (service.cost !== null && service.cost > 0) {
        totalCost += service.cost;
        paidCount += 1;
      }
    });

    return {
      totalLogs,
      totalCost,
      servicedAssets: assetIds.size,
      avgCost: paidCount ? Math.round(totalCost / paidCount) : 0,
    };
  }, [allEntries]);

  const costBreakdown = useMemo(() => {
    const grouped = new Map<string, { asset: Asset; total: number; count: number }>();
    allEntries.forEach(({ asset, service }) => {
      const current = grouped.get(asset.id) ?? { asset, total: 0, count: 0 };
      current.total += service.cost ?? 0;
      current.count += 1;
      grouped.set(asset.id, current);
    });
    const list = Array.from(grouped.values()).sort(
      (a, b) => b.total - a.total || b.count - a.count,
    );
    const maxTotal = Math.max(1, list[0]?.total ?? 1);
    return { list, maxTotal };
  }, [allEntries]);

  const filteredEntries = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("id-ID");
    const result = allEntries.filter(({ asset, service }) => {
      if (category !== "all" && asset.category !== category) return false;
      if (assetFilter !== "all" && asset.id !== assetFilter) return false;
      if (query) {
        const haystack = [
          asset.name,
          asset.brand,
          service.description,
          service.service_center,
        ]
          .filter(Boolean)
          .join(" ")
          .toLocaleLowerCase("id-ID");
        if (!haystack.includes(query)) return false;
      }
      return true;
    });

    result.sort((a, b) => {
      if (sortBy === "cost") {
        return (b.service.cost ?? 0) - (a.service.cost ?? 0);
      }
      if (sortBy === "oldest") {
        return a.service.service_date.localeCompare(b.service.service_date);
      }
      return b.service.service_date.localeCompare(a.service.service_date);
    });
    return result;
  }, [allEntries, assetFilter, category, search, sortBy]);

  const servicedAssetsList = useMemo(
    () => assets.filter((asset) => asset.services.length > 0),
    [assets],
  );

  return (
    <div className="subview">
      <section className="subview-hero services-hero">
        <div>
          <p className="eyebrow">Log Perbaikan &amp; Klaim</p>
          <h2>Riwayat Servis Elektronik</h2>
          <p>
            Kronologi lengkap setiap perbaikan, pusat servis, dan akumulasi biaya
            pemeliharaan seluruh perangkat Anda.
          </p>
        </div>
        {/* <div className="service-hero-stat">
          <span>Total biaya tercatat</span>
          <strong>{formatMoney(stats.totalCost)}</strong>
          <small>dari {stats.totalLogs} catatan servis</small>
        </div> */}
      </section>

      <section className="metrics" aria-label="Ringkasan riwayat servis">
        <article className="metric">
          <div className="metric-head">
            <span>Total Catatan</span>
            <span className="metric-icon"><ClipboardList size={16} /></span>
          </div>
          <div className="metric-value">{stats.totalLogs}</div>
          <div className="metric-note">log perbaikan &amp; klaim</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Total Biaya Servis</span>
            <span className="metric-icon"><Wallet size={16} /></span>
          </div>
          <div className="metric-value">{formatMoney(stats.totalCost)}</div>
          <div className="metric-note">akumulasi biaya tercatat</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Aset Diservis</span>
            <span className="metric-icon"><Layers size={16} /></span>
          </div>
          <div className="metric-value">{stats.servicedAssets}</div>
          <div className="metric-note">perangkat unik</div>
        </article>
        <article className="metric">
          <div className="metric-head">
            <span>Rata-rata / Servis</span>
            <span className="metric-icon"><Calculator size={16} /></span>
          </div>
          <div className="metric-value">{formatMoney(stats.avgCost)}</div>
          <div className="metric-note">hanya servis berbayar</div>
        </article>
      </section>

      <div className="services-layout">
        <section className="panel-card">
          <div className="panel-head">
            <div>
              <h3>Kronologi servis</h3>
              <p>Urutan catatan perbaikan lintas seluruh perangkat.</p>
            </div>
            <select
              className="filter-select"
              aria-label="Urutkan riwayat servis"
              value={sortBy}
              onChange={(event) => setSortBy(event.target.value as ServiceSort)}
            >
              <option value="newest">Terbaru</option>
              <option value="oldest">Terlama</option>
              <option value="cost">Biaya tertinggi</option>
            </select>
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
            <select
              className="filter-select"
              aria-label="Filter perangkat"
              value={assetFilter}
              onChange={(event) => setAssetFilter(event.target.value)}
            >
              <option value="all">Semua perangkat</option>
              {servicedAssetsList.map((item) => (
                <option key={item.id} value={item.id}>{item.name}</option>
              ))}
            </select>
            <span className="filter-count">{filteredEntries.length} catatan</span>
          </div>

          {filteredEntries.length > 0 ? (
            <div className="timeline">
              {filteredEntries.map(({ asset, service }) => {
                const Icon = categoryIcons[asset.category];
                const art = categoryArt[asset.category];
                const isFree = !service.cost || service.cost === 0;

                return (
                  <article className="timeline-item" key={`${asset.id}-${service.id}`}>
                    <span className="timeline-node" aria-hidden="true">
                      <Wrench size={13} />
                    </span>
                    <div className="timeline-card">
                      <div className="timeline-top">
                        <span className="timeline-date">
                          {formatDate(service.service_date, {
                            day: "numeric",
                            month: "long",
                            year: "numeric",
                          })}
                        </span>
                        <span className={`cost-badge${isFree ? " free" : ""}`}>
                          {isFree ? "Gratis / Klaim" : formatMoney(service.cost)}
                        </span>
                      </div>
                      <h4 className="timeline-title">
                        {service.service_center || "Pusat servis tidak dicatat"}
                      </h4>
                      <p className="timeline-desc">{service.description}</p>
                      <div className="timeline-foot">
                        <button
                          type="button"
                          className="timeline-asset-chip"
                          onClick={() => onOpenAsset(asset)}
                        >
                          <span
                            className="chip-icon"
                            style={{ backgroundColor: art.background, color: art.color }}
                          >
                            <Icon size={12} />
                          </span>
                          <span>{asset.name}</span>
                          <ArrowUpRight size={12} />
                        </button>
                        <button
                          type="button"
                          className="remove-service"
                          disabled={isBusy}
                          aria-label={`Hapus catatan servis ${service.description}`}
                          title="Hapus catatan servis"
                          onClick={() => onRemoveService(asset, service)}
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="empty-state">
              <Wrench size={28} />
              <strong>
                {allEntries.length === 0
                  ? "Belum ada riwayat servis"
                  : "Catatan servis tidak ditemukan"}
              </strong>
              <p>
                {allEntries.length === 0
                  ? "Buka salah satu aset dari Dashboard, lalu tambahkan catatan di tab Riwayat servis."
                  : "Coba ubah filter perangkat, kategori, atau kata kunci pencarian."}
              </p>
            </div>
          )}
        </section>

        <aside className="panel-card breakdown-card">
          <div className="panel-head">
            <div>
              <h3>Biaya per perangkat</h3>
              <p>Perangkat dengan riwayat perbaikan terbanyak.</p>
            </div>
          </div>
          {costBreakdown.list.length > 0 ? (
            <div className="breakdown-list">
              {costBreakdown.list.map(({ asset, total, count }) => {
                const widthPct = total > 0 ? Math.max(8, Math.round((total / costBreakdown.maxTotal) * 100)) : 4;
                const isSelected = assetFilter === asset.id;
                return (
                  <button
                    key={asset.id}
                    type="button"
                    className={`breakdown-item${isSelected ? " active" : ""}`}
                    onClick={() => setAssetFilter(isSelected ? "all" : asset.id)}
                  >
                    <div className="breakdown-row">
                      <strong>{asset.name}</strong>
                      <span>{total > 0 ? formatMoney(total) : "Gratis"}</span>
                    </div>
                    <div className="progress-track">
                      <div className="progress-fill active" style={{ width: `${widthPct}%` }} />
                    </div>
                    <small>{count} catatan · {asset.category}</small>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="breakdown-empty">
              Belum ada data biaya servis untuk ditampilkan.
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}

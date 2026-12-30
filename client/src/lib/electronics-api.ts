import type {
  Asset,
  AssetValues,
  AttachmentType,
  ServiceLog,
  WarrantyState,
} from "../types/electronics";
import { api } from "./api";

export interface DashboardSummary {
  totalAssets: number;
  totalValue: number;
  activeWarranties: number;
  expiringWarranties: number;
  expiredWarranties: number;
  expiring: string[];
  recent: string[];
}

export interface ElectronicsFilters {
  search?: string;
  category?: string;
  status?: WarrantyState;
}

function assetPayload(values: AssetValues) {
  return {
    name: values.name,
    category: values.category,
    brand: values.brand || null,
    modelNumber: values.model_number || null,
    serialNumber: values.serial_number || null,
    purchaseDate: values.purchase_date,
    purchasePrice: values.purchase_price !== "" ? Number(values.purchase_price) : null,
    warrantyDurationMonths: Number(values.warranty_duration_months),
    storeName: values.store_name || null,
    location: values.location || null,
    notes: values.notes || null,
  };
}

export const electronicsApi = {
  async list(filters: ElectronicsFilters = {}) {
    const params: Record<string, string> = {};
    if (filters.search?.trim()) params.search = filters.search.trim();
    if (filters.category && filters.category !== "all") params.category = filters.category;
    if (filters.status) params.status = filters.status;
    const { data } = await api.get<{ data: Asset[] }>("/electronics", { params });
    return data.data;
  },

  async getById(id: string) {
    const { data } = await api.get<{ data: Asset }>(`/electronics/${id}`);
    return data.data;
  },

  async summary() {
    const { data } = await api.get<{ data: DashboardSummary }>("/electronics/summary");
    return data.data;
  },

  async create(values: AssetValues) {
    const { data } = await api.post<{ data: Asset }>("/electronics", assetPayload(values));
    return data.data;
  },

  async update(id: string, values: AssetValues) {
    const { data } = await api.patch<{ data: Asset }>(
      `/electronics/${id}`,
      assetPayload(values),
    );
    return data.data;
  },

  async remove(id: string) {
    await api.delete(`/electronics/${id}`);
  },

  async uploadAttachments(id: string, type: AttachmentType, files: File[]) {
    const form = new FormData();
    form.append("fileType", type);
    files.forEach((file) => form.append("files", file));
    const { data } = await api.post<{ data: Asset }>(
      `/electronics/${id}/attachments`,
      form,
    );
    return data.data;
  },

  async removeAttachment(assetId: string, attachmentId: string) {
    const { data } = await api.delete<{ data: Asset }>(
      `/electronics/${assetId}/attachments/${attachmentId}`,
    );
    return data.data;
  },

  async addService(assetId: string, service: Omit<ServiceLog, "id">) {
    const { data } = await api.post<{ data: Asset }>(
      `/electronics/${assetId}/services`,
      {
        serviceDate: service.service_date,
        description: service.description,
        cost: service.cost,
        serviceCenter: service.service_center || null,
      },
    );
    return data.data;
  },

  async removeService(assetId: string, serviceId: string) {
    const { data } = await api.delete<{ data: Asset }>(
      `/electronics/${assetId}/services/${serviceId}`,
    );
    return data.data;
  },
};

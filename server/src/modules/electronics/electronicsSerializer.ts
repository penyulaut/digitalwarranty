import type { IElectronic } from "../../models/electronicsModel.js";

function getApiBaseUrl() {
  if (process.env.VERCEL) return "";
  return (process.env.BETTER_AUTH_URL ?? "").replace(/\/$/, "");
}

export function serializeElectronic(electronic: IElectronic) {
  const id = electronic._id.toString();
  const apiBaseUrl = getApiBaseUrl();
  return {
    id,
    name: electronic.name,
    category: electronic.category,
    brand: electronic.brand ?? null,
    model_number: electronic.modelNumber ?? null,
    serial_number: electronic.serialNumber ?? null,
    purchase_date: electronic.purchaseDate.toISOString(),
    purchase_price: electronic.purchasePrice ?? null,
    warranty_duration_months: electronic.warrantyDurationMonths,
    warranty_expiry_date: electronic.warrantyExpiryDate.toISOString(),
    store_name: electronic.storeName ?? null,
    location: electronic.location ?? null,
    notes: electronic.notes ?? null,
    created_at: electronic.createdAt.toISOString(),
    attachments: electronic.attachments.map((attachment) => ({
      id: attachment._id?.toString() ?? "",
      file_type: attachment.fileType,
      name: attachment.originalName,
      mime_type: attachment.mimeType,
      url: `${apiBaseUrl}/api/electronics/${id}/attachments/${attachment._id?.toString()}/file`,
      uploaded_at: attachment.uploadedAt.toISOString(),
    })),
    services: electronic.serviceLogs.map((service) => ({
      id: service._id?.toString() ?? "",
      service_date: service.serviceDate.toISOString(),
      description: service.description,
      cost: service.cost ?? null,
      service_center: service.serviceCenter ?? null,
    })),
  };
}

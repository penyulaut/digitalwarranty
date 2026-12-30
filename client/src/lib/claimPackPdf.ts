import { jsPDF } from "jspdf";
import {
  attachmentLabels,
  formatDate,
  formatMoney,
  isImageAttachment,
  warrantyStatus,
} from "./electronics";
import type { Asset, Attachment } from "../types/electronics";

interface RasterizedImage {
  dataUrl: string;
  width: number;
  height: number;
}

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 60) || "asset";
}

async function fetchImageAsJpeg(url: string): Promise<RasterizedImage | null> {
  const response = await fetch(url, { credentials: "include" });
  if (!response.ok) return null;
  const blob = await response.blob();
  const objectUrl = URL.createObjectURL(blob);

  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const element = new Image();
      element.onload = () => resolve(element);
      element.onerror = () => reject(new Error("Gagal memuat gambar lampiran."));
      element.src = objectUrl;
    });

    const maxDimension = 1600;
    const scale = Math.min(1, maxDimension / Math.max(img.naturalWidth, img.naturalHeight, 1));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));

    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return null;

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);

    return {
      dataUrl: canvas.toDataURL("image/jpeg", 0.85),
      width,
      height,
    };
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}

export async function generateClaimPackPdf(asset: Asset) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 16;
  const contentWidth = pageWidth - margin * 2;
  const status = warrantyStatus(asset);

  doc.setFillColor(79, 70, 229);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(15);
  doc.text("Warranty Claim Pack", margin, 12);
  doc.setFont("helvetica", "normal");
  doc.setFontSize(9);
  doc.text("Electronics Vault · Ringkasan Klaim Garansi", margin, 19);
  doc.text(
    `Dicetak: ${new Intl.DateTimeFormat("id-ID", { dateStyle: "medium" }).format(new Date())}`,
    pageWidth - margin,
    19,
    { align: "right" },
  );

  let y = 38;
  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  doc.setTextColor(15, 23, 42);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(16);
  const titleLines = doc.splitTextToSize(asset.name, contentWidth - 40);
  doc.text(titleLines, margin, y);

  const badgeColors: Record<typeof status.key, [number, number, number]> = {
    active: [21, 128, 61],
    expiring: [180, 83, 9],
    expired: [185, 28, 28],
  };
  const [r, g, b] = badgeColors[status.key];
  doc.setTextColor(r, g, b);
  doc.setFontSize(10);
  doc.text(`Status: ${status.label}`, pageWidth - margin, y, { align: "right" });
  y += titleLines.length * 6.5 + 3;

  doc.setDrawColor(226, 232, 240);
  doc.line(margin, y, pageWidth - margin, y);
  y += 8;

  doc.setTextColor(79, 70, 229);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(11);
  doc.text("1. Data Aset Elektronik", margin, y);
  y += 6;

  const rows: Array<[string, string]> = [
    ["Kategori", asset.category],
    ["Merek", asset.brand || "—"],
    ["Nomor Model", asset.model_number || "—"],
    ["Nomor Seri (SN)", asset.serial_number || "—"],
    ["Tanggal Pembelian", formatDate(asset.purchase_date)],
    ["Harga Pembelian", asset.purchase_price !== null ? formatMoney(asset.purchase_price) : "—"],
    ["Durasi Garansi", `${asset.warranty_duration_months} bulan`],
    ["Garansi Berakhir", formatDate(asset.warranty_expiry_date)],
    ["Toko / E-commerce", asset.store_name || "—"],
    ["Lokasi Penyimpanan", asset.location || "—"],
    ["Catatan", asset.notes || "—"],
  ];

  doc.setFontSize(9.5);
  rows.forEach(([label, value], index) => {
    const wrappedValue = doc.splitTextToSize(value, contentWidth - 52);
    const rowHeight = Math.max(7, wrappedValue.length * 4.6 + 2.4);
    ensureSpace(rowHeight);

    if (index % 2 === 0) {
      doc.setFillColor(248, 250, 252);
      doc.rect(margin, y - 4.2, contentWidth, rowHeight, "F");
    }

    doc.setFont("helvetica", "bold");
    doc.setTextColor(71, 85, 105);
    doc.text(label, margin + 2, y);
    doc.setFont("helvetica", "normal");
    doc.setTextColor(15, 23, 42);
    doc.text(wrappedValue, margin + 50, y);
    y += rowHeight;
  });

  y += 8;

  if (asset.services.length > 0) {
    ensureSpace(20);
    doc.setTextColor(79, 70, 229);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`2. Riwayat Servis & Klaim (${asset.services.length})`, margin, y);
    y += 7;

    const sortedServices = [...asset.services].sort((a, b) =>
      b.service_date.localeCompare(a.service_date),
    );
    sortedServices.forEach((service) => {
      const descLines = doc.splitTextToSize(service.description, contentWidth - 6);
      const blockHeight = 11 + descLines.length * 4.5;
      ensureSpace(blockHeight);

      doc.setDrawColor(226, 232, 240);
      doc.roundedRect(margin, y - 4, contentWidth, blockHeight, 2, 2);
      doc.setFont("helvetica", "bold");
      doc.setFontSize(9.5);
      doc.setTextColor(15, 23, 42);
      doc.text(
        `${formatDate(service.service_date)} · ${service.service_center || "Pusat servis"}`,
        margin + 3,
        y + 1,
      );
      if (service.cost !== null) {
        doc.text(formatMoney(service.cost), pageWidth - margin - 3, y + 1, {
          align: "right",
        });
      }
      doc.setFont("helvetica", "normal");
      doc.setTextColor(71, 85, 105);
      doc.setFontSize(9);
      doc.text(descLines, margin + 3, y + 6);
      y += blockHeight + 4;
    });
    y += 4;
  }

  const sectionNumber = asset.services.length > 0 ? 3 : 2;
  const order: Record<Attachment["file_type"], number> = {
    receipt: 0,
    warranty_card: 1,
    product_photo: 2,
    other: 3,
  };
  const sortedAttachments = [...asset.attachments].sort(
    (a, b) => order[a.file_type] - order[b.file_type],
  );
  const imageAttachments = sortedAttachments.filter(isImageAttachment);
  const nonImageAttachments = sortedAttachments.filter((att) => !isImageAttachment(att));

  if (sortedAttachments.length > 0) {
    ensureSpace(16);
    doc.setTextColor(79, 70, 229);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(11);
    doc.text(`${sectionNumber}. Lampiran & Bukti Pembelian`, margin, y);
    y += 7;

    let skippedCount = 0;
    for (const attachment of imageAttachments) {
      if (!attachment.url) {
        skippedCount += 1;
        continue;
      }
      try {
        const raster = await fetchImageAsJpeg(attachment.url);
        if (!raster) {
          skippedCount += 1;
          continue;
        }
        const caption = `${attachmentLabels[attachment.file_type]} — ${attachment.name}`;
        const maxImageHeight = 110;
        const aspect = raster.height / raster.width;
        let renderWidth = contentWidth;
        let renderHeight = renderWidth * aspect;
        if (renderHeight > maxImageHeight) {
          renderHeight = maxImageHeight;
          renderWidth = renderHeight / aspect;
        }
        ensureSpace(renderHeight + 14);
        doc.setFont("helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(51, 65, 85);
        doc.text(doc.splitTextToSize(caption, contentWidth), margin, y);
        y += 4.5;
        doc.addImage(raster.dataUrl, "JPEG", margin, y, renderWidth, renderHeight);
        y += renderHeight + 8;
      } catch {
        skippedCount += 1;
      }
    }

    if (nonImageAttachments.length > 0 || skippedCount > 0) {
      ensureSpace(16);
      doc.setFont("helvetica", "normal");
      doc.setFontSize(9);
      doc.setTextColor(71, 85, 105);
      nonImageAttachments.forEach((att) => {
        ensureSpace(6);
        doc.text(
          `• [Dokumen PDF] ${attachmentLabels[att.file_type]} — ${att.name}`,
          margin,
          y,
        );
        y += 5;
      });
      if (skippedCount > 0) {
        ensureSpace(6);
        doc.text(
          `Catatan: ${skippedCount} gambar lampiran tidak dapat dimuat ke dalam PDF.`,
          margin,
          y,
        );
      }
    }
  }

  doc.save(`Warranty-Claim-Pack-${slugify(asset.name)}.pdf`);
}

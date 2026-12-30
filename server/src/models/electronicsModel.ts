import mongoose, { Schema, type Model } from "mongoose";

export const attachmentTypes = [
  "product_photo",
  "receipt",
  "warranty_card",
  "other",
] as const;

export type AttachmentFileType = (typeof attachmentTypes)[number];

export interface IAttachment {
  _id?: mongoose.Types.ObjectId;
  fileType: AttachmentFileType;
  fileUrl: string;
  originalName: string;
  mimeType: string;
  sizeBytes: number;
  storageKey: string;
  uploadedAt: Date;
}

export interface IServiceLog {
  _id?: mongoose.Types.ObjectId;
  serviceDate: Date;
  description: string;
  cost?: number | null;
  serviceCenter?: string | null;
}

export interface IElectronic extends mongoose.Document {
  _id: mongoose.Types.ObjectId;
  userId: string;
  name: string;
  category: string;
  brand?: string | null;
  modelNumber?: string | null;
  serialNumber?: string | null;
  purchaseDate: Date;
  purchasePrice?: number | null;
  warrantyDurationMonths: number;
  warrantyExpiryDate: Date;
  storeName?: string | null;
  location?: string | null;
  notes?: string | null;
  attachments: mongoose.Types.DocumentArray<IAttachment>;
  serviceLogs: mongoose.Types.DocumentArray<IServiceLog>;
  createdAt: Date;
  updatedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>(
  {
    fileType: { type: String, enum: attachmentTypes, required: true },
    fileUrl: { type: String, required: true },
    originalName: { type: String, required: true },
    mimeType: { type: String, required: true },
    sizeBytes: { type: Number, required: true, min: 0 },
    storageKey: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: true },
);

const serviceLogSchema = new Schema<IServiceLog>(
  {
    serviceDate: { type: Date, required: true },
    description: { type: String, required: true, trim: true, maxlength: 2000 },
    cost: { type: Number, min: 0, default: null },
    serviceCenter: { type: String, trim: true, maxlength: 120 },
  },
  { _id: true },
);

const electronicSchema = new Schema<IElectronic>(
  {
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 120 },
    category: { type: String, required: true, trim: true, index: true },
    brand: { type: String, trim: true, maxlength: 120 },
    modelNumber: { type: String, trim: true, maxlength: 120 },
    serialNumber: { type: String, trim: true, maxlength: 120 },
    purchaseDate: { type: Date, required: true },
    purchasePrice: { type: Number, min: 0, default: null },
    warrantyDurationMonths: {
      type: Number,
      required: true,
      min: 0,
      max: 120,
    },
    warrantyExpiryDate: { type: Date, required: true, index: true },
    storeName: { type: String, trim: true, maxlength: 120 },
    location: { type: String, trim: true, maxlength: 120 },
    notes: { type: String, trim: true, maxlength: 2000 },
    attachments: { type: [attachmentSchema], default: [] },
    serviceLogs: { type: [serviceLogSchema], default: [] },
  },
  { timestamps: true },
);

electronicSchema.pre("validate", function () {
  if (this.purchaseDate && Number.isInteger(this.warrantyDurationMonths)) {
    const expiry = new Date(this.purchaseDate);
    const day = expiry.getUTCDate();
    expiry.setUTCDate(1);
    expiry.setUTCMonth(expiry.getUTCMonth() + this.warrantyDurationMonths);
    const lastDay = new Date(
      Date.UTC(expiry.getUTCFullYear(), expiry.getUTCMonth() + 1, 0),
    ).getUTCDate();
    expiry.setUTCDate(Math.min(day, lastDay));
    this.warrantyExpiryDate = expiry;
  }
});

electronicSchema.index({ userId: 1, warrantyExpiryDate: 1 });
electronicSchema.index({
  name: "text",
  brand: "text",
  modelNumber: "text",
  serialNumber: "text",
});

export const Electronic: Model<IElectronic> =
  mongoose.models.Electronic ??
  mongoose.model<IElectronic>("Electronic", electronicSchema);

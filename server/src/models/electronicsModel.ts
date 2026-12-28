import mongoose, { Schema, Document, Model } from 'mongoose';

// --- Sub-document: Lampiran (Foto & Dokumen) ---
export type AttachmentFileType = 'product_photo' | 'receipt' | 'warranty_card' | 'other';

// Ini buat file
export interface IAttachment {
  _id?: mongoose.Types.ObjectId;
  fileType: AttachmentFileType;
  fileUrl: string;
  uploadedAt: Date;
}

const attachmentSchema = new Schema<IAttachment>({
  fileType: {
    type: String,
    enum: ['product_photo', 'receipt', 'warranty_card', 'other'],
    required: true,
  },
  fileUrl: {
    type: String,
    required: true,
  },
  uploadedAt: {
    type: Date,
    default: Date.now,
  },
});

// Riwayat Servis & Klaim
export interface IServiceLog {
  _id?: mongoose.Types.ObjectId;
  serviceDate: Date;
  description: string;
  cost?: number;
  serviceCenter?: string;
}

const serviceLogSchema = new Schema<IServiceLog>({
  serviceDate: {
    type: Date,
    required: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  cost: {
    type: Number,
    min: 0,
    default: 0,
  },
  serviceCenter: {
    type: String,
    trim: true,
  },
});

// Aset Elektronik
export interface IElectronic extends Document {
  _id: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  name: string;
  category: string;
  brand?: string;
  modelNumber?: string;
  serialNumber?: string;
  purchaseDate: Date;
  purchasePrice?: number;
  warrantyDurationMonths: number;
  warrantyExpiryDate: Date;
  storeName?: string;
  location?: string;
  notes?: string;
  attachments: mongoose.Types.DocumentArray<IAttachment>;
  serviceLogs: mongoose.Types.DocumentArray<IServiceLog>;
  createdAt: Date;
  updatedAt: Date;
}

const electronicSchema = new Schema<IElectronic>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Nama barang wajib diisi'],
      trim: true,
    },
    category: {
      type: String,
      required: [true, 'Kategori wajib diisi'],
      trim: true,
      index: true,
    },
    brand: {
      type: String,
      trim: true,
    },
    modelNumber: {
      type: String,
      trim: true,
    },
    serialNumber: {
      type: String,
      trim: true,
    },
    purchaseDate: {
      type: Date,
      required: [true, 'Tanggal beli wajib diisi'],
    },
    purchasePrice: {
      type: Number,
      min: 0,
    },
    warrantyDurationMonths: {
      type: Number,
      required: [true, 'Durasi garansi wajib diisi'],
      min: [0, 'Durasi garansi tidak boleh negatif'],
    },
    warrantyExpiryDate: {
      type: Date,
      index: true,
    },
    storeName: {
      type: String,
      trim: true,
    },
    location: {
      type: String,
      trim: true,
    },
    notes: {
      type: String,
      trim: true,
    },
    attachments: {
      type: [attachmentSchema],
      default: [],
    },
    serviceLogs: {
      type: [serviceLogSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

// --- Hook: Hitung warrantyExpiryDate otomatis sebelum disimpan ---
electronicSchema.pre('save', function (next) {
  if (this.isModified('purchaseDate') || this.isModified('warrantyDurationMonths') || !this.warrantyExpiryDate) {
    const expiry = new Date(this.purchaseDate);
    expiry.setMonth(expiry.getMonth() + this.warrantyDurationMonths);
    this.warrantyExpiryDate = expiry;
  }
});

// --- Indexes ---
// 1. Compound index untuk mempercepat dashboard & cron job pengingat garansi
electronicSchema.index({ userId: 1, warrantyExpiryDate: 1 });

// 2. Compound text index untuk pencarian cepat (FR-06)
electronicSchema.index({
  name: 'text',
  brand: 'text',
  modelNumber: 'text',
  serialNumber: 'text',
});

export const Electronic: Model<IElectronic> = mongoose.model<IElectronic>(
  'Electronic',
  electronicSchema
);

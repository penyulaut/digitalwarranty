import { Types } from "mongoose";
import { Electronic } from "../../models/electronicsModel.js";
import { ApiError } from "../../middlewares/error.middleware.js";

export type WarrantyFilter = "active" | "expiring" | "expired";

function dayBoundary(date: Date) {
  return new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()),
  );
}

export function warrantyDateRange(now = new Date()) {
  const today = dayBoundary(now);
  const tomorrow = new Date(today);
  tomorrow.setUTCDate(tomorrow.getUTCDate() + 1);
  const inThirtyDays = new Date(today);
  inThirtyDays.setUTCDate(inThirtyDays.getUTCDate() + 30);
  return { today, tomorrow, inThirtyDays };
}

function warrantyCondition(status: WarrantyFilter, now: Date) {
  const { today, inThirtyDays } = warrantyDateRange(now);
  if (status === "expired") return { $lt: today };
  if (status === "expiring") return { $gte: today, $lte: inThirtyDays };
  return { $gt: inThirtyDays };
}

export async function findElectronics(
  userId: string,
  filters: {
    search?: string;
    category?: string;
    status?: WarrantyFilter;
  },
) {
  const query: Record<string, unknown> = { userId };
  if (filters.search?.trim()) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const pattern = new RegExp(escaped, "i");
    query.$or = [
      { name: pattern },
      { brand: pattern },
      { modelNumber: pattern },
      { serialNumber: pattern },
    ];
  }
  if (filters.category) query.category = filters.category;
  if (filters.status) {
    query.warrantyExpiryDate = warrantyCondition(filters.status, new Date());
  }
  return Electronic.find(query).sort({ createdAt: -1 }).exec();
}

export async function getElectronic(userId: string, id: string) {
  if (!Types.ObjectId.isValid(id)) throw new ApiError(400, "ID barang tidak valid.");
  const electronic = await Electronic.findOne({ _id: id, userId });
  if (!electronic) throw new ApiError(404, "Barang tidak ditemukan.");
  return electronic;
}

export async function getDashboardSummary(userId: string) {
  const { today, inThirtyDays } = warrantyDateRange();
  const [summary] = await Electronic.aggregate([
    { $match: { userId } },
    {
      $group: {
        _id: null,
        totalAssets: { $sum: 1 },
        totalValue: { $sum: { $ifNull: ["$purchasePrice", 0] } },
        activeWarranties: {
          $sum: { $cond: [{ $gt: ["$warrantyExpiryDate", inThirtyDays] }, 1, 0] },
        },
        expiringWarranties: {
          $sum: {
            $cond: [
              {
                $and: [
                  { $gte: ["$warrantyExpiryDate", today] },
                  { $lte: ["$warrantyExpiryDate", inThirtyDays] },
                ],
              },
              1,
              0,
            ],
          },
        },
        expiredWarranties: {
          $sum: { $cond: [{ $lt: ["$warrantyExpiryDate", today] }, 1, 0] },
        },
      },
    },
    { $project: { _id: 0 } },
  ]);

  const [expiring, recent] = await Promise.all([
    Electronic.find({
      userId,
      warrantyExpiryDate: { $gte: today, $lte: inThirtyDays },
    })
      .sort({ warrantyExpiryDate: 1 })
      .limit(5)
      .exec(),
    Electronic.find({ userId }).sort({ createdAt: -1 }).limit(5).exec(),
  ]);

  return {
    totalAssets: summary?.totalAssets ?? 0,
    totalValue: summary?.totalValue ?? 0,
    activeWarranties: summary?.activeWarranties ?? 0,
    expiringWarranties: summary?.expiringWarranties ?? 0,
    expiredWarranties: summary?.expiredWarranties ?? 0,
    expiring: expiring.map((item) => item._id.toString()),
    recent: recent.map((item) => item._id.toString()),
  };
}

import cron from "node-cron";
import { ObjectId } from "mongodb";
import { db } from "../config/db.js";
import { Electronic } from "../models/electronicsModel.js";
import { warrantyDateRange } from "../modules/electronics/electronicsService.js";

const reminderCollection = db.collection<{
  electronicId: string;
  expiryDate: Date;
  daysBefore: number;
  createdAt: Date;
}>("warrantyReminders");

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character];
  });
}

async function sendReminder(email: string, name: string, item: {
  name: string;
  warrantyExpiryDate: Date;
}, daysBefore: number) {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.EMAIL_FROM;
  if (!apiKey || !from) throw new Error("Resend email settings are not configured.");

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `Garansi ${item.name} berakhir dalam ${daysBefore} hari`,
      html: `<p>Halo ${escapeHtml(name)},</p><p>Garansi <strong>${escapeHtml(item.name)}</strong> akan berakhir pada ${item.warrantyExpiryDate.toLocaleDateString("id-ID", { dateStyle: "long", timeZone: "Asia/Jakarta" })}.</p><p>Silakan periksa bukti pembelian dan ajukan klaim bila diperlukan.</p>`,
    }),
  });
  if (!response.ok) {
    throw new Error(`Resend rejected the message with status ${response.status}.`);
  }
}

async function sendForDay(daysBefore: number) {
  const { today } = warrantyDateRange();
  const targetDay = new Date(today);
  targetDay.setUTCDate(targetDay.getUTCDate() + daysBefore);
  const nextDay = new Date(targetDay);
  nextDay.setUTCDate(nextDay.getUTCDate() + 1);

  const items = await Electronic.find({
    warrantyExpiryDate: { $gte: targetDay, $lt: nextDay },
  }).exec();

  for (const item of items) {
    const userFilter = ObjectId.isValid(item.userId)
      ? { $or: [{ _id: new ObjectId(item.userId) }, { id: item.userId }] }
      : { id: item.userId };
    const user = await db.collection("user").findOne(
      userFilter,
      { projection: { email: 1, name: 1 } },
    );
    if (typeof user?.email !== "string") continue;

    const reminder = {
      electronicId: item._id.toString(),
      expiryDate: item.warrantyExpiryDate,
      daysBefore,
      createdAt: new Date(),
    };
    try {
      await reminderCollection.insertOne(reminder);
    } catch (error) {
      if (
        error instanceof Error &&
        "code" in error &&
        error.code === 11000
      ) continue;
      throw error;
    }

    try {
      await sendReminder(
        user.email,
        typeof user.name === "string" ? user.name : "",
        item,
        daysBefore,
      );
    } catch (error) {
      await reminderCollection.deleteOne({
        electronicId: reminder.electronicId,
        expiryDate: reminder.expiryDate,
        daysBefore,
      });
      throw error;
    }
  }
}

export async function startWarrantyCron() {
  if (process.env.VERCEL) {
    console.info("Warranty reminder cron disabled on Vercel serverless runtime.");
    return;
  }

  if (!process.env.RESEND_API_KEY || !process.env.EMAIL_FROM) {
    console.warn("Warranty reminder job disabled: configure RESEND_API_KEY and EMAIL_FROM.");
    return;
  }

  await reminderCollection.createIndex(
    { electronicId: 1, expiryDate: 1, daysBefore: 1 },
    { unique: true },
  );

  cron.schedule(
    "0 8 * * *",
    async () => {
      try {
        await sendForDay(30);
        await sendForDay(7);
      } catch (error) {
        console.error("Warranty reminder job failed:", error);
      }
    },
    { timezone: process.env.TZ ?? "Asia/Jakarta", noOverlap: true },
  );
}

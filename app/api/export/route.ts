import { and, asc, eq, gte, lte } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/current-user";
import { toCsv, paiseToCsvRupees } from "@/lib/csv";
import { todayBusinessDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { entries, users } from "@/lib/db/schema";

function parseDate(value: string | null, fallback: string): string {
  return value && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : fallback;
}

export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (!user) {
    return NextResponse.json({ error: "unauthorized" }, { status: 401 });
  }
  if (user.role !== "owner") {
    return NextResponse.json({ error: "forbidden" }, { status: 403 });
  }

  const url = new URL(request.url);
  const today = todayBusinessDate();
  const from = parseDate(url.searchParams.get("from"), today);
  const to = parseDate(url.searchParams.get("to"), today);
  const userId = url.searchParams.get("userId");
  const start = from <= to ? from : to;
  const end = from <= to ? to : from;

  const db = getDb();
  const filters = [
    gte(entries.businessDate, start),
    lte(entries.businessDate, end),
  ];
  if (userId) {
    filters.push(eq(entries.createdBy, userId));
  }

  const rows = await db
    .select({
      businessDate: entries.businessDate,
      userName: users.name,
      type: entries.type,
      category: entries.category,
      roomNo: entries.roomNo,
      guestName: entries.guestName,
      note: entries.note,
      amountPaise: entries.amountPaise,
      mode: entries.mode,
      settledDate: entries.settledDate,
      settledMode: entries.settledMode,
      deletedAt: entries.deletedAt,
      deleteReason: entries.deleteReason,
    })
    .from(entries)
    .innerJoin(users, eq(entries.createdBy, users.id))
    .where(and(...filters))
    .orderBy(asc(entries.businessDate), asc(entries.createdAt));

  const csv = toCsv([
    [
      "business_date",
      "user",
      "type",
      "category",
      "room_no",
      "guest_name",
      "note",
      "amount_rupees",
      "mode",
      "settled_date",
      "settled_mode",
      "cancelled",
      "cancel_reason",
    ],
    ...rows.map((row) => [
      row.businessDate,
      row.userName,
      row.type,
      row.category,
      row.roomNo ?? "",
      row.guestName ?? "",
      row.note ?? "",
      paiseToCsvRupees(row.amountPaise),
      row.mode,
      row.settledDate ?? "",
      row.settledMode ?? "",
      row.deletedAt ? "yes" : "no",
      row.deleteReason ?? "",
    ]),
  ]);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="maruti-palace-${start}-to-${end}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}

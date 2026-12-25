import { and, asc, desc, eq, isNull } from "drizzle-orm";
import { getDb } from "@/lib/db";
import { categories, dayLocks, entries } from "@/lib/db/schema";
import type { EntryType, PaymentMode } from "@/lib/entry";

export type EntryListItem = {
  id: string;
  businessDate: string;
  type: EntryType;
  category: string;
  roomNo: string | null;
  guestName: string | null;
  note: string | null;
  amountPaise: number;
  mode: PaymentMode;
  deletedAt: Date | null;
  deleteReason: string | null;
};

export type CategoryOption = {
  id: string;
  type: EntryType;
  label: string;
};

export async function listOwnEntriesForDate(input: {
  userId: string;
  businessDate: string;
  includeCancelled: boolean;
}): Promise<EntryListItem[]> {
  const db = getDb();
  const filters = [
    eq(entries.createdBy, input.userId),
    eq(entries.businessDate, input.businessDate),
  ];
  if (!input.includeCancelled) {
    filters.push(isNull(entries.deletedAt));
  }

  return db
    .select({
      id: entries.id,
      businessDate: entries.businessDate,
      type: entries.type,
      category: entries.category,
      roomNo: entries.roomNo,
      guestName: entries.guestName,
      note: entries.note,
      amountPaise: entries.amountPaise,
      mode: entries.mode,
      deletedAt: entries.deletedAt,
      deleteReason: entries.deleteReason,
    })
    .from(entries)
    .where(and(...filters))
    .orderBy(desc(entries.createdAt));
}

export async function listActiveCategories(): Promise<CategoryOption[]> {
  const db = getDb();
  return db
    .select({
      id: categories.id,
      type: categories.type,
      label: categories.label,
    })
    .from(categories)
    .where(eq(categories.isActive, true))
    .orderBy(asc(categories.type), asc(categories.sortOrder));
}

export async function getEntryById(id: string): Promise<EntryListItem | null> {
  const db = getDb();
  const [row] = await db
    .select({
      id: entries.id,
      businessDate: entries.businessDate,
      type: entries.type,
      category: entries.category,
      roomNo: entries.roomNo,
      guestName: entries.guestName,
      note: entries.note,
      amountPaise: entries.amountPaise,
      mode: entries.mode,
      deletedAt: entries.deletedAt,
      deleteReason: entries.deleteReason,
    })
    .from(entries)
    .where(eq(entries.id, id))
    .limit(1);
  return row ?? null;
}

export async function getDayLockState(businessDate: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ businessDate: dayLocks.businessDate })
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, businessDate))
    .limit(1);
  return Boolean(row);
}

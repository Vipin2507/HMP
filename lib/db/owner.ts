import { and, asc, eq, isNull, lte, or } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  dayCounts,
  entries,
  users,
  type UserRole,
} from "@/lib/db/schema";
import type { EntryType, PaymentMode } from "@/lib/entry";
import type { LedgerCount, LedgerEntry } from "@/lib/ledger";

export type OwnerUser = {
  id: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  initialFloatPaise: number;
};

export type OwnerEntry = LedgerEntry & {
  category: string;
  roomNo: string | null;
  guestName: string | null;
  note: string | null;
  deleteReason: string | null;
  createdByName: string;
};

function asDate(value: Date | string): Date {
  return value instanceof Date ? value : new Date(value);
}

export async function listOwnerUsers(): Promise<OwnerUser[]> {
  const db = getDb();
  return db
    .select({
      id: users.id,
      name: users.name,
      role: users.role,
      isActive: users.isActive,
      initialFloatPaise: users.initialFloatPaise,
    })
    .from(users)
    .orderBy(asc(users.role), asc(users.name));
}

export async function loadLedgerThrough(date: string): Promise<{
  entries: OwnerEntry[];
  counts: LedgerCount[];
  users: OwnerUser[];
}> {
  const db = getDb();
  const [userRows, entryRows, countRows] = await Promise.all([
    listOwnerUsers(),
    db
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
        createdBy: entries.createdBy,
        createdAt: entries.createdAt,
        updatedAt: entries.updatedAt,
        deletedAt: entries.deletedAt,
        deleteReason: entries.deleteReason,
        settledDate: entries.settledDate,
        settledMode: entries.settledMode,
        settledBy: entries.settledBy,
        createdByName: users.name,
      })
      .from(entries)
      .innerJoin(users, eq(entries.createdBy, users.id))
      .where(
        or(lte(entries.businessDate, date), lte(entries.settledDate, date)),
      ),
    db
      .select({
        userId: dayCounts.userId,
        businessDate: dayCounts.businessDate,
        countedPaise: dayCounts.countedPaise,
        openingOverridePaise: dayCounts.openingOverridePaise,
        countedAt: dayCounts.countedAt,
      })
      .from(dayCounts)
      .where(lte(dayCounts.businessDate, date)),
  ]);

  return {
    users: userRows,
    entries: entryRows.map((row) => ({
      ...row,
      type: row.type as EntryType,
      mode: row.mode as PaymentMode,
      createdAt: asDate(row.createdAt),
      updatedAt: asDate(row.updatedAt),
      deletedAt: row.deletedAt ? asDate(row.deletedAt) : null,
      settledMode: (row.settledMode as PaymentMode | null) ?? null,
    })),
    counts: countRows.map((row) => ({
      ...row,
      countedAt: asDate(row.countedAt),
    })),
  };
}

export async function listPendingEntries(): Promise<OwnerEntry[]> {
  const db = getDb();
  const rows = await db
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
      createdBy: entries.createdBy,
      createdAt: entries.createdAt,
      updatedAt: entries.updatedAt,
      deletedAt: entries.deletedAt,
      deleteReason: entries.deleteReason,
      settledDate: entries.settledDate,
      settledMode: entries.settledMode,
      settledBy: entries.settledBy,
      createdByName: users.name,
    })
    .from(entries)
    .innerJoin(users, eq(entries.createdBy, users.id))
    .where(
      and(
        eq(entries.mode, "pending"),
        isNull(entries.settledAt),
        isNull(entries.deletedAt),
      ),
    )
    .orderBy(asc(entries.businessDate), asc(entries.createdAt));

  return rows.map((row) => ({
    ...row,
    type: row.type as EntryType,
    mode: row.mode as PaymentMode,
    createdAt: asDate(row.createdAt),
    updatedAt: asDate(row.updatedAt),
    deletedAt: row.deletedAt ? asDate(row.deletedAt) : null,
    settledMode: (row.settledMode as PaymentMode | null) ?? null,
  }));
}

export function usersForDay(
  users: OwnerUser[],
  entries: OwnerEntry[],
  counts: LedgerCount[],
  date: string,
): OwnerUser[] {
  const activeEmployees = users.filter(
    (user) => user.role === "employee" && user.isActive,
  );
  const ids = new Set(activeEmployees.map((user) => user.id));

  for (const entry of entries) {
    if (entry.businessDate === date || entry.settledDate === date) {
      ids.add(entry.createdBy);
      if (entry.settledBy) {
        ids.add(entry.settledBy);
      }
    }
  }
  for (const count of counts) {
    if (count.businessDate === date) {
      ids.add(count.userId);
    }
  }

  return users.filter((user) => ids.has(user.id));
}

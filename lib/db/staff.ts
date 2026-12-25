import { desc, eq } from "drizzle-orm";
import { getDb } from "@/lib/db";
import {
  auditLog,
  categories,
  dayLocks,
  users,
  type UserRole,
} from "@/lib/db/schema";
import type { EntryType } from "@/lib/entry";

export type StaffUser = {
  id: string;
  name: string;
  role: UserRole;
  isActive: boolean;
  initialFloatPaise: number;
};

export type CategoryRow = {
  id: string;
  type: EntryType;
  label: string;
  sortOrder: number;
  isActive: boolean;
};

export type LockedDay = {
  businessDate: string;
  lockedAt: Date;
  lockedByName: string;
};

export type AuditRow = {
  id: string;
  action: string;
  entity: string;
  entityId: string;
  createdAt: Date;
  actorName: string;
};

export async function listStaffUsers(): Promise<StaffUser[]> {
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
    .orderBy(users.role, users.name);
}

export async function listAllCategories(): Promise<CategoryRow[]> {
  const db = getDb();
  return db
    .select({
      id: categories.id,
      type: categories.type,
      label: categories.label,
      sortOrder: categories.sortOrder,
      isActive: categories.isActive,
    })
    .from(categories)
    .orderBy(categories.type, categories.sortOrder);
}

export async function listLockedDays(): Promise<LockedDay[]> {
  const db = getDb();
  const rows = await db
    .select({
      businessDate: dayLocks.businessDate,
      lockedAt: dayLocks.lockedAt,
      lockedByName: users.name,
    })
    .from(dayLocks)
    .innerJoin(users, eq(dayLocks.lockedBy, users.id))
    .orderBy(desc(dayLocks.businessDate));
  return rows.map((row) => ({
    ...row,
    lockedAt: row.lockedAt instanceof Date ? row.lockedAt : new Date(row.lockedAt),
  }));
}

export async function listAuditRows(limit = 50): Promise<AuditRow[]> {
  const db = getDb();
  const rows = await db
    .select({
      id: auditLog.id,
      action: auditLog.action,
      entity: auditLog.entity,
      entityId: auditLog.entityId,
      createdAt: auditLog.createdAt,
      actorName: users.name,
    })
    .from(auditLog)
    .innerJoin(users, eq(auditLog.actorId, users.id))
    .orderBy(desc(auditLog.createdAt))
    .limit(limit);
  return rows.map((row) => ({
    ...row,
    createdAt:
      row.createdAt instanceof Date ? row.createdAt : new Date(row.createdAt),
  }));
}

"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth/current-user";
import { writeAudit } from "@/lib/audit";
import { todayBusinessDate } from "@/lib/dates";
import { getDb } from "@/lib/db";
import { dayCounts, dayLocks, entries } from "@/lib/db/schema";
import {
  cancelEntrySchema,
  entryFormSchema,
  saveCountSchema,
  updateEntrySchema,
} from "@/lib/entry-schema";
import { strings } from "@/lib/strings";

export type ActionResult = { ok: true } | { ok: false; error: string };

function revalidateMoneyPaths() {
  revalidatePath("/entry");
  revalidatePath("/owner");
  revalidatePath("/owner/pending");
  revalidatePath("/owner/history");
  revalidatePath("/owner/entries");
}

function snapshot(row: typeof entries.$inferSelect) {
  return {
    id: row.id,
    businessDate: row.businessDate,
    type: row.type,
    category: row.category,
    roomNo: row.roomNo,
    guestName: row.guestName,
    note: row.note,
    amountPaise: row.amountPaise,
    mode: row.mode,
    deletedAt: row.deletedAt,
    deleteReason: row.deleteReason,
  };
}

async function dayIsLocked(businessDate: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ businessDate: dayLocks.businessDate })
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, businessDate))
    .limit(1);
  return Boolean(row);
}

function resolveBusinessDate(
  role: "owner" | "employee",
  requested: string,
): string | null {
  const today = todayBusinessDate();
  if (role === "employee") {
    return today;
  }
  return requested || today;
}

export async function createEntry(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = entryFormSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.errors.generic,
    };
  }

  const businessDate = resolveBusinessDate(user.role, parsed.data.businessDate);
  if (!businessDate) {
    return { ok: false, error: strings.validation.dateRequired };
  }
  if (await dayIsLocked(businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(entries)
    .where(eq(entries.clientRequestId, parsed.data.clientRequestId))
    .limit(1);
  if (existing) {
    return { ok: true };
  }

  try {
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(entries)
        .values({
          clientRequestId: parsed.data.clientRequestId,
          businessDate,
          type: parsed.data.type,
          category: parsed.data.category,
          roomNo: parsed.data.roomNo || null,
          guestName: parsed.data.guestName || null,
          note: parsed.data.note || null,
          amountPaise: parsed.data.amountPaise,
          mode: parsed.data.mode,
          createdBy: user.id,
        })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entity: "entry",
        entityId: created.id,
        after: snapshot(created),
      });
    });
  } catch {
    const [duplicate] = await db
      .select({ id: entries.id })
      .from(entries)
      .where(eq(entries.clientRequestId, parsed.data.clientRequestId))
      .limit(1);
    if (duplicate) {
      return { ok: true };
    }
    return { ok: false, error: strings.entry.saveFailed };
  }

  revalidateMoneyPaths();
  return { ok: true };
}

export async function updateEntry(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = updateEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.errors.generic,
    };
  }

  const db = getDb();
  const [current] = await db
    .select()
    .from(entries)
    .where(eq(entries.id, parsed.data.id))
    .limit(1);
  if (!current || current.deletedAt) {
    return { ok: false, error: strings.errors.notFound };
  }

  const today = todayBusinessDate();
  if (user.role !== "owner") {
    if (current.createdBy !== user.id || current.businessDate !== today) {
      return { ok: false, error: strings.errors.forbidden };
    }
  }

  if (await dayIsLocked(current.businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(entries)
      .set({
        type: parsed.data.type,
        category: parsed.data.category,
        roomNo: parsed.data.roomNo || null,
        guestName: parsed.data.guestName || null,
        note: parsed.data.note || null,
        amountPaise: parsed.data.amountPaise,
        mode: parsed.data.mode,
        updatedAt: new Date(),
      })
      .where(eq(entries.id, current.id))
      .returning();
    await writeAudit(tx, {
      actorId: user.id,
      action: "update",
      entity: "entry",
      entityId: current.id,
      before: snapshot(current),
      after: snapshot(updated),
    });
  });

  revalidateMoneyPaths();
  return { ok: true };
}

export async function cancelEntry(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = cancelEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.validation.reasonRequired,
    };
  }

  const db = getDb();
  const [current] = await db
    .select()
    .from(entries)
    .where(eq(entries.id, parsed.data.id))
    .limit(1);
  if (!current || current.deletedAt) {
    return { ok: false, error: strings.errors.notFound };
  }

  const today = todayBusinessDate();
  if (user.role !== "owner") {
    if (current.createdBy !== user.id || current.businessDate !== today) {
      return { ok: false, error: strings.errors.forbidden };
    }
  }

  if (await dayIsLocked(current.businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(entries)
      .set({
        deletedAt: new Date(),
        deletedBy: user.id,
        deleteReason: parsed.data.reason,
        updatedAt: new Date(),
      })
      .where(and(eq(entries.id, current.id)))
      .returning();
    await writeAudit(tx, {
      actorId: user.id,
      action: "cancel",
      entity: "entry",
      entityId: current.id,
      before: snapshot(current),
      after: snapshot(updated),
    });
  });

  revalidateMoneyPaths();
  return { ok: true };
}

export async function saveCount(input: unknown): Promise<ActionResult> {
  const user = await requireUser();
  const parsed = saveCountSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.validation.amountRequired };
  }

  const businessDate = resolveBusinessDate(user.role, parsed.data.businessDate);
  if (!businessDate) {
    return { ok: false, error: strings.validation.dateRequired };
  }
  if (await dayIsLocked(businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(dayCounts)
    .where(
      and(eq(dayCounts.userId, user.id), eq(dayCounts.businessDate, businessDate)),
    )
    .limit(1);

  await db.transaction(async (tx) => {
    if (existing) {
      const [updated] = await tx
        .update(dayCounts)
        .set({
          countedPaise: parsed.data.countedPaise,
          countedAt: new Date(),
        })
        .where(eq(dayCounts.id, existing.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "update",
        entity: "day_count",
        entityId: existing.id,
        before: existing,
        after: updated,
      });
    } else {
      const [created] = await tx
        .insert(dayCounts)
        .values({
          userId: user.id,
          businessDate,
          countedPaise: parsed.data.countedPaise,
        })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "create",
        entity: "day_count",
        entityId: created.id,
        after: created,
      });
    }
  });

  revalidateMoneyPaths();
  return { ok: true };
}

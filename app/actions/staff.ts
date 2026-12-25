"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/current-user";
import { hashPin } from "@/lib/auth/password";
import { isValidPinForRole } from "@/lib/auth/pin";
import { writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { categories, dayLocks, users } from "@/lib/db/schema";
import {
  createUserSchema,
  lockDaySchema,
  resetPinSchema,
  saveCategorySchema,
  setUserActiveSchema,
  updateUserSchema,
} from "@/lib/staff-schema";
import { strings } from "@/lib/strings";
import type { ActionResult } from "@/app/actions/entries";

function revalidateStaff() {
  revalidatePath("/owner/staff");
  revalidatePath("/owner/settings");
  revalidatePath("/owner");
  revalidatePath("/entry");
  revalidatePath("/login");
}

function publicUser(row: typeof users.$inferSelect) {
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    isActive: row.isActive,
    initialFloatPaise: row.initialFloatPaise,
    sessionVersion: row.sessionVersion,
  };
}

export async function createUser(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = createUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.errors.generic,
    };
  }

  const db = getDb();
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(users)
      .values({
        name: parsed.data.name,
        role: "employee",
        pinHash: await hashPin(parsed.data.pin),
        initialFloatPaise: parsed.data.initialFloatPaise,
        isActive: true,
      })
      .returning();
    await writeAudit(tx, {
      actorId: actor.id,
      action: "create",
      entity: "user",
      entityId: created.id,
      after: publicUser(created),
    });
  });

  revalidateStaff();
  return { ok: true };
}

export async function updateUser(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = updateUserSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.validation.nameRequired,
    };
  }

  const db = getDb();
  const [current] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.id))
    .limit(1);
  if (!current) {
    return { ok: false, error: strings.errors.notFound };
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(users)
      .set({
        name: parsed.data.name,
        initialFloatPaise: parsed.data.initialFloatPaise,
      })
      .where(eq(users.id, current.id))
      .returning();
    await writeAudit(tx, {
      actorId: actor.id,
      action: "update",
      entity: "user",
      entityId: current.id,
      before: publicUser(current),
      after: publicUser(updated),
    });
  });

  revalidateStaff();
  return { ok: true };
}

export async function resetPin(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = resetPinSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.validation.pinLength };
  }

  const db = getDb();
  const [current] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.id))
    .limit(1);
  if (!current) {
    return { ok: false, error: strings.errors.notFound };
  }
  if (!isValidPinForRole(parsed.data.pin, current.role)) {
    return { ok: false, error: strings.validation.pinLength };
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(users)
      .set({
        pinHash: await hashPin(parsed.data.pin),
        sessionVersion: current.sessionVersion + 1,
        failedAttempts: 0,
        lockedUntil: null,
      })
      .where(eq(users.id, current.id))
      .returning();
    await writeAudit(tx, {
      actorId: actor.id,
      action: "reset_pin",
      entity: "user",
      entityId: current.id,
      before: publicUser(current),
      after: publicUser(updated),
    });
  });

  revalidateStaff();
  return { ok: true };
}

export async function setUserActive(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = setUserActiveSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.errors.generic };
  }

  const db = getDb();
  const [current] = await db
    .select()
    .from(users)
    .where(eq(users.id, parsed.data.id))
    .limit(1);
  if (!current) {
    return { ok: false, error: strings.errors.notFound };
  }

  if (!parsed.data.isActive && current.role === "owner") {
    const owners = await db
      .select({ id: users.id })
      .from(users)
      .where(and(eq(users.role, "owner"), eq(users.isActive, true)));
    if (owners.length <= 1) {
      return { ok: false, error: strings.staff.lastOwner };
    }
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(users)
      .set({
        isActive: parsed.data.isActive,
        sessionVersion: parsed.data.isActive
          ? current.sessionVersion
          : current.sessionVersion + 1,
      })
      .where(eq(users.id, current.id))
      .returning();
    await writeAudit(tx, {
      actorId: actor.id,
      action: parsed.data.isActive ? "activate" : "deactivate",
      entity: "user",
      entityId: current.id,
      before: publicUser(current),
      after: publicUser(updated),
    });
  });

  revalidateStaff();
  return { ok: true };
}

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = saveCategorySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.validation.categoryRequired,
    };
  }

  const db = getDb();
  if (parsed.data.id) {
    const [current] = await db
      .select()
      .from(categories)
      .where(eq(categories.id, parsed.data.id))
      .limit(1);
    if (!current) {
      return { ok: false, error: strings.errors.notFound };
    }
    await db.transaction(async (tx) => {
      const [updated] = await tx
        .update(categories)
        .set({
          label: parsed.data.label,
          type: parsed.data.type,
          isActive: parsed.data.isActive ?? current.isActive,
        })
        .where(eq(categories.id, current.id))
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "update",
        entity: "category",
        entityId: current.id,
        before: current,
        after: updated,
      });
    });
  } else {
    const existing = await db
      .select({ sortOrder: categories.sortOrder })
      .from(categories)
      .where(eq(categories.type, parsed.data.type));
    const sortOrder =
      existing.reduce((max, row) => Math.max(max, row.sortOrder), 0) + 1;
    await db.transaction(async (tx) => {
      const [created] = await tx
        .insert(categories)
        .values({
          type: parsed.data.type,
          label: parsed.data.label,
          sortOrder,
          isActive: true,
        })
        .returning();
      await writeAudit(tx, {
        actorId: actor.id,
        action: "create",
        entity: "category",
        entityId: created.id,
        after: created,
      });
    });
  }

  revalidateStaff();
  return { ok: true };
}

export async function lockDay(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = lockDaySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.validation.dateRequired };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, parsed.data.businessDate))
    .limit(1);
  if (existing) {
    return { ok: true };
  }

  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(dayLocks)
      .values({
        businessDate: parsed.data.businessDate,
        lockedBy: actor.id,
      })
      .returning();
    await writeAudit(tx, {
      actorId: actor.id,
      action: "lock",
      entity: "day_lock",
      entityId: parsed.data.businessDate,
      after: created,
    });
  });

  revalidateStaff();
  return { ok: true };
}

export async function unlockDay(input: unknown): Promise<ActionResult> {
  const actor = await requireOwner();
  const parsed = lockDaySchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: strings.validation.dateRequired };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, parsed.data.businessDate))
    .limit(1);
  if (!existing) {
    return { ok: true };
  }

  await db.transaction(async (tx) => {
    await tx
      .delete(dayLocks)
      .where(eq(dayLocks.businessDate, parsed.data.businessDate));
    await writeAudit(tx, {
      actorId: actor.id,
      action: "unlock",
      entity: "day_lock",
      entityId: parsed.data.businessDate,
      before: existing,
    });
  });

  revalidateStaff();
  return { ok: true };
}

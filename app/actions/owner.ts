"use server";

import { and, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { requireOwner } from "@/lib/auth/current-user";
import { writeAudit } from "@/lib/audit";
import { getDb } from "@/lib/db";
import { dayCounts, dayLocks, entries } from "@/lib/db/schema";
import {
  overrideOpeningSchema,
  settleEntrySchema,
} from "@/lib/entry-schema";
import { strings } from "@/lib/strings";
import type { ActionResult } from "@/app/actions/entries";

async function dayIsLocked(businessDate: string): Promise<boolean> {
  const db = getDb();
  const [row] = await db
    .select({ businessDate: dayLocks.businessDate })
    .from(dayLocks)
    .where(eq(dayLocks.businessDate, businessDate))
    .limit(1);
  return Boolean(row);
}

function revalidateOwner() {
  revalidatePath("/owner");
  revalidatePath("/owner/pending");
  revalidatePath("/owner/history");
  revalidatePath("/owner/entries");
  revalidatePath("/entry");
}

export async function settleEntry(input: unknown): Promise<ActionResult> {
  const user = await requireOwner();
  const parsed = settleEntrySchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.errors.generic,
    };
  }

  if (await dayIsLocked(parsed.data.settledDate)) {
    return { ok: false, error: strings.errors.lockedDay };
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
  if (current.mode !== "pending" || current.settledAt) {
    return { ok: false, error: strings.errors.generic };
  }
  if (await dayIsLocked(current.businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(entries)
      .set({
        settledAt: new Date(),
        settledDate: parsed.data.settledDate,
        settledMode: parsed.data.settledMode,
        settledBy: user.id,
        updatedAt: new Date(),
      })
      .where(eq(entries.id, current.id))
      .returning();
    await writeAudit(tx, {
      actorId: user.id,
      action: "settle",
      entity: "entry",
      entityId: current.id,
      before: current,
      after: updated,
    });
  });

  revalidateOwner();
  return { ok: true };
}

export async function overrideOpening(input: unknown): Promise<ActionResult> {
  const user = await requireOwner();
  const parsed = overrideOpeningSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? strings.validation.reasonRequired,
    };
  }

  if (await dayIsLocked(parsed.data.businessDate)) {
    return { ok: false, error: strings.errors.lockedDay };
  }

  const db = getDb();
  const [existing] = await db
    .select()
    .from(dayCounts)
    .where(
      and(
        eq(dayCounts.userId, parsed.data.userId),
        eq(dayCounts.businessDate, parsed.data.businessDate),
      ),
    )
    .limit(1);

  await db.transaction(async (tx) => {
    if (existing) {
      const [updated] = await tx
        .update(dayCounts)
        .set({
          openingOverridePaise: parsed.data.openingPaise,
          overrideReason: parsed.data.reason,
        })
        .where(eq(dayCounts.id, existing.id))
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "override_opening",
        entity: "day_count",
        entityId: existing.id,
        before: existing,
        after: updated,
      });
    } else {
      const [created] = await tx
        .insert(dayCounts)
        .values({
          userId: parsed.data.userId,
          businessDate: parsed.data.businessDate,
          countedPaise: null,
          openingOverridePaise: parsed.data.openingPaise,
          overrideReason: parsed.data.reason,
        })
        .returning();
      await writeAudit(tx, {
        actorId: user.id,
        action: "override_opening",
        entity: "day_count",
        entityId: created.id,
        after: created,
      });
    }
  });

  revalidateOwner();
  return { ok: true };
}

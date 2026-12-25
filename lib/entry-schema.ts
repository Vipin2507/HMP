import { z } from "zod";
import { ENTRY_TYPES, PAYMENT_MODES, modesForType } from "@/lib/entry";
import { strings } from "@/lib/strings";

export const ROOM_RENT_CATEGORY = "कमरे का किराया";

export const entryFormSchema = z
  .object({
    clientRequestId: z.string().uuid(),
    businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
    type: z.enum(ENTRY_TYPES),
    category: z.string().trim().min(1, strings.validation.categoryRequired),
    roomNo: z.string().trim().optional(),
    guestName: z.string().trim().optional(),
    note: z.string().trim().optional(),
    amountPaise: z
      .number()
      .int()
      .positive(strings.validation.amountPositive),
    mode: z.enum(PAYMENT_MODES),
  })
  .superRefine((value, ctx) => {
    if (!modesForType(value.type).includes(value.mode)) {
      ctx.addIssue({
        code: "custom",
        path: ["mode"],
        message: strings.validation.modeRequired,
      });
    }
    if (
      value.type === "income" &&
      value.category === ROOM_RENT_CATEGORY &&
      !value.roomNo
    ) {
      ctx.addIssue({
        code: "custom",
        path: ["roomNo"],
        message: strings.validation.roomRequired,
      });
    }
  });

export const updateEntrySchema = entryFormSchema.safeExtend({
  id: z.string().uuid(),
});

export const cancelEntrySchema = z.object({
  id: z.string().uuid(),
  reason: z.string().trim().min(1, strings.validation.reasonRequired),
});

export const saveCountSchema = z.object({
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  countedPaise: z.number().int().min(0),
});

export const settleEntrySchema = z.object({
  id: z.string().uuid(),
  settledDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  settledMode: z.enum(["cash", "online"]),
});

export const overrideOpeningSchema = z.object({
  userId: z.string().uuid(),
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  openingPaise: z.number().int().min(0),
  reason: z.string().trim().min(1, strings.validation.reasonRequired),
});

export type EntryFormValues = z.infer<typeof entryFormSchema>;

import { z } from "zod";
import { ENTRY_TYPES } from "@/lib/entry";
import { strings } from "@/lib/strings";

export const createUserSchema = z.object({
  name: z.string().trim().min(1, strings.validation.nameRequired),
  pin: z.string().regex(/^\d{4}$/, strings.validation.pinLength),
  initialFloatPaise: z.number().int().min(0),
});

export const updateUserSchema = z.object({
  id: z.string().uuid(),
  name: z.string().trim().min(1, strings.validation.nameRequired),
  initialFloatPaise: z.number().int().min(0),
});

export const resetPinSchema = z.object({
  id: z.string().uuid(),
  pin: z.string().regex(/^\d{4}(\d{2})?$/, strings.validation.pinLength),
});

export const setUserActiveSchema = z.object({
  id: z.string().uuid(),
  isActive: z.boolean(),
});

export const saveCategorySchema = z.object({
  id: z.string().uuid().optional(),
  type: z.enum(ENTRY_TYPES),
  label: z.string().trim().min(1, strings.validation.categoryRequired),
  isActive: z.boolean().optional(),
});

export const lockDaySchema = z.object({
  businessDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

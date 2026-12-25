export const ENTRY_TYPES = [
  "income",
  "expense",
  "from_owner",
  "to_owner",
] as const;

export type EntryType = (typeof ENTRY_TYPES)[number];

export const PAYMENT_MODES = ["cash", "online", "pending"] as const;

export type PaymentMode = (typeof PAYMENT_MODES)[number];

export function modesForType(type: EntryType): PaymentMode[] {
  if (type === "from_owner" || type === "to_owner") {
    return ["cash", "online"];
  }
  return ["cash", "online", "pending"];
}

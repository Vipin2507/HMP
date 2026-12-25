import {
  boolean,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";

export const userRoleEnum = pgEnum("user_role", ["owner", "employee"]);
export const entryTypeEnum = pgEnum("entry_type", [
  "income",
  "expense",
  "from_owner",
  "to_owner",
]);
export const paymentModeEnum = pgEnum("payment_mode", [
  "cash",
  "online",
  "pending",
]);

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  name: text("name").notNull(),
  role: userRoleEnum("role").notNull(),
  pinHash: text("pin_hash").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  initialFloatPaise: integer("initial_float_paise").notNull().default(0),
  sessionVersion: integer("session_version").notNull().default(1),
  failedAttempts: integer("failed_attempts").notNull().default(0),
  lockedUntil: timestamp("locked_until", { withTimezone: true }),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const entries = pgTable(
  "entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    clientRequestId: uuid("client_request_id").notNull(),
    businessDate: date("business_date").notNull(),
    type: entryTypeEnum("type").notNull(),
    category: text("category").notNull(),
    roomNo: text("room_no"),
    guestName: text("guest_name"),
    note: text("note"),
    amountPaise: integer("amount_paise").notNull(),
    mode: paymentModeEnum("mode").notNull(),
    settledAt: timestamp("settled_at", { withTimezone: true }),
    settledDate: date("settled_date"),
    settledMode: paymentModeEnum("settled_mode"),
    settledBy: uuid("settled_by").references(() => users.id),
    createdBy: uuid("created_by")
      .notNull()
      .references(() => users.id),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    updatedAt: timestamp("updated_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
    deletedAt: timestamp("deleted_at", { withTimezone: true }),
    deletedBy: uuid("deleted_by").references(() => users.id),
    deleteReason: text("delete_reason"),
  },
  (table) => [
    uniqueIndex("entries_client_request_id_uidx").on(table.clientRequestId),
    index("entries_business_date_created_by_idx").on(
      table.businessDate,
      table.createdBy,
    ),
    index("entries_mode_settled_at_idx").on(table.mode, table.settledAt),
  ],
);

export const dayCounts = pgTable(
  "day_counts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id),
    businessDate: date("business_date").notNull(),
    countedPaise: integer("counted_paise"),
    openingOverridePaise: integer("opening_override_paise"),
    overrideReason: text("override_reason"),
    countedAt: timestamp("counted_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    uniqueIndex("day_counts_user_id_business_date_uidx").on(
      table.userId,
      table.businessDate,
    ),
  ],
);

export const dayLocks = pgTable("day_locks", {
  businessDate: date("business_date").primaryKey(),
  lockedBy: uuid("locked_by")
    .notNull()
    .references(() => users.id),
  lockedAt: timestamp("locked_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const categories = pgTable("categories", {
  id: uuid("id").defaultRandom().primaryKey(),
  type: entryTypeEnum("type").notNull(),
  label: text("label").notNull(),
  sortOrder: integer("sort_order").notNull().default(0),
  isActive: boolean("is_active").notNull().default(true),
});

export const auditLog = pgTable("audit_log", {
  id: uuid("id").defaultRandom().primaryKey(),
  actorId: uuid("actor_id")
    .notNull()
    .references(() => users.id),
  action: text("action").notNull(),
  entity: text("entity").notNull(),
  entityId: text("entity_id").notNull(),
  before: jsonb("before"),
  after: jsonb("after"),
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
});

export const loginAttempts = pgTable(
  "login_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ip: text("ip").notNull(),
    userId: uuid("user_id").references(() => users.id),
    success: boolean("success").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    index("login_attempts_ip_created_at_idx").on(table.ip, table.createdAt),
    index("login_attempts_user_id_created_at_idx").on(
      table.userId,
      table.createdAt,
    ),
  ],
);

export type UserRole = (typeof userRoleEnum.enumValues)[number];
export type EntryType = (typeof entryTypeEnum.enumValues)[number];
export type PaymentMode = (typeof paymentModeEnum.enumValues)[number];

import { z } from "zod";

const envSchema = z.object({
  DATABASE_URL: z.string().min(1, "DATABASE_URL is required"),
  SESSION_SECRET: z
    .string()
    .min(32, "SESSION_SECRET must be at least 32 characters"),
  SEED_OWNER_NAME: z.string().min(1).optional(),
  SEED_OWNER_PIN: z
    .string()
    .regex(/^\d{6}$/, "SEED_OWNER_PIN must be 6 digits")
    .optional(),
  DATABASE_URL_UNPOOLED: z.string().min(1).optional(),
});

export type AppEnv = z.infer<typeof envSchema>;

export function validateEnv(
  source: Record<string, string | undefined> = process.env,
): AppEnv {
  const parsed = envSchema.safeParse(source);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join(".")}: ${issue.message}`)
      .join("; ");
    throw new Error(`Invalid environment: ${details}`);
  }

  if (
    source.VERCEL &&
    /localhost|127\.0\.0\.1/.test(parsed.data.DATABASE_URL)
  ) {
    throw new Error("DATABASE_URL must be a hosted Postgres URL on Vercel");
  }

  return parsed.data;
}

export function getEnv(): AppEnv {
  return validateEnv();
}

export function getMigrationDatabaseUrl(
  source: Record<string, string | undefined> = process.env,
): string {
  return source.DATABASE_URL_UNPOOLED || source.DATABASE_URL || "";
}

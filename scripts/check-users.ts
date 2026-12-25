import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const rows = await sql`
    select name, role, is_active
    from users
    order by role, name
  `;
  console.log(JSON.stringify(rows, null, 2));
  await sql.end();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

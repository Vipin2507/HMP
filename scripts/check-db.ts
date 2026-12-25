import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const encoding = await sql`show server_encoding`;
  const people = await sql`select name, role from users order by role, name`;
  const cats = await sql`select label from categories order by type, sort_order`;
  console.log(JSON.stringify({ encoding, people, cats }, null, 2));
  await sql.end();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

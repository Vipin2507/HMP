import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  await sql`
    update users
    set failed_attempts = 0, locked_until = null
    where name = 'राजू'
  `;
  const rows = await sql`
    select name, failed_attempts, locked_until
    from users
    where name = 'राजू'
  `;
  console.log(JSON.stringify(rows, null, 2));
  await sql.end();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

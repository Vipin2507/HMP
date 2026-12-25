import { config } from "dotenv";
import postgres from "postgres";

config({ path: [".env.local", ".env"], quiet: true });

async function main() {
  const sql = postgres(process.env.DATABASE_URL!, { max: 1 });
  const rows = await sql`
    select id, client_request_id, amount_paise, room_no, guest_name, category, deleted_at
    from entries
    order by created_at
  `;
  console.log(JSON.stringify(rows, null, 2));
  await sql.end();
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});

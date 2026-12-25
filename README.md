# मारुति पैलेस · रोज़ की पर्ची

Mobile-first installable PWA for daily hotel cash entries and reconciliation.

The interface is Hindi. Code, comments, and database names are English.

## Local setup

1. Copy `.env.example` to `.env.local`.
2. Set `SESSION_SECRET` to at least 32 random characters.
3. Set `SEED_OWNER_NAME` and a 6-digit `SEED_OWNER_PIN`.
4. Point `DATABASE_URL` at Postgres.

If you do not have Neon yet, start the local UTF-8 database:

```bash
npx tsx scripts/start-local-db.ts
```

Then set:

```bash
DATABASE_URL=postgresql://postgres:postgres@127.0.0.1:54329/maruti_palace
```

5. Install, migrate, and seed:

```bash
npm install
npm run db:migrate
npm run seed:owner
```

Optional development employees:

```bash
SEED_EMPLOYEE_ONE_NAME=राजू
SEED_EMPLOYEE_ONE_PIN=1234
SEED_EMPLOYEE_TWO_NAME=सीमा
SEED_EMPLOYEE_TWO_PIN=5678
npm run seed:employees
```

6. Start the app:

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Neon setup

1. Create a Neon project in the same region you will use for the app host, for example Singapore.
2. Copy the pooled connection string into `DATABASE_URL`.
3. Copy the direct connection string into `DATABASE_URL_UNPOOLED` for migrations.
4. Keep `?sslmode=require` on both URLs.

The app uses the pooled URL at runtime with prepared statements disabled.

## Migrations and seed

```bash
npm run db:generate
npm run db:migrate
npm run seed:owner
```

`seed:owner` creates the first owner and the default Hindi categories if they are missing. It does not reset an existing owner PIN.

## Checks

```bash
npm run typecheck
npm run lint
npm test
npm run build
npx playwright install chromium
npm run test:e2e
```

## Deploy on Vercel

1. Create a Neon database in Mumbai (`ap-south-1`) so it sits next to the Vercel `bom1` region.
2. Import this repo in Vercel, or run `npx vercel`.
3. Set these environment variables for Production, Preview, and Development:
   - `DATABASE_URL`: Neon pooled URL with `sslmode=require`
   - `DATABASE_URL_UNPOOLED`: Neon direct URL
   - `SESSION_SECRET`: at least 32 random characters
4. Deploy.
5. From a machine that can reach Neon, run:

```bash
npm run db:migrate
npm run seed:owner
```

`seed:owner` needs `SEED_OWNER_NAME` and a 6-digit `SEED_OWNER_PIN` in the local environment. Those seed values are not required on Vercel after the owner exists.

The Vercel build does not need a database. Runtime requests do. Do not use a localhost Postgres URL on Vercel.

Do not cache authenticated pages or money data at the CDN. The service worker caches static assets only.

## Backup

CSV export, owner only:

```bash
GET /api/export?from=2026-04-01&to=2026-04-30
```

The file starts with a UTF-8 BOM so Hindi opens correctly in Excel. Cells that start with `=`, `+`, `-`, or `@` are escaped.

Full database backup:

```bash
pg_dump "$DATABASE_URL_UNPOOLED" > maruti-palace.sql
```

Restore with `psql` against a empty database. Keep CSV exports as a second copy of the daily slips.

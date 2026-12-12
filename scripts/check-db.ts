import "dotenv/config";
import { getDb } from "../src/lib/db";

async function main() {
  const supabaseUrl = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && anonKey) {
    const headers: Record<string, string> = { apikey: anonKey };
    if (!anonKey.startsWith("sb_publishable_")) {
      headers.Authorization = `Bearer ${anonKey}`;
    }
    const res = await fetch(`${supabaseUrl}/rest/v1/`, { headers });
    console.log(`Supabase HTTPS REST endpoint (${supabaseUrl}): HTTP ${res.status}`);
  } else {
    console.log("Supabase HTTPS check skipped: SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY missing.");
  }

  const dbUrl = process.env.DATABASE_URL ?? "";
  if (!dbUrl || dbUrl.includes("<DB_PASSWORD>") || dbUrl.includes("<REGION>")) {
    console.log(
      "PostgreSQL connection pending: fill in DATABASE_URL and DIRECT_URL in local .env before running migrations."
    );
    process.exit(0);
  }

  const db = getDb();
  try {
    const ping = await db.$queryRaw<Array<{ ok: number }>>`SELECT 1 AS ok`;
    const tables = await db.$queryRaw<Array<{ table_count: bigint }>>`
      SELECT COUNT(*) AS table_count
      FROM information_schema.tables
      WHERE table_schema = 'public'
    `;
    console.log("PostgreSQL connection OK:", ping[0]?.ok === 1, "| public tables:", tables[0]?.table_count?.toString());
  } finally {
    await db.$disconnect();
  }
}

main().catch((err) => {
  console.error("Database check failed:", err instanceof Error ? err.message : String(err));
  process.exit(1);
});

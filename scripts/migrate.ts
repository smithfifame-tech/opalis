/* npm run db:migrate — applique supabase/migrations/*.sql via DATABASE_URL (connexion Postgres directe). */
import fs from 'node:fs';
import path from 'node:path';
import postgres from 'postgres';

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) { console.error('DATABASE_URL manquant. Sinon, collez supabase/migrations/001_schema.sql dans le SQL Editor de Supabase.'); process.exit(1); }
  const sql = postgres(url, { ssl: 'require', max: 1 });
  const schema = process.env.SUPABASE_SCHEMA || 'public';
  const dir = path.join(process.cwd(), 'supabase', 'migrations');
  try {
    if (schema !== 'public') await sql.unsafe(`create schema if not exists "${schema}"; set search_path to "${schema}", public;`);
    for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.sql')).sort()) {
      console.log(`→ ${f}`);
      await sql.unsafe((schema !== 'public' ? `set search_path to "${schema}", public;\n` : '') + fs.readFileSync(path.join(dir, f), 'utf8'));
    }
    console.log('Migration terminée.');
  } finally { await sql.end(); }
}
main().catch((e) => { console.error(e); process.exit(1); });

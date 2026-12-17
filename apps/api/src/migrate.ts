import { readdir, readFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { Pool } from 'pg'
import { loadConfig } from './config.ts'

async function migrate(): Promise<void> {
  const config = loadConfig()
  if (!config.databaseUrl) {
    throw new Error('Set DATABASE_URL in the local .env file before running migrations.')
  }
  const pool = new Pool({ connectionString: config.databaseUrl, max: 1 })
  const directory = resolve(dirname(fileURLToPath(import.meta.url)), '../../../db/migrations')
  try {
    await pool.query(
      'CREATE TABLE IF NOT EXISTS schema_migrations (version TEXT PRIMARY KEY, applied_at TIMESTAMPTZ NOT NULL DEFAULT now())',
    )
    const files = (await readdir(directory)).filter((file) => file.endsWith('.sql')).sort()
    for (const file of files) {
      const applied = await pool.query('SELECT 1 FROM schema_migrations WHERE version = $1', [file])
      if (applied.rowCount) continue
      const sql = await readFile(resolve(directory, file), 'utf8')
      const client = await pool.connect()
      try {
        await client.query('BEGIN')
        await client.query(sql)
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [file])
        await client.query('COMMIT')
        console.log(`Applied migration ${file}`)
      } catch {
        await client.query('ROLLBACK')
        throw new Error(`Migration failed: ${file}`)
      } finally {
        client.release()
      }
    }
  } finally {
    await pool.end()
  }
}

migrate().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'Database migration failed.')
  process.exitCode = 1
})

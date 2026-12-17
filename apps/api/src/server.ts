import { Pool } from 'pg'
import { createApp } from './app.ts'
import { loadConfig } from './config.ts'
import { logError } from './logger.ts'
import { JiraDataSource } from './jira/data-source.ts'
import { PostgresSnapshotRepository } from './persistence/snapshot-repository.ts'
import { JiraDashboardService } from './services/jira-dashboard-service.ts'
import { MockDashboardService } from './services/mock-dashboard-service.ts'

async function start(): Promise<void> {
  const config = loadConfig()
  const service =
    config.mode === 'mock' ? new MockDashboardService() : await createJiraService(config)
  const app = createApp(service, config.mode)
  const server = app.listen(config.port, '127.0.0.1', () => {
    console.log(`Dashboard API listening on http://127.0.0.1:${config.port}`)
  })

  const shutdown = (): void => {
    server.close(() => {
      void servicePool?.end()
    })
  }
  process.once('SIGINT', shutdown)
  process.once('SIGTERM', shutdown)
}

let servicePool: Pool | undefined

async function createJiraService(
  config: ReturnType<typeof loadConfig>,
): Promise<JiraDashboardService> {
  if (config.mode !== 'jira' || !config.jira || !config.databaseUrl) {
    throw new Error('Jira mode requires Jira and database settings in the local .env file.')
  }
  const pool = new Pool({ connectionString: config.databaseUrl, max: 2 })
  servicePool = pool
  try {
    await pool.query('SELECT 1 FROM dashboard_snapshot LIMIT 1')
  } catch {
    await pool.end()
    servicePool = undefined
    logError('database_not_ready', 'persistence')
    throw new Error('PostgreSQL is not ready. Start the database and run npm run db:migrate.')
  }
  return new JiraDashboardService(
    new JiraDataSource(config.jira),
    new PostgresSnapshotRepository(pool),
  )
}

start().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : 'API startup failed.')
  process.exitCode = 1
})

import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { Pool } from 'pg'
import { PostgresSnapshotRepository } from '../src/persistence/snapshot-repository.ts'
import type { DashboardData } from '@jira-dashboard/shared'

const testDatabaseUrl = process.env.TEST_DATABASE_URL

const sampleData: DashboardData = {
  board: { id: '42', name: 'Integration board' },
  sprint: {
    id: '77',
    name: 'Integration sprint',
    startDate: '2026-01-02T09:00:00.000Z',
    endDate: null,
  },
  metrics: {
    totalIssues: 1,
    completedIssues: 0,
    completionPercent: 0,
    committedPoints: 3,
    completedPoints: 0,
    unestimatedIssues: 0,
    unknownStatusIssues: 0,
  },
  burndown: { state: 'unavailable', reason: 'Incomplete history.' },
}

describe.skipIf(!testDatabaseUrl)('PostgresSnapshotRepository', () => {
  let pool: Pool
  let repository: PostgresSnapshotRepository

  beforeAll(async () => {
    pool = new Pool({ connectionString: testDatabaseUrl, max: 1 })
    const client = await pool.connect()
    try {
      await client.query(
        `CREATE TEMP TABLE dashboard_snapshot (
          slot SMALLINT PRIMARY KEY CHECK (slot = 1),
          board_id TEXT NOT NULL,
          board_name TEXT NOT NULL,
          sprint_id TEXT NOT NULL,
          sprint_name TEXT NOT NULL,
          fetched_at TIMESTAMPTZ NOT NULL,
          payload JSONB NOT NULL
        )`,
      )
    } finally {
      client.release()
    }
    repository = new PostgresSnapshotRepository(pool)
  })

  afterAll(async () => {
    await pool.end()
  })

  it('stores and atomically replaces the one latest snapshot', async () => {
    await repository.save(sampleData, '2026-01-03T10:00:00.000Z')
    const first = await repository.readLatest()
    expect(first?.data).toEqual(sampleData)

    const updatedData = {
      ...sampleData,
      sprint: { ...sampleData.sprint, id: '78', name: 'Next sprint' },
    }
    await repository.save(updatedData, '2026-02-03T10:00:00.000Z')
    const latest = await repository.readLatest()
    const count = await pool.query<{ count: string }>(
      'SELECT count(*)::text AS count FROM dashboard_snapshot',
    )

    expect(latest?.data.sprint.id).toBe('78')
    expect(latest?.refreshedAt).toBe('2026-02-03T10:00:00.000Z')
    expect(count.rows[0]?.count).toBe('1')
  })
})

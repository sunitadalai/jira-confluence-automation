import { dashboardDataSchema, type DashboardData } from '@jira-dashboard/shared'
import type { Pool } from 'pg'
import { DashboardError } from '../errors.ts'

export type StoredSnapshot = {
  data: DashboardData
  refreshedAt: string
}

export interface SnapshotStore {
  readLatest(): Promise<StoredSnapshot | null>
  save(data: DashboardData, refreshedAt: string): Promise<void>
}

export class PostgresSnapshotRepository implements SnapshotStore {
  private readonly pool: Pool

  constructor(pool: Pool) {
    this.pool = pool
  }

  async readLatest(): Promise<StoredSnapshot | null> {
    const result = await this.pool.query<{ payload: unknown; fetched_at: Date | string }>(
      'SELECT payload, fetched_at FROM dashboard_snapshot WHERE slot = 1',
    )
    const row = result.rows[0]
    if (!row) return null

    const parsed = dashboardDataSchema.safeParse(
      typeof row.payload === 'string' ? JSON.parse(row.payload) : row.payload,
    )
    if (!parsed.success) {
      throw new DashboardError('persistence', 'The stored dashboard snapshot is invalid.')
    }

    return {
      data: parsed.data,
      refreshedAt: new Date(row.fetched_at).toISOString(),
    }
  }

  async save(data: DashboardData, refreshedAt: string): Promise<void> {
    const validated = dashboardDataSchema.safeParse(data)
    if (!validated.success) {
      throw new DashboardError('persistence', 'Refusing to store an invalid dashboard snapshot.')
    }
    await this.pool.query(
      `INSERT INTO dashboard_snapshot (slot, board_id, board_name, sprint_id, sprint_name, fetched_at, payload)
       VALUES (1, $1, $2, $3, $4, $5, $6::jsonb)
       ON CONFLICT (slot) DO UPDATE SET
         board_id = EXCLUDED.board_id,
         board_name = EXCLUDED.board_name,
         sprint_id = EXCLUDED.sprint_id,
         sprint_name = EXCLUDED.sprint_name,
         fetched_at = EXCLUDED.fetched_at,
         payload = EXCLUDED.payload`,
      [
        validated.data.board.id,
        validated.data.board.name,
        validated.data.sprint.id,
        validated.data.sprint.name,
        refreshedAt,
        JSON.stringify(validated.data),
      ],
    )
  }
}

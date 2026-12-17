import type { DashboardData, DashboardResponse } from '@jira-dashboard/shared'
import { DashboardError } from '../errors.ts'
import { logError } from '../logger.ts'
import type { SnapshotStore } from '../persistence/snapshot-repository.ts'

export interface DashboardDataSource {
  loadDashboardData(): Promise<DashboardData>
}

export class JiraDashboardService {
  private readonly source: DashboardDataSource
  private readonly snapshots: SnapshotStore

  constructor(source: DashboardDataSource, snapshots: SnapshotStore) {
    this.source = source
    this.snapshots = snapshots
  }

  async refresh(): Promise<DashboardResponse> {
    try {
      const data = await this.source.loadDashboardData()
      const refreshedAt = new Date().toISOString()
      await this.snapshots.save(data, refreshedAt)
      return { state: 'fresh', mode: 'jira', data, refreshedAt }
    } catch (error) {
      const errorCode = error instanceof DashboardError ? error.code : 'internal_error'
      logError('jira_refresh_failed', errorCode)
      if (error instanceof DashboardError && error.code === 'no_active_sprint') {
        return {
          state: 'unavailable',
          mode: 'jira',
          message: error.message,
        }
      }

      try {
        const previous = await this.snapshots.readLatest()
        if (previous) {
          return {
            state: 'stale',
            mode: 'jira',
            data: previous.data,
            lastSuccessfulAt: previous.refreshedAt,
            warning: 'Jira refresh failed; showing the last successful snapshot.',
          }
        }
      } catch {
        logError('snapshot_read_failed', 'persistence')
        return {
          state: 'unavailable',
          mode: 'jira',
          message: 'Jira refresh failed and the last successful snapshot could not be read.',
        }
      }

      return {
        state: 'unavailable',
        mode: 'jira',
        message: publicMessage(error),
      }
    }
  }
}

function publicMessage(error: unknown): string {
  if (!(error instanceof DashboardError)) {
    return 'Could not load active-sprint data. Check the API logs for details.'
  }
  switch (error.code) {
    case 'jira_authentication':
      return 'Jira rejected the configured credentials. Check the local .env settings.'
    case 'jira_permission':
      return 'The configured Jira account cannot access all required board or issue data.'
    case 'field_resolution':
      return 'The story-points field could not be resolved. Check JIRA_STORY_POINTS_FIELD_ID.'
    case 'configuration':
      return error.message
    case 'no_active_sprint':
      return error.message
    default:
      return 'Could not load complete active-sprint data. Check Jira availability and permissions.'
  }
}

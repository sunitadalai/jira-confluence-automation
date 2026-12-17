import { describe, expect, it, vi } from 'vitest'
import type { DashboardData } from '@jira-dashboard/shared'
import { DashboardError } from '../src/errors.ts'
import type { SnapshotStore, StoredSnapshot } from '../src/persistence/snapshot-repository.ts'
import { JiraDashboardService } from '../src/services/jira-dashboard-service.ts'

const sampleData: DashboardData = {
  board: { id: '42', name: 'Engineering' },
  sprint: {
    id: '77',
    name: 'Sprint',
    startDate: '2026-01-02T09:00:00.000Z',
    endDate: null,
  },
  metrics: {
    totalIssues: 1,
    completedIssues: 1,
    completionPercent: 100,
    committedPoints: 3,
    completedPoints: 3,
    unestimatedIssues: 0,
    unknownStatusIssues: 0,
  },
  burndown: { state: 'unavailable', reason: 'Incomplete history.' },
}

const previousSnapshot: StoredSnapshot = {
  data: sampleData,
  refreshedAt: '2026-01-03T10:00:00.000Z',
}

describe('JiraDashboardService', () => {
  it('keeps the previous snapshot explicitly stale after a failed refresh', async () => {
    const source = {
      loadDashboardData: vi
        .fn()
        .mockRejectedValue(new DashboardError('jira_unavailable', 'failed')),
    }
    const snapshots: SnapshotStore = {
      readLatest: vi.fn().mockResolvedValue(previousSnapshot),
      save: vi.fn(),
    }
    const service = new JiraDashboardService(source, snapshots)

    const response = await service.refresh()

    expect(response).toMatchObject({
      state: 'stale',
      mode: 'jira',
      data: sampleData,
      lastSuccessfulAt: previousSnapshot.refreshedAt,
    })
    expect(snapshots.save).not.toHaveBeenCalled()
  })

  it('returns an unavailable state if refresh fails before any good snapshot exists', async () => {
    const source = {
      loadDashboardData: vi.fn().mockRejectedValue(new DashboardError('jira_permission', 'failed')),
    }
    const snapshots: SnapshotStore = {
      readLatest: vi.fn().mockResolvedValue(null),
      save: vi.fn(),
    }
    const service = new JiraDashboardService(source, snapshots)

    const response = await service.refresh()

    expect(response).toMatchObject({ state: 'unavailable', mode: 'jira' })
  })

  it('does not present a previous sprint as current when no active sprint exists', async () => {
    const source = {
      loadDashboardData: vi
        .fn()
        .mockRejectedValue(new DashboardError('no_active_sprint', 'No active sprint.')),
    }
    const snapshots: SnapshotStore = {
      readLatest: vi.fn().mockResolvedValue(previousSnapshot),
      save: vi.fn(),
    }
    const service = new JiraDashboardService(source, snapshots)

    const response = await service.refresh()

    expect(response).toMatchObject({ state: 'unavailable', message: 'No active sprint.' })
    expect(snapshots.readLatest).not.toHaveBeenCalled()
  })

  it('does not replace a good snapshot if persistence of new data fails', async () => {
    const source = { loadDashboardData: vi.fn().mockResolvedValue(sampleData) }
    const snapshots: SnapshotStore = {
      readLatest: vi.fn().mockResolvedValue(previousSnapshot),
      save: vi.fn().mockRejectedValue(new Error('database unavailable')),
    }
    const service = new JiraDashboardService(source, snapshots)

    const response = await service.refresh()

    expect(response).toMatchObject({ state: 'stale', data: sampleData })
    expect(snapshots.save).toHaveBeenCalledOnce()
  })
})

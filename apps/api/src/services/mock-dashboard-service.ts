import type { DashboardResponse, DashboardData } from '@jira-dashboard/shared'

const mockData: DashboardData = {
  board: { id: '42', name: 'Sample Engineering Board' },
  sprint: {
    id: '108',
    name: 'Sample Sprint',
    startDate: '2026-12-08T09:00:00.000Z',
    endDate: '2026-12-22T17:00:00.000Z',
  },
  metrics: {
    totalIssues: 10,
    completedIssues: 6,
    completionPercent: 60,
    committedPoints: 42.5,
    completedPoints: 26.5,
    unestimatedIssues: 1,
    unknownStatusIssues: 0,
  },
  burndown: {
    state: 'available',
    points: [
      { day: '2026-12-08', remainingPoints: 42.5 },
      { day: '2026-12-09', remainingPoints: 39 },
      { day: '2026-12-10', remainingPoints: 35.5 },
      { day: '2026-12-11', remainingPoints: 31 },
      { day: '2026-12-12', remainingPoints: 31 },
      { day: '2026-12-13', remainingPoints: 26.5 },
    ],
  },
}

export class MockDashboardService {
  async refresh(): Promise<DashboardResponse> {
    return {
      state: 'fresh',
      mode: 'mock',
      data: structuredClone(mockData),
      refreshedAt: new Date().toISOString(),
    }
  }
}

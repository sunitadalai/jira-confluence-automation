import { describe, expect, it } from 'vitest'
import { dashboardResponseSchema } from '@jira-dashboard/shared'

const validResponse = {
  state: 'fresh',
  mode: 'mock',
  refreshedAt: '2026-12-17T12:00:00.000Z',
  data: {
    board: { id: '42', name: 'Engineering' },
    sprint: {
      id: '108',
      name: 'Sprint Alpha',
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
      points: [{ day: '2026-12-15', remainingPoints: 16 }],
    },
  },
}

describe('dashboard response contract', () => {
  it('accepts a complete normalized dashboard response', () => {
    expect(dashboardResponseSchema.safeParse(validResponse).success).toBe(true)
  })

  it('rejects malformed or incomplete metric and burndown data', () => {
    const invalid = structuredClone(validResponse)
    invalid.data.metrics.completionPercent = 140
    invalid.data.burndown.points[0].day = 'not-a-date'

    expect(dashboardResponseSchema.safeParse(invalid).success).toBe(false)
  })
})

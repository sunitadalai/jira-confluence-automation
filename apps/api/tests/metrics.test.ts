import { describe, expect, it } from 'vitest'
import { calculateBurndown } from '../src/metrics/burndown.ts'
import { calculateMetrics } from '../src/metrics/calculate.ts'

describe('calculateMetrics', () => {
  it('excludes Epics, includes sub-tasks, and omits invalid estimates', () => {
    const metrics = calculateMetrics([
      { issueType: 'Story', statusCategory: 'Done', storyPoints: 3.5 },
      { issueType: 'Sub-task', statusCategory: 'In Progress', storyPoints: 2 },
      { issueType: 'Bug', statusCategory: null, storyPoints: null },
      { issueType: 'Epic', statusCategory: 'Done', storyPoints: 100 },
      { issueType: 'Task', statusCategory: 'Done', storyPoints: -2 },
    ])

    expect(metrics).toEqual({
      totalIssues: 4,
      completedIssues: 2,
      completionPercent: 50,
      committedPoints: 5.5,
      completedPoints: 3.5,
      unestimatedIssues: 2,
      unknownStatusIssues: 1,
    })
  })

  it('returns a null completion percentage when there are no eligible issues', () => {
    const metrics = calculateMetrics([
      { issueType: 'Epic', statusCategory: 'Done', storyPoints: 8 },
    ])
    expect(metrics.totalIssues).toBe(0)
    expect(metrics.completionPercent).toBeNull()
  })
})

describe('calculateBurndown', () => {
  it('reconstructs actual daily remaining points and excludes Epics', () => {
    const result = calculateBurndown({
      startAt: '2026-01-02T09:00:00.000Z',
      endAt: '2026-01-05T17:00:00.000Z',
      sprintId: '77',
      membershipComplete: true,
      issues: [
        {
          id: '1',
          issueType: 'Story',
          statusCategory: 'Done',
          storyPoints: 3,
          changes: [
            {
              changedAt: '2026-01-01T10:00:00.000Z',
              field: 'sprint',
              from: null,
              to: 77,
            },
            {
              changedAt: '2026-01-03T12:00:00.000Z',
              field: 'points',
              from: 5,
              to: 3,
            },
            {
              changedAt: '2026-01-04T12:00:00.000Z',
              field: 'status',
              from: 'In Progress',
              to: 'Done',
            },
          ],
        },
        {
          id: '2',
          issueType: 'Epic',
          statusCategory: 'In Progress',
          storyPoints: 100,
          changes: [],
        },
      ],
    })

    expect(result.state).toBe('available')
    if (result.state === 'available') {
      expect(result.points.map((point) => point.remainingPoints)).toEqual([5, 3, 0, 0])
    }
  })

  it('refuses to calculate when membership completeness is unknown', () => {
    const result = calculateBurndown({
      startAt: '2026-01-02T09:00:00.000Z',
      endAt: '2026-01-03T17:00:00.000Z',
      sprintId: '77',
      membershipComplete: false,
      issues: [],
    })

    expect(result.state).toBe('unavailable')
  })

  it('reflects scope additions and reopened work in actual daily remaining points', () => {
    const result = calculateBurndown({
      startAt: '2026-01-02T09:00:00.000Z',
      endAt: '2026-01-06T17:00:00.000Z',
      sprintId: '77',
      membershipComplete: true,
      issues: [
        {
          id: 'reopened',
          issueType: 'Story',
          statusCategory: 'In Progress',
          storyPoints: 5,
          changes: [
            { changedAt: '2026-01-01T10:00:00.000Z', field: 'sprint', from: null, to: 77 },
            {
              changedAt: '2026-01-04T12:00:00.000Z',
              field: 'status',
              from: 'In Progress',
              to: 'Done',
            },
            {
              changedAt: '2026-01-05T12:00:00.000Z',
              field: 'status',
              from: 'Done',
              to: 'In Progress',
            },
          ],
        },
        {
          id: 'added-to-scope',
          issueType: 'Task',
          statusCategory: 'In Progress',
          storyPoints: 2,
          changes: [{ changedAt: '2026-01-03T12:00:00.000Z', field: 'sprint', from: null, to: 77 }],
        },
      ],
    })

    expect(result.state).toBe('available')
    if (result.state === 'available') {
      expect(result.points.map((point) => point.remainingPoints)).toEqual([5, 7, 2, 7, 7])
    }
  })

  it('returns a zero series for a complete empty sprint', () => {
    const result = calculateBurndown({
      startAt: '2026-01-02T09:00:00.000Z',
      endAt: '2026-01-03T17:00:00.000Z',
      sprintId: '77',
      membershipComplete: true,
      issues: [],
    })

    expect(result.state).toBe('available')
    if (result.state === 'available') {
      expect(result.points.every((point) => point.remainingPoints === 0)).toBe(true)
    }
  })
})

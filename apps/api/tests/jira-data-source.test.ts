import { describe, expect, it, vi } from 'vitest'
import type { AppConfig } from '../src/config.ts'
import { JiraDataSource } from '../src/jira/data-source.ts'

const jiraConfig: NonNullable<AppConfig['jira']> = {
  baseUrl: 'https://jira.example.test',
  email: 'owner@example.test',
  apiToken: 'test-token',
  boardId: '42',
}

function createFetcher(
  options: {
    includeSprintField?: boolean
    sprintName?: string
    paginateIssues?: boolean
    ambiguousPointsField?: boolean
    noActiveSprint?: boolean
    omitPointsField?: boolean
    boardListId?: number
    boardListName?: string
    incompleteIssuePagination?: boolean
  } = {},
) {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = new URL(String(input))
    const path = url.pathname
    let payload: unknown

    if (path === '/rest/api/3/field') {
      payload = [
        ...(options.omitPointsField ? [] : [{ id: 'customfield_points', name: 'Story Points' }]),
        ...(options.ambiguousPointsField
          ? [{ id: 'customfield_other', name: 'story point estimate' }]
          : []),
        ...(options.includeSprintField === false
          ? []
          : [{ id: 'customfield_sprint', name: 'Sprint' }]),
      ]
    } else if (path === '/rest/agile/1.0/board/42') {
      payload = { id: 42, name: 'Engineering' }
    } else if (path === '/rest/agile/1.0/board') {
      payload = {
        values: [{ id: options.boardListId ?? 42, name: options.boardListName ?? 'Engineering' }],
        isLast: true,
        total: 1,
      }
    } else if (path === '/rest/agile/1.0/board/42/sprint') {
      payload = {
        values: options.noActiveSprint
          ? []
          : [
              {
                id: 77,
                name: options.sprintName ?? 'Sprint 77',
                state: 'active',
                startDate: '2026-01-02T09:00:00.000Z',
                endDate: '2026-01-05T17:00:00.000Z',
              },
            ],
        isLast: true,
        total: options.noActiveSprint ? 0 : 1,
      }
    } else if (path === '/rest/software/1.0/sprint/77/issue') {
      const issues = [
        {
          id: '1001',
          key: 'ENG-1',
          fields: {
            issuetype: { name: 'Story', subtask: false },
            status: { id: '2', name: 'Done', statusCategory: { name: 'Done' } },
            created: '2025-12-01T10:00:00.000Z',
            customfield_points: 3,
            customfield_sprint: { id: 77, name: 'Sprint 77' },
          },
        },
        {
          id: '1002',
          key: 'ENG-2',
          fields: {
            issuetype: { name: 'Epic', subtask: false },
            status: { id: '1', name: 'Open', statusCategory: { name: 'To Do' } },
            created: '2025-12-01T10:00:00.000Z',
            customfield_points: 100,
            customfield_sprint: { id: 77, name: 'Sprint 77' },
          },
        },
      ]
      const token = url.searchParams.get('nextPageToken')
      payload = options.incompleteIssuePagination
        ? { isLast: false, issues: [issues[0]] }
        : options.paginateIssues
          ? token
            ? { isLast: true, issues: [issues[1]] }
            : { isLast: false, nextPageToken: 'issue-page-2', issues: [issues[0]] }
          : { isLast: true, issues }
    } else if (path === '/rest/api/3/changelog/bulkfetch') {
      payload = {
        issueChangeLogs: [
          {
            issueId: '1001',
            changeHistories: [
              {
                created: '2026-01-01T10:00:00.000Z',
                items: [
                  {
                    fieldId: 'customfield_sprint',
                    from: null,
                    to: 77,
                    fromString: null,
                    toString: 'Sprint 77',
                  },
                ],
              },
              {
                created: '2026-01-03T12:00:00.000Z',
                items: [
                  {
                    fieldId: 'customfield_points',
                    fromString: '5',
                    toString: '3',
                  },
                ],
              },
              {
                created: '2026-01-04T12:00:00.000Z',
                items: [
                  {
                    fieldId: 'status',
                    fromString: 'In Progress',
                    toString: 'Done',
                  },
                ],
              },
            ],
          },
          {
            issueId: '1002',
            changeHistories: [
              {
                created: '2026-01-01T10:00:00.000Z',
                items: [
                  {
                    fieldId: 'customfield_sprint',
                    from: null,
                    to: 77,
                    fromString: null,
                    toString: 'Sprint 77',
                  },
                ],
              },
            ],
          },
        ],
      }
    } else if (path === '/rest/api/3/status') {
      payload = [
        { id: '1', name: 'Open', statusCategory: { name: 'To Do' } },
        { id: '2', name: 'Done', statusCategory: { name: 'Done' } },
        { id: '3', name: 'In Progress', statusCategory: { name: 'In Progress' } },
      ]
    } else {
      throw new Error(`Unexpected Jira request ${path}`)
    }

    return new Response(JSON.stringify(payload), {
      status: 200,
      headers: { 'Content-Type': 'application/json' },
    })
  })
}

describe('JiraDataSource', () => {
  it('loads all metrics and derives a real history-backed burndown', async () => {
    const fetcher = createFetcher()
    const source = new JiraDataSource(jiraConfig, fetcher)

    const data = await source.loadDashboardData()

    expect(data.board).toEqual({ id: '42', name: 'Engineering' })
    expect(data.metrics).toEqual({
      totalIssues: 1,
      completedIssues: 1,
      completionPercent: 100,
      committedPoints: 3,
      completedPoints: 3,
      unestimatedIssues: 0,
      unknownStatusIssues: 0,
    })
    expect(data.burndown.state).toBe('available')
    if (data.burndown.state === 'available') {
      expect(data.burndown.points.map((point) => point.remainingPoints)).toEqual([5, 3, 0, 0])
    }
    expect(
      fetcher.mock.calls.some(([input]) => String(input).includes('/rest/software/1.0/')),
    ).toBe(true)
    expect(
      fetcher.mock.calls.some(([input]) =>
        String(input).includes('/rest/agile/1.0/sprint/77/issue'),
      ),
    ).toBe(false)
  })

  it('keeps point metrics while marking burndown unavailable when sprint history cannot be established', async () => {
    const source = new JiraDataSource(jiraConfig, createFetcher({ includeSprintField: false }))

    const data = await source.loadDashboardData()

    expect(data.metrics.committedPoints).toBe(3)
    expect(data.burndown.state).toBe('unavailable')
  })

  it('follows token pagination until every sprint issue page is loaded', async () => {
    const fetcher = createFetcher({ paginateIssues: true })
    const source = new JiraDataSource(jiraConfig, fetcher)

    const data = await source.loadDashboardData()
    const issueRequests = fetcher.mock.calls.filter(([input]) =>
      String(input).includes('/rest/software/1.0/'),
    )

    expect(issueRequests).toHaveLength(2)
    expect(String(issueRequests[1][0])).toContain('nextPageToken=issue-page-2')
    expect(data.metrics.totalIssues).toBe(1)
  })

  it('reports an explicit no-active-sprint result', async () => {
    const source = new JiraDataSource(jiraConfig, createFetcher({ noActiveSprint: true }))

    await expect(source.loadDashboardData()).rejects.toMatchObject({ code: 'no_active_sprint' })
  })

  it('resolves board names case-insensitively and rejects conflicting selectors', async () => {
    const nameOnly = new JiraDataSource(
      { ...jiraConfig, boardId: undefined, boardName: 'engineering' },
      createFetcher(),
    )
    await expect(nameOnly.loadDashboardData()).resolves.toMatchObject({
      board: { id: '42', name: 'Engineering' },
    })

    const conflicting = new JiraDataSource(
      { ...jiraConfig, boardName: 'Engineering' },
      createFetcher({ boardListId: 43 }),
    )
    await expect(conflicting.loadDashboardData()).rejects.toMatchObject({ code: 'configuration' })
  })

  it('rejects incomplete sprint issue pagination instead of returning partial metrics', async () => {
    const source = new JiraDataSource(
      jiraConfig,
      createFetcher({ incompleteIssuePagination: true }),
    )

    await expect(source.loadDashboardData()).rejects.toMatchObject({ code: 'incomplete_data' })
  })

  it('allows an explicit field override when automatic names are ambiguous', async () => {
    const source = new JiraDataSource(
      { ...jiraConfig, storyPointsFieldId: 'customfield_points' },
      createFetcher({ ambiguousPointsField: true }),
    )

    const data = await source.loadDashboardData()

    expect(data.metrics.committedPoints).toBe(3)
  })

  it('fails clearly when automatic story-point field detection is ambiguous', async () => {
    const source = new JiraDataSource(jiraConfig, createFetcher({ ambiguousPointsField: true }))

    await expect(source.loadDashboardData()).rejects.toMatchObject({ code: 'field_resolution' })
  })

  it('fails clearly when no story-points field is available', async () => {
    const source = new JiraDataSource(jiraConfig, createFetcher({ omitPointsField: true }))

    await expect(source.loadDashboardData()).rejects.toMatchObject({ code: 'field_resolution' })
  })
})

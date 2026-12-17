import type { DashboardData } from '@jira-dashboard/shared'
import { z } from 'zod'
import type { AppConfig } from '../config.ts'
import { DashboardError } from '../errors.ts'
import { calculateBurndown, type BurndownChange } from '../metrics/burndown.ts'
import { calculateMetrics } from '../metrics/calculate.ts'
import { logError } from '../logger.ts'
import { JiraClient } from './client.ts'

const idSchema = z.union([z.string(), z.number()]).transform(String)
const boardSchema = z.object({ id: idSchema, name: z.string().min(1) })
const sprintSchema = z.object({
  id: idSchema,
  name: z.string().min(1),
  state: z.string(),
  startDate: z.string().optional(),
  endDate: z.string().optional(),
})
const fieldSchema = z.object({ id: z.string(), name: z.string() })
const issueSchema = z.object({
  id: z.string(),
  key: z.string(),
  fields: z.record(z.string(), z.unknown()),
})
const changelogItemSchema = z.object({
  fieldId: z.string().optional(),
  field: z.string().optional(),
  from: z.union([z.string(), z.number()]).nullable().optional(),
  to: z.union([z.string(), z.number()]).nullable().optional(),
  fromString: z.string().nullable().optional(),
  toString: z.string().nullable().optional(),
})

type JiraField = z.infer<typeof fieldSchema>
type NormalizedIssue = {
  id: string
  issueType: string
  statusCategory: string | null
  storyPoints: number | null
  createdAt: string | null
  history: BurndownChange[]
}

export class JiraDataSource {
  private readonly client: JiraClient
  private readonly config: NonNullable<AppConfig['jira']>

  constructor(
    config: NonNullable<AppConfig['jira']>,
    fetcher: typeof fetch = fetch,
    sleep?: (milliseconds: number) => Promise<void>,
  ) {
    this.config = config
    this.client = new JiraClient(config.baseUrl, config.email, config.apiToken, fetcher, sleep)
  }

  async loadDashboardData(): Promise<DashboardData> {
    const fields = await this.getFields()
    const storyPointsFieldId = resolveStoryPointsField(fields, this.config.storyPointsFieldId)
    const sprintFieldId = findUniqueFieldId(fields, 'sprint')
    const board = await this.resolveBoard()
    const sprint = await this.getActiveSprint(board.id)
    const issueFieldIds = ['issuetype', 'status', 'created', storyPointsFieldId]
    if (sprintFieldId) issueFieldIds.push(sprintFieldId)
    const issues = await this.getSprintIssues(sprint.id, issueFieldIds)
    const historyByIssue = sprintFieldId
      ? await this.getIssueHistories(
          issues.map((issue) => issue.id),
          ['status', storyPointsFieldId, sprintFieldId],
        )
      : new Map<string, BurndownChange[]>()
    const statusCategories = await this.getStatusCategories()
    const normalized = issues.map((issue) =>
      normalizeIssue(
        issue,
        storyPointsFieldId,
        historyByIssue.get(issue.id) ?? [],
        statusCategories,
      ),
    )
    const metrics = calculateMetrics(normalized)
    const startDate = parseDate(sprint.startDate)
    const endDate = parseDate(sprint.endDate)
    const now = new Date()
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
    const currentEnd = endDate && endDate < todayStart ? endDate : todayStart
    const membershipComplete =
      sprintFieldId !== null &&
      startDate !== null &&
      statusCategories.size > 0 &&
      normalized.every((issue) => membershipIsStable(issue, sprint.id, startDate))
    const burndown =
      startDate && currentEnd >= startDate
        ? calculateBurndown({
            startAt: startDate.toISOString(),
            endAt: currentEnd.toISOString(),
            sprintId: sprint.id,
            membershipComplete,
            issues: normalized.map((issue) => ({
              id: issue.id,
              issueType: issue.issueType,
              statusCategory: issue.statusCategory,
              storyPoints: issue.storyPoints,
              changes: issue.history,
            })),
          })
        : {
            state: 'unavailable' as const,
            reason: 'Jira did not provide valid active-sprint dates.',
          }

    return {
      board: { id: board.id, name: board.name },
      sprint: {
        id: sprint.id,
        name: sprint.name,
        startDate: startDate?.toISOString() ?? now.toISOString(),
        endDate: endDate?.toISOString() ?? null,
      },
      metrics,
      burndown,
    }
  }

  private async getFields(): Promise<JiraField[]> {
    const response = await this.client.request<unknown>('/rest/api/3/field')
    const parsed = z.array(fieldSchema).safeParse(response)
    if (!parsed.success) {
      throw new DashboardError('jira_invalid_response', 'Jira returned invalid field metadata.')
    }
    return parsed.data
  }

  private async resolveBoard(): Promise<z.infer<typeof boardSchema>> {
    const byId = this.config.boardId ? await this.getBoardById(this.config.boardId) : null
    if (!this.config.boardName) {
      if (!byId) throw new DashboardError('configuration', 'Configure a Jira board ID or name.')
      return byId
    }

    const boardName = this.config.boardName
    const matchingBoards = await this.getAllBoards().then((boards) =>
      boards.filter((board) => board.name.trim().toLowerCase() === boardName.trim().toLowerCase()),
    )
    if (matchingBoards.length !== 1) {
      throw new DashboardError(
        'configuration',
        matchingBoards.length === 0
          ? 'The configured Jira board name was not found.'
          : 'The configured Jira board name is ambiguous; configure its ID.',
      )
    }
    if (byId && byId.id !== matchingBoards[0].id) {
      throw new DashboardError(
        'configuration',
        'The configured board ID and name refer to different boards.',
      )
    }
    return byId ?? matchingBoards[0]
  }

  private async getBoardById(id: string): Promise<z.infer<typeof boardSchema>> {
    const response = await this.client.request<unknown>(
      `/rest/agile/1.0/board/${encodeURIComponent(id)}`,
    )
    const parsed = boardSchema.safeParse(response)
    if (!parsed.success) {
      throw new DashboardError('jira_invalid_response', 'Jira returned invalid board details.')
    }
    return parsed.data
  }

  private async getAllBoards(): Promise<z.infer<typeof boardSchema>[]> {
    const boards: z.infer<typeof boardSchema>[] = []
    const pageSize = 50
    for (let startAt = 0, pageCount = 0; pageCount < 1000; pageCount += 1) {
      const query = new URLSearchParams({ startAt: String(startAt), maxResults: String(pageSize) })
      const response = await this.client.request<unknown>(`/rest/agile/1.0/board?${query}`)
      const page = z
        .object({
          values: z.array(boardSchema),
          isLast: z.boolean().optional(),
          total: z.number().optional(),
        })
        .safeParse(response)
      if (!page.success) {
        throw new DashboardError('jira_invalid_response', 'Jira returned invalid board pagination.')
      }
      boards.push(...page.data.values)
      if (page.data.isLast === true) return boards
      if (page.data.values.length === 0) {
        throw new DashboardError(
          'incomplete_data',
          'Jira board pagination ended before completion.',
        )
      }
      startAt += page.data.values.length
      if (page.data.isLast === undefined && page.data.total === undefined) {
        throw new DashboardError(
          'incomplete_data',
          'Jira did not provide board pagination metadata.',
        )
      }
      if (page.data.total !== undefined && startAt >= page.data.total) return boards
    }
    throw new DashboardError('incomplete_data', 'Jira returned too many board pages.')
  }

  private async getActiveSprint(boardId: string): Promise<z.infer<typeof sprintSchema>> {
    const sprints: z.infer<typeof sprintSchema>[] = []
    const pageSize = 50
    for (let startAt = 0, pageCount = 0; pageCount < 1000; pageCount += 1) {
      const query = new URLSearchParams({
        state: 'active',
        startAt: String(startAt),
        maxResults: String(pageSize),
      })
      const response = await this.client.request<unknown>(
        `/rest/agile/1.0/board/${encodeURIComponent(boardId)}/sprint?${query}`,
      )
      const page = z
        .object({
          values: z.array(sprintSchema),
          isLast: z.boolean().optional(),
          total: z.number().optional(),
        })
        .safeParse(response)
      if (!page.success) {
        throw new DashboardError(
          'jira_invalid_response',
          'Jira returned invalid sprint pagination.',
        )
      }
      sprints.push(...page.data.values)
      if (
        page.data.isLast === true ||
        (page.data.total !== undefined && startAt + page.data.values.length >= page.data.total)
      ) {
        break
      }
      if (
        page.data.values.length === 0 ||
        (page.data.isLast === undefined && page.data.total === undefined)
      ) {
        throw new DashboardError(
          'incomplete_data',
          'Jira sprint pagination could not be completed.',
        )
      }
      startAt += page.data.values.length
    }
    if (sprints.length === 0) {
      throw new DashboardError(
        'no_active_sprint',
        'The configured Jira board has no active sprint.',
      )
    }
    if (sprints.length !== 1) {
      throw new DashboardError(
        'incomplete_data',
        'Jira returned multiple active sprints for the configured board.',
      )
    }
    return sprints[0]
  }

  private async getSprintIssues(
    sprintId: string,
    fieldIds: string[],
  ): Promise<z.infer<typeof issueSchema>[]> {
    const issues: z.infer<typeof issueSchema>[] = []
    const seenTokens = new Set<string>()
    let nextPageToken: string | undefined
    for (let pageCount = 0; pageCount < 1000; pageCount += 1) {
      const query = new URLSearchParams({ maxResults: '100', fields: fieldIds.join(',') })
      if (nextPageToken) query.set('nextPageToken', nextPageToken)
      const response = await this.client.request<unknown>(
        `/rest/software/1.0/sprint/${encodeURIComponent(sprintId)}/issue?${query}`,
      )
      const page = z
        .object({
          issues: z.array(issueSchema),
          isLast: z.boolean(),
          nextPageToken: z.string().optional(),
        })
        .safeParse(response)
      if (!page.success) {
        throw new DashboardError(
          'jira_invalid_response',
          'Jira returned invalid sprint issue pagination.',
        )
      }
      issues.push(...page.data.issues)
      if (page.data.isLast) break
      if (!page.data.nextPageToken || seenTokens.has(page.data.nextPageToken)) {
        throw new DashboardError('incomplete_data', 'Jira sprint issue pagination is incomplete.')
      }
      seenTokens.add(page.data.nextPageToken)
      nextPageToken = page.data.nextPageToken
      if (pageCount === 999) {
        throw new DashboardError('incomplete_data', 'Jira returned too many sprint issue pages.')
      }
    }
    const ids = issues.map((issue) => issue.id)
    if (new Set(ids).size !== ids.length) {
      throw new DashboardError('incomplete_data', 'Jira returned duplicate sprint issues.')
    }
    return issues
  }

  private async getIssueHistories(
    issueIds: string[],
    fieldIds: string[],
  ): Promise<Map<string, BurndownChange[]>> {
    const histories = new Map<string, BurndownChange[]>()
    for (let offset = 0; offset < issueIds.length; offset += 1000) {
      const batch = issueIds.slice(offset, offset + 1000)
      const seenTokens = new Set<string>()
      let nextPageToken: string | undefined
      for (let pageCount = 0; pageCount < 1000; pageCount += 1) {
        const response = await this.client.request<unknown>('/rest/api/3/changelog/bulkfetch', {
          method: 'POST',
          body: {
            issueIdsOrKeys: batch,
            fieldIds,
            maxResults: 1000,
            ...(nextPageToken ? { nextPageToken } : {}),
          },
        })
        const page = z
          .object({
            issueChangeLogs: z.array(
              z.object({
                issueId: idSchema,
                changeHistories: z.array(
                  z.object({
                    created: z.union([z.string(), z.number()]),
                    items: z.array(changelogItemSchema),
                  }),
                ),
              }),
            ),
            nextPageToken: z.string().optional(),
          })
          .safeParse(response)
        if (!page.success) {
          throw new DashboardError('jira_invalid_response', 'Jira returned invalid changelog data.')
        }
        for (const issueLog of page.data.issueChangeLogs) {
          const current = histories.get(issueLog.issueId) ?? []
          current.push(
            ...issueLog.changeHistories.flatMap((history) =>
              history.items.flatMap((item) => {
                const fieldId = item.fieldId ?? item.field
                const field: BurndownChange['field'] | null =
                  fieldId === 'status'
                    ? 'status'
                    : fieldIds.includes(fieldId ?? '') && fieldId !== 'status'
                      ? fieldId === fieldIds[1]
                        ? 'points'
                        : 'sprint'
                      : null
                if (!field) return []
                const created = history.created
                const timestamp =
                  typeof created === 'number'
                    ? new Date(created < 10_000_000_000 ? created * 1000 : created).toISOString()
                    : new Date(created).toISOString()
                return [
                  {
                    changedAt: timestamp,
                    field,
                    from:
                      field === 'sprint'
                        ? (item.from ?? item.fromString ?? null)
                        : (item.fromString ?? item.from ?? null),
                    to:
                      field === 'sprint'
                        ? (item.to ?? item.toString ?? null)
                        : (item.toString ?? item.to ?? null),
                  },
                ]
              }),
            ),
          )
          histories.set(issueLog.issueId, current)
        }
        const token = page.data.nextPageToken
        if (!token) break
        if (seenTokens.has(token)) {
          throw new DashboardError(
            'incomplete_data',
            'Jira changelog pagination repeated a page token.',
          )
        }
        seenTokens.add(token)
        nextPageToken = token
        if (pageCount === 999) {
          throw new DashboardError('incomplete_data', 'Jira returned too many changelog pages.')
        }
      }
    }
    return histories
  }

  private async getStatusCategories(): Promise<Map<string, string>> {
    try {
      const response = await this.client.request<unknown>('/rest/api/3/status')
      const parsed = z
        .array(
          z.object({
            id: z.string().optional(),
            name: z.string(),
            statusCategory: z.object({ name: z.string() }).optional(),
          }),
        )
        .safeParse(response)
      if (!parsed.success) return new Map()
      return new Map(
        parsed.data.flatMap((status) => {
          const category = status.statusCategory?.name
          if (!category) return []
          return [
            [status.name.toLowerCase(), category],
            ...(status.id ? [[status.id, category] as [string, string]] : []),
          ]
        }),
      )
    } catch {
      logError('status_metadata_unavailable', 'jira_status_metadata')
      return new Map()
    }
  }
}

function resolveStoryPointsField(fields: JiraField[], override?: string): string {
  if (override) {
    if (!fields.some((field) => field.id === override)) {
      throw new DashboardError(
        'field_resolution',
        'The configured story-points field ID was not found.',
      )
    }
    return override
  }
  const candidates = fields.filter((field) =>
    ['story points', 'story point estimate'].includes(field.name.trim().toLowerCase()),
  )
  if (candidates.length !== 1) {
    throw new DashboardError(
      'field_resolution',
      candidates.length === 0
        ? 'No story-points field was found; configure JIRA_STORY_POINTS_FIELD_ID.'
        : 'Story-points field detection is ambiguous; configure JIRA_STORY_POINTS_FIELD_ID.',
    )
  }
  return candidates[0].id
}

function findUniqueFieldId(fields: JiraField[], fieldName: string): string | null {
  const matches = fields.filter((field) => field.name.trim().toLowerCase() === fieldName)
  return matches.length === 1 ? matches[0].id : null
}

function normalizeIssue(
  issue: z.infer<typeof issueSchema>,
  pointsFieldId: string,
  history: BurndownChange[],
  statusCategories: Map<string, string>,
): NormalizedIssue {
  const issueType = asRecord(issue.fields.issuetype)
  const status = asRecord(issue.fields.status)
  const statusCategory = asRecord(status?.statusCategory)
  const pointValue = issue.fields[pointsFieldId]
  const parsedPoints =
    typeof pointValue === 'number'
      ? pointValue
      : typeof pointValue === 'string' && pointValue.trim() !== ''
        ? Number(pointValue)
        : Number.NaN
  const statusName = asString(status?.name)
  const statusId = asString(status?.id)
  const directCategory = asString(statusCategory?.name)
  let resolvedStatusCategory = directCategory
  if (!resolvedStatusCategory && statusName) {
    resolvedStatusCategory = statusCategories.get(statusName.toLowerCase()) ?? null
  }
  if (!resolvedStatusCategory && statusId) {
    resolvedStatusCategory = statusCategories.get(statusId) ?? null
  }

  return {
    id: issue.id,
    issueType: asString(issueType?.name) ?? 'Unknown',
    statusCategory: resolvedStatusCategory,
    storyPoints: Number.isFinite(parsedPoints) && parsedPoints >= 0 ? parsedPoints : null,
    createdAt: asString(issue.fields.created),
    history: history.map((change) => {
      if (change.field !== 'status') return change
      const from = change.from
      const to = change.to
      const fromValue = from === null ? null : String(from)
      const toValue = to === null ? null : String(to)
      return {
        ...change,
        from: fromValue ? (statusCategories.get(fromValue.toLowerCase()) ?? fromValue) : null,
        to: toValue ? (statusCategories.get(toValue.toLowerCase()) ?? toValue) : null,
      }
    }),
  }
}

function membershipIsStable(issue: NormalizedIssue, sprintId: string, sprintStart: Date): boolean {
  const membershipChanges = issue.history.filter((change) => change.field === 'sprint')
  if (membershipChanges.length === 0) return false
  const startMembership = membershipChanges.some(
    (change) =>
      Date.parse(change.changedAt) <= sprintStart.getTime() &&
      containsSprintId(change.to, sprintId),
  )
  const changedDuringSprint = membershipChanges.some(
    (change) => Date.parse(change.changedAt) > sprintStart.getTime(),
  )
  return startMembership && !changedDuringSprint
}

function containsSprintId(value: string | number | null, sprintId: string): boolean {
  if (value === null) return false
  const text = String(value)
  if (text === sprintId) return true
  const escapedId = sprintId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:id[=:"]+|\\b)${escapedId}(?:\\b|[" ])`, 'i').test(text)
}

function parseDate(value: string | undefined): Date | null {
  if (!value) return null
  const date = new Date(value)
  return Number.isFinite(date.getTime()) ? date : null
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null
}

function asString(value: unknown): string | null {
  return typeof value === 'string' ? value : null
}

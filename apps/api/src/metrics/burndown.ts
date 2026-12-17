import type { Burndown } from '@jira-dashboard/shared'

export type BurndownChange = {
  changedAt: string
  field: 'status' | 'points' | 'sprint'
  from: string | number | null
  to: string | number | null
}

export type BurndownIssue = {
  id: string
  issueType: string
  statusCategory: string | null
  storyPoints: number | null
  changes: BurndownChange[]
}

export type BurndownInput = {
  startAt: string
  endAt: string
  sprintId: string
  membershipComplete: boolean
  issues: BurndownIssue[]
}

export function calculateBurndown(input: BurndownInput): Burndown {
  if (!input.membershipComplete) {
    return {
      state: 'unavailable',
      reason: 'Jira did not provide complete active-sprint membership history.',
    }
  }

  const start = new Date(input.startAt)
  const end = new Date(input.endAt)
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime()) || end < start) {
    return { state: 'unavailable', reason: 'Sprint dates are invalid or incomplete.' }
  }

  const points: { day: string; remainingPoints: number }[] = []
  const localStart = new Date(start.getFullYear(), start.getMonth(), start.getDate())
  const localEnd = new Date(end.getFullYear(), end.getMonth(), end.getDate())
  const includesEndDay = end.getTime() > localEnd.getTime()

  for (
    const day = new Date(localStart);
    includesEndDay ? day <= localEnd : day < localEnd;
    day.setDate(day.getDate() + 1)
  ) {
    const boundary = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime()
    let remaining = 0

    for (const issue of input.issues) {
      if (issue.issueType.toLowerCase() === 'epic') continue
      const state = stateAt(issue, boundary, input.sprintId)
      if (state.inSprint && state.statusCategory?.toLowerCase() !== 'done') {
        remaining += state.storyPoints ?? 0
      }
    }

    points.push({
      day: `${day.getFullYear()}-${String(day.getMonth() + 1).padStart(2, '0')}-${String(day.getDate()).padStart(2, '0')}`,
      remainingPoints: Number(remaining.toFixed(2)),
    })
  }

  return points.length > 0
    ? { state: 'available', points }
    : { state: 'unavailable', reason: 'No daily sprint history is available.' }
}

function stateAt(
  issue: BurndownIssue,
  boundary: number,
  sprintId: string,
): {
  inSprint: boolean
  statusCategory: string | null
  storyPoints: number | null
} {
  let state = {
    inSprint: true,
    statusCategory: issue.statusCategory,
    storyPoints: issue.storyPoints,
  }
  const changes = [...issue.changes]
    .filter((change) => new Date(change.changedAt).getTime() >= boundary)
    .sort((left, right) => Date.parse(right.changedAt) - Date.parse(left.changedAt))

  for (const change of changes) {
    if (change.field === 'status') {
      state.statusCategory = typeof change.from === 'string' ? change.from : null
    } else if (change.field === 'points') {
      const value = typeof change.from === 'number' ? change.from : Number(change.from)
      state.storyPoints = Number.isFinite(value) && value >= 0 ? value : null
    } else {
      state.inSprint = membershipContains(change.from, sprintId)
    }
  }

  return state
}

function membershipContains(value: string | number | null, sprintId: string): boolean {
  if (value === null) return false
  const text = String(value)
  if (text === sprintId) return true
  const escapedId = sprintId.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  return new RegExp(`(?:id[=:"]+|\\b)${escapedId}(?:\\b|[" ])`, 'i').test(text)
}

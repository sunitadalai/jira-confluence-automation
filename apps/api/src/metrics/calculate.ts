import type { DashboardData } from '@jira-dashboard/shared'

export type MetricIssue = {
  issueType: string
  statusCategory: string | null
  storyPoints: number | null
}

export type SprintMetricSummary = DashboardData['metrics']

export function calculateMetrics(issues: MetricIssue[]): SprintMetricSummary {
  const eligible = issues.filter((issue) => issue.issueType.toLowerCase() !== 'epic')
  const completedIssues = eligible.filter(
    (issue) => issue.statusCategory?.toLowerCase() === 'done',
  ).length
  const pointEligible = eligible.filter(
    (issue) =>
      issue.storyPoints !== null && Number.isFinite(issue.storyPoints) && issue.storyPoints >= 0,
  )
  const committedPoints = roundPoints(
    pointEligible.reduce(
      (sum, issue) => sum + (typeof issue.storyPoints === 'number' ? issue.storyPoints : 0),
      0,
    ),
  )
  const completedPoints = roundPoints(
    pointEligible
      .filter((issue) => issue.statusCategory?.toLowerCase() === 'done')
      .reduce(
        (sum, issue) => sum + (typeof issue.storyPoints === 'number' ? issue.storyPoints : 0),
        0,
      ),
  )
  const unknownStatusIssues = eligible.filter((issue) => issue.statusCategory === null).length

  return {
    totalIssues: eligible.length,
    completedIssues,
    completionPercent:
      eligible.length === 0 ? null : Number(((completedIssues / eligible.length) * 100).toFixed(1)),
    committedPoints,
    completedPoints,
    unestimatedIssues: eligible.length - pointEligible.length,
    unknownStatusIssues,
  }
}

function roundPoints(value: number): number {
  return Number(value.toFixed(2))
}

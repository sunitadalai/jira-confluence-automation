import { z } from 'zod'

export const dashboardDataSchema = z.object({
  board: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
  }),
  sprint: z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    startDate: z.string().datetime(),
    endDate: z.string().datetime().nullable(),
  }),
  metrics: z.object({
    totalIssues: z.number().int().nonnegative(),
    completedIssues: z.number().int().nonnegative(),
    completionPercent: z.number().min(0).max(100).nullable(),
    committedPoints: z.number().nonnegative(),
    completedPoints: z.number().nonnegative(),
    unestimatedIssues: z.number().int().nonnegative(),
    unknownStatusIssues: z.number().int().nonnegative(),
  }),
  burndown: z.discriminatedUnion('state', [
    z.object({
      state: z.literal('available'),
      points: z.array(
        z.object({
          day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
          remainingPoints: z.number().nonnegative(),
        }),
      ),
    }),
    z.object({
      state: z.literal('unavailable'),
      reason: z.string().min(1),
    }),
  ]),
})

export const dashboardResponseSchema = z.discriminatedUnion('state', [
  z.object({
    state: z.literal('fresh'),
    mode: z.enum(['mock', 'jira']),
    data: dashboardDataSchema,
    refreshedAt: z.string().datetime(),
  }),
  z.object({
    state: z.literal('stale'),
    mode: z.literal('jira'),
    data: dashboardDataSchema,
    lastSuccessfulAt: z.string().datetime(),
    warning: z.string().min(1),
  }),
  z.object({
    state: z.literal('unavailable'),
    mode: z.enum(['mock', 'jira']),
    message: z.string().min(1),
  }),
])

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  mode: z.enum(['mock', 'jira']),
})

export type DashboardData = z.infer<typeof dashboardDataSchema>
export type DashboardResponse = z.infer<typeof dashboardResponseSchema>
export type HealthResponse = z.infer<typeof healthResponseSchema>
export type Burndown = DashboardData['burndown']

import { dashboardResponseSchema, type DashboardResponse } from '@jira-dashboard/shared'

export async function requestDashboard(action: 'load' | 'refresh'): Promise<DashboardResponse> {
  let response: Response
  try {
    response = await fetch(action === 'load' ? '/api/dashboard' : '/api/refresh', {
      method: action === 'load' ? 'GET' : 'POST',
      headers: { Accept: 'application/json' },
    })
  } catch {
    throw new Error('The dashboard API could not be reached.')
  }

  let payload: unknown
  try {
    payload = await response.json()
  } catch {
    throw new Error('The dashboard API returned an invalid response.')
  }
  const parsed = dashboardResponseSchema.safeParse(payload)
  if (!parsed.success) {
    throw new Error('The dashboard API returned an invalid response.')
  }
  if (!response.ok && parsed.data.state !== 'unavailable') {
    throw new Error('The dashboard API request failed.')
  }
  return parsed.data
}

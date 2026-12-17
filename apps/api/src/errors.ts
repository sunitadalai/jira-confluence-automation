export type DashboardErrorCode =
  | 'jira_authentication'
  | 'jira_permission'
  | 'jira_rate_limit'
  | 'jira_unavailable'
  | 'jira_invalid_response'
  | 'configuration'
  | 'no_active_sprint'
  | 'field_resolution'
  | 'incomplete_data'
  | 'persistence'

export class DashboardError extends Error {
  readonly code: DashboardErrorCode
  readonly retryable: boolean

  constructor(code: DashboardErrorCode, message: string, retryable = false) {
    super(message)
    this.name = 'DashboardError'
    this.code = code
    this.retryable = retryable
  }
}

export function safeErrorCode(error: unknown): string {
  return error instanceof DashboardError ? error.code : 'internal_error'
}

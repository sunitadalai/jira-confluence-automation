import { DashboardError } from '../errors.ts'

export type JiraRequestOptions = {
  method?: 'GET' | 'POST'
  body?: unknown
}

type FetchFunction = typeof fetch

export class JiraClient {
  private readonly authorization: string
  private readonly baseUrl: URL
  private readonly fetcher: FetchFunction
  private readonly sleep: (milliseconds: number) => Promise<void>

  constructor(
    baseUrl: string,
    email: string,
    apiToken: string,
    fetcher: FetchFunction = fetch,
    sleep: (milliseconds: number) => Promise<void> = delay,
  ) {
    this.baseUrl = new URL(baseUrl)
    this.authorization = `Basic ${Buffer.from(`${email}:${apiToken}`).toString('base64')}`
    this.fetcher = fetcher
    this.sleep = sleep
  }

  async request<T>(path: string, options: JiraRequestOptions = {}): Promise<T> {
    const url = new URL(path, this.baseUrl)
    if (url.origin !== this.baseUrl.origin || !url.pathname.startsWith('/rest/')) {
      throw new DashboardError('configuration', 'Jira request path is not allowed.')
    }

    const method = options.method ?? 'GET'
    for (let attempt = 0; attempt <= 2; attempt += 1) {
      let response: Response
      try {
        response = await this.fetcher(url, {
          method,
          headers: {
            Accept: 'application/json',
            Authorization: this.authorization,
            ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' }),
          },
          ...(options.body === undefined ? {} : { body: JSON.stringify(options.body) }),
          signal: AbortSignal.timeout(10_000),
        })
      } catch {
        if (attempt < 2) {
          await this.sleep(200 * 2 ** attempt)
          continue
        }
        throw new DashboardError('jira_unavailable', 'Jira could not be reached.', true)
      }

      if ((response.status === 429 || response.status >= 500) && attempt < 2) {
        const retryAfter =
          response.status === 429 ? parseRetryAfter(response.headers.get('Retry-After')) : null
        if (retryAfter !== null && retryAfter > 60_000) {
          throw new DashboardError('jira_rate_limit', 'Jira rate limited the request.', true)
        }
        await this.sleep(retryAfter ?? 200 * 2 ** attempt)
        continue
      }

      if (!response.ok) {
        if (response.status === 401) {
          throw new DashboardError(
            'jira_authentication',
            'Jira rejected the configured credentials.',
          )
        }
        if (response.status === 403) {
          throw new DashboardError(
            'jira_permission',
            'The Jira account lacks permission to read this data.',
          )
        }
        if (response.status === 429) {
          throw new DashboardError('jira_rate_limit', 'Jira rate limited the request.', true)
        }
        throw new DashboardError(
          'jira_unavailable',
          `Jira returned HTTP ${response.status}.`,
          response.status >= 500,
        )
      }

      try {
        return (await response.json()) as T
      } catch {
        throw new DashboardError('jira_invalid_response', 'Jira returned an invalid response.')
      }
    }

    throw new DashboardError('jira_unavailable', 'Jira could not be reached.', true)
  }
}

function parseRetryAfter(value: string | null): number | null {
  if (!value) return null
  const seconds = Number(value)
  if (Number.isFinite(seconds) && seconds >= 0) return seconds * 1000
  const date = Date.parse(value)
  return Number.isFinite(date) ? Math.max(0, date - Date.now()) : null
}

function delay(milliseconds: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, milliseconds))
}

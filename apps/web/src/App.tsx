import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react'
import {
  Chart as ChartJS,
  CategoryScale,
  Filler,
  Legend,
  LineElement,
  LinearScale,
  PointElement,
  Tooltip,
  type ChartData,
  type ChartOptions,
} from 'chart.js'
import { Line } from 'react-chartjs-2'
import type { DashboardData, DashboardResponse } from '@jira-dashboard/shared'
import { requestDashboard } from './api/dashboard.ts'
import './App.css'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

const chartOptions: ChartOptions<'line'> = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: {
      callbacks: {
        label: (context) => `${formatNumber(Number(context.parsed.y))} points remaining`,
      },
    },
  },
  scales: {
    y: {
      beginAtZero: true,
      title: { display: true, text: 'Story points remaining' },
      ticks: {
        callback: (value) => formatNumber(Number(value)),
      },
    },
    x: {
      title: { display: true, text: 'Local calendar day' },
    },
  },
}

function App() {
  const [response, setResponse] = useState<DashboardResponse | null>(null)
  const [requestError, setRequestError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const initialLoadStarted = useRef(false)

  const loadDashboard = useCallback(async (action: 'load' | 'refresh') => {
    setLoading(true)
    setRequestError(null)
    try {
      setResponse(await requestDashboard(action))
    } catch (error) {
      setRequestError(
        error instanceof Error ? error.message : 'The dashboard could not be refreshed.',
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (initialLoadStarted.current) return
    initialLoadStarted.current = true
    void loadDashboard('load')
  }, [loadDashboard])

  const data = response && response.state !== 'unavailable' ? response.data : null
  const isStale =
    response?.state === 'stale' || (requestError !== null && response?.state === 'fresh')
  const lastSuccessAt = response
    ? response.state === 'fresh'
      ? response.refreshedAt
      : response.state === 'stale'
        ? response.lastSuccessfulAt
        : null
    : null

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">
            <span />
            <span />
            <span />
          </div>
          <div>
            <p className="eyebrow">JIRA WORKSPACE</p>
            <h1>Sprint progress</h1>
          </div>
        </div>
        <button
          className="refresh-button"
          type="button"
          onClick={() => void loadDashboard('refresh')}
          disabled={loading}
          aria-busy={loading}
        >
          <span aria-hidden="true" className={loading ? 'refresh-icon spinning' : 'refresh-icon'}>
            ↻
          </span>
          {loading ? 'Refreshing…' : 'Refresh'}
        </button>
      </header>

      <main className="dashboard">
        {loading && !response && (
          <div className="notice notice-info" role="status" aria-live="polite">
            Loading active sprint progress…
          </div>
        )}

        {response?.mode === 'mock' && (
          <div className="notice notice-mock" role="status">
            <strong>Sample data</strong>
            <span>
              This dashboard is using a local mock sprint. No Jira requests are being made.
            </span>
          </div>
        )}

        {response?.state === 'stale' && (
          <div className="notice notice-warning" role="status">
            <strong>Showing stale data</strong>
            <span>{response.warning}</span>
            <time dateTime={response.lastSuccessfulAt}>
              Last successful refresh: {formatDateTime(response.lastSuccessfulAt)}
            </time>
          </div>
        )}

        {requestError && (
          <div className="notice notice-warning" role="alert">
            <strong>Refresh failed</strong>
            <span>{requestError}</span>
            {lastSuccessAt && (
              <span>
                {isStale ? 'The last loaded data is being shown.' : 'No fresh data is available.'}
              </span>
            )}
          </div>
        )}

        {response?.state === 'unavailable' && !requestError && (
          <section className="empty-state" aria-labelledby="unavailable-title" role="alert">
            <div className="empty-icon" aria-hidden="true">
              !
            </div>
            <h2 id="unavailable-title">Sprint data unavailable</h2>
            <p>{response.message}</p>
            <button
              type="button"
              className="secondary-button"
              onClick={() => void loadDashboard('refresh')}
            >
              Try again
            </button>
          </section>
        )}

        {data && <SprintDashboard data={data} />}

        {loading && response && (
          <p className="refresh-status" role="status" aria-live="polite">
            Refreshing sprint data…
          </p>
        )}

        <MessageForm />
      </main>

      <footer className="app-footer">
        <span>Local dashboard · read-only Jira access</span>
        {lastSuccessAt && (
          <span>
            {isStale ? 'Last successful update' : 'Last updated'}{' '}
            <time dateTime={lastSuccessAt}>{formatDateTime(lastSuccessAt)}</time>
          </span>
        )}
      </footer>
    </div>
  )
}

function MessageForm() {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    event.currentTarget.reset()
    setSubmitted(true)
  }

  return (
    <section className="message-card" aria-labelledby="message-title">
      <h2 id="message-title">Send a message</h2>
      <p>Submissions are shown locally only; they are not sent or saved.</p>
      <form onSubmit={handleSubmit} onChange={() => setSubmitted(false)}>
        <label htmlFor="message-name">Name</label>
        <input id="message-name" name="name" autoComplete="name" required />

        <label htmlFor="message-email">Email</label>
        <input id="message-email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="message-body">Message</label>
        <textarea id="message-body" name="message" rows={4} required />

        <button className="secondary-button" type="submit">
          Submit
        </button>
      </form>
      {submitted && <p role="status">Form submitted locally. Nothing was sent or saved.</p>}
    </section>
  )
}

function SprintDashboard({ data }: { data: DashboardData }) {
  const { metrics } = data
  const pointProgress =
    metrics.committedPoints > 0
      ? Math.min(100, (metrics.completedPoints / metrics.committedPoints) * 100)
      : null

  return (
    <>
      <section className="sprint-heading" aria-label="Active sprint details">
        <div>
          <p className="eyebrow">ACTIVE SPRINT</p>
          <h2>{data.sprint.name}</h2>
          <p className="board-name">{data.board.name}</p>
        </div>
        <div className="sprint-dates">
          <span>SPRINT DATES</span>
          <strong>
            {formatDate(data.sprint.startDate)} – {formatDate(data.sprint.endDate)}
          </strong>
        </div>
      </section>

      {metrics.unknownStatusIssues > 0 && (
        <div className="notice notice-warning" role="status">
          {formatCount(metrics.unknownStatusIssues)} issue
          {metrics.unknownStatusIssues === 1 ? '' : 's'} have no status category and are counted as
          incomplete.
        </div>
      )}
      {metrics.unestimatedIssues > 0 && (
        <div className="notice notice-neutral" role="status">
          {formatCount(metrics.unestimatedIssues)} eligible issue
          {metrics.unestimatedIssues === 1 ? ' has' : 's have'} no valid story-point estimate;
          excluded from point totals.
        </div>
      )}

      <section className="metrics-grid" aria-label="Sprint progress metrics">
        <article className="metric-card completion-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">ISSUE COMPLETION</p>
              <h3>Work completed</h3>
            </div>
            <span className="metric-icon purple" aria-hidden="true">
              ✓
            </span>
          </div>
          <div className="completion-value">
            <strong>
              {metrics.completionPercent === null
                ? 'N/A'
                : `${metrics.completionPercent.toFixed(1)}%`}
            </strong>
            <span>
              {formatCount(metrics.completedIssues)} of {formatCount(metrics.totalIssues)} issues
            </span>
          </div>
          {metrics.completionPercent !== null && (
            <div
              className="progress-track"
              role="progressbar"
              aria-label="Issue completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={metrics.completionPercent}
            >
              <span style={{ width: `${metrics.completionPercent}%` }} />
            </div>
          )}
          <p className="metric-footnote">Based on eligible issues in the Done status category</p>
        </article>

        <article className="metric-card points-card">
          <div className="card-heading">
            <div>
              <p className="eyebrow">STORY POINTS</p>
              <h3>Committed vs. completed</h3>
            </div>
            <span className="metric-icon blue" aria-hidden="true">
              ↗
            </span>
          </div>
          <div className="point-values">
            <div>
              <span>Committed</span>
              <strong>{formatNumber(metrics.committedPoints)}</strong>
            </div>
            <div>
              <span>Completed</span>
              <strong>{formatNumber(metrics.completedPoints)}</strong>
            </div>
          </div>
          {pointProgress !== null && (
            <div
              className="progress-track progress-blue"
              role="progressbar"
              aria-label="Story-point completion"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Number(pointProgress.toFixed(1))}
            >
              <span style={{ width: `${pointProgress}%` }} />
            </div>
          )}
          <p className="metric-footnote">
            Current active-sprint scope · Epics excluded, sub-tasks included
          </p>
        </article>
      </section>

      <section className="chart-card" aria-labelledby="burndown-title">
        <div className="chart-heading">
          <div>
            <p className="eyebrow">DAILY TREND</p>
            <h3 id="burndown-title">Sprint burndown</h3>
          </div>
          <span className="chart-unit">Remaining story points</span>
        </div>
        {data.burndown.state === 'unavailable' ? (
          <div className="chart-unavailable" role="status">
            <span className="chart-empty-mark" aria-hidden="true">
              —
            </span>
            <p>Burndown unavailable</p>
            <span>{data.burndown.reason}</span>
          </div>
        ) : (
          <div className="chart-content">
            <div className="chart-canvas">
              <Line
                data={toChartData(data)}
                options={chartOptions}
                role="img"
                aria-label={chartDescription(data)}
              />
            </div>
            <p className="chart-summary" id="burndown-summary">
              {chartDescription(data)}
            </p>
            <details className="chart-table-details">
              <summary>View daily values as a table</summary>
              <table>
                <caption>Daily remaining story points</caption>
                <thead>
                  <tr>
                    <th scope="col">Local date</th>
                    <th scope="col">Remaining points</th>
                  </tr>
                </thead>
                <tbody>
                  {data.burndown.points.map((point) => (
                    <tr key={point.day}>
                      <td>{point.day}</td>
                      <td>{formatNumber(point.remainingPoints)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </details>
          </div>
        )}
      </section>
    </>
  )
}

function toChartData(data: DashboardData): ChartData<'line'> {
  if (data.burndown.state !== 'available') return { labels: [], datasets: [] }
  return {
    labels: data.burndown.points.map((point) => point.day),
    datasets: [
      {
        label: 'Remaining story points',
        data: data.burndown.points.map((point) => point.remainingPoints),
        borderColor: '#5667e8',
        backgroundColor: 'rgba(86, 103, 232, 0.12)',
        borderWidth: 3,
        pointRadius: 3,
        pointHoverRadius: 5,
        tension: 0.25,
        fill: true,
      },
    ],
  }
}

function chartDescription(data: DashboardData): string {
  if (data.burndown.state !== 'available' || data.burndown.points.length === 0) {
    return 'No daily burndown values are available.'
  }
  const first = data.burndown.points[0]
  const last = data.burndown.points[data.burndown.points.length - 1]
  return `Actual remaining points changed from ${formatNumber(first.remainingPoints)} on ${first.day} to ${formatNumber(last.remainingPoints)} on ${last.day}.`
}

function formatNumber(value: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 2 }).format(value)
}

function formatCount(value: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(value)
}

function formatDate(value: string | null): string {
  if (!value) return '—'
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' }).format(
    new Date(value),
  )
}

function formatDateTime(value: string): string {
  return new Intl.DateTimeFormat(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(value))
}

export default App

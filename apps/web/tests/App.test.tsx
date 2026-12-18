import { StrictMode } from 'react'
import { act, fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import type { DashboardResponse } from '@jira-dashboard/shared'
import App from '../src/App.tsx'

vi.mock('react-chartjs-2', () => ({
  Line: ({ 'aria-label': label }: { 'aria-label'?: string }) => (
    <div data-testid="burndown-chart" role="img" aria-label={label} />
  ),
}))

const fresh: DashboardResponse = {
  state: 'fresh',
  mode: 'mock',
  refreshedAt: '2026-12-17T12:00:00.000Z',
  data: {
    board: { id: '42', name: 'Engineering' },
    sprint: {
      id: '108',
      name: 'Sprint Alpha',
      startDate: '2026-12-08T09:00:00.000Z',
      endDate: '2026-12-22T17:00:00.000Z',
    },
    metrics: {
      totalIssues: 10,
      completedIssues: 6,
      completionPercent: 60,
      committedPoints: 42.5,
      completedPoints: 26.5,
      unestimatedIssues: 1,
      unknownStatusIssues: 0,
    },
    burndown: {
      state: 'available',
      points: [
        { day: '2026-12-15', remainingPoints: 16 },
        { day: '2026-12-16', remainingPoints: 12.5 },
      ],
    },
  },
}

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json' },
  })
}

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(fresh)))
})

describe('Sprint dashboard', () => {
  it('validates the message form and shows a local-only confirmation', async () => {
    const user = userEvent.setup()
    render(<App />)
    await screen.findByRole('heading', { name: 'Sprint Alpha' })

    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.queryByText('Form submitted locally. Nothing was sent or saved.')).toBeNull()

    await user.type(screen.getByLabelText('Name'), 'Alex')
    await user.type(screen.getByLabelText('Email'), 'invalid')
    await user.type(screen.getByLabelText('Message'), 'Hello')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(screen.queryByText('Form submitted locally. Nothing was sent or saved.')).toBeNull()

    await user.clear(screen.getByLabelText('Email'))
    await user.type(screen.getByLabelText('Email'), 'alex@example.com')
    await user.click(screen.getByRole('button', { name: 'Submit' }))
    expect(
      screen.getByText('Form submitted locally. Nothing was sent or saved.'),
    ).toBeInTheDocument()
    expect(screen.getByLabelText('Name')).toHaveValue('')
    expect(fetch).toHaveBeenCalledTimes(1)

    await user.type(screen.getByLabelText('Name'), 'Sam')
    expect(screen.queryByText('Form submitted locally. Nothing was sent or saved.')).toBeNull()
  })

  it('loads on mount, labels mock data, and presents accessible progress', async () => {
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    )

    expect(await screen.findByRole('heading', { name: 'Sprint Alpha' })).toBeInTheDocument()
    expect(screen.getByText('Sample data')).toBeInTheDocument()
    expect(screen.getByText('60.0%')).toBeInTheDocument()
    expect(screen.getByText('26.5')).toBeInTheDocument()
    expect(screen.getByRole('progressbar', { name: 'Issue completion' })).toHaveAttribute(
      'aria-valuenow',
      '60',
    )
    expect(
      screen.getByRole('img', { name: /Actual remaining points changed from/ }),
    ).toBeInTheDocument()
    expect(fetch).toHaveBeenCalledTimes(1)
    expect(fetch).toHaveBeenCalledWith('/api/dashboard', expect.objectContaining({ method: 'GET' }))
  })

  it('requests new data only after the manual refresh action', async () => {
    const updated: DashboardResponse = {
      ...fresh,
      refreshedAt: '2026-12-17T12:05:00.000Z',
      data: {
        ...fresh.data,
        metrics: { ...fresh.data.metrics, completedIssues: 7, completionPercent: 70 },
      },
    }
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(jsonResponse(fresh))
      .mockResolvedValueOnce(jsonResponse(updated))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)

    expect(await screen.findByText('60.0%')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Refresh' }))

    expect(await screen.findByText('70.0%')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledTimes(2)
    expect(fetchMock.mock.calls[1][0]).toBe('/api/refresh')
    expect(fetchMock.mock.calls[1][1]).toMatchObject({ method: 'POST' })
  })

  it('supports keyboard access to refresh and the burndown data table', async () => {
    const user = userEvent.setup()
    render(<App />)

    expect(await screen.findByRole('heading', { name: 'Sprint Alpha' })).toBeInTheDocument()
    await user.tab()
    expect(screen.getByRole('button', { name: 'Refresh' })).toHaveFocus()
    await user.tab()
    expect(screen.getByText('View daily values as a table')).toHaveFocus()
    await user.keyboard('{Enter}')

    expect(screen.getByRole('table', { name: 'Daily remaining story points' })).toBeInTheDocument()
  })

  it('announces initial loading through a polite status message', async () => {
    let resolveFetch: (response: Response) => void = () => {}
    const pendingResponse = new Promise<Response>((resolve) => {
      resolveFetch = resolve
    })
    vi.stubGlobal(
      'fetch',
      vi.fn(() => pendingResponse),
    )
    render(<App />)

    expect(screen.getByRole('status')).toHaveTextContent('Loading active sprint progress')
    await act(async () => resolveFetch(jsonResponse(fresh)))
  })

  it('does not make automatic repeat requests while idle', async () => {
    const fetchMock = vi.fn().mockResolvedValue(jsonResponse(fresh))
    vi.stubGlobal('fetch', fetchMock)
    render(<App />)
    expect(await screen.findByRole('heading', { name: 'Sprint Alpha' })).toBeInTheDocument()

    vi.useFakeTimers()
    await act(async () => {
      vi.advanceTimersByTime(60_000)
    })
    vi.useRealTimers()

    expect(fetchMock).toHaveBeenCalledTimes(1)
  })

  it('communicates stale and unavailable states without fabricating chart values', async () => {
    const stale: DashboardResponse = {
      ...fresh,
      state: 'stale',
      mode: 'jira',
      lastSuccessfulAt: '2026-12-17T11:00:00.000Z',
      warning: 'Jira refresh failed; showing the last successful snapshot.',
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(stale)))
    const view = render(<App />)
    expect(await screen.findByText('Showing stale data')).toBeInTheDocument()

    view.unmount()
    const unavailable: DashboardResponse = {
      state: 'unavailable',
      mode: 'jira',
      message: 'No active sprint is currently available.',
    }
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(jsonResponse(unavailable, 503)))
    render(<App />)

    expect(
      await screen.findByRole('heading', { name: 'Sprint data unavailable' }),
    ).toBeInTheDocument()
    expect(screen.getByText('No active sprint is currently available.')).toBeInTheDocument()
    expect(screen.getByRole('alert')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Try again' })).toBeInTheDocument()
  })
})

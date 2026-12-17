import { describe, expect, it, vi } from 'vitest'
import request from 'supertest'
import type { DashboardResponse } from '@jira-dashboard/shared'
import { createApp } from '../src/app.ts'

const freshResponse: DashboardResponse = {
  state: 'fresh',
  mode: 'mock',
  refreshedAt: '2026-12-17T12:00:00.000Z',
  data: {
    board: { id: '1', name: 'Board' },
    sprint: {
      id: '2',
      name: 'Sprint',
      startDate: '2026-12-01T00:00:00.000Z',
      endDate: null,
    },
    metrics: {
      totalIssues: 0,
      completedIssues: 0,
      completionPercent: null,
      committedPoints: 0,
      completedPoints: 0,
      unestimatedIssues: 0,
      unknownStatusIssues: 0,
    },
    burndown: { state: 'unavailable', reason: 'No complete history.' },
  },
}

describe('createApp', () => {
  it('serves health and dashboard data without exposing service internals', async () => {
    const refresh = vi.fn(async () => freshResponse)
    const app = createApp({ refresh }, 'mock')

    await request(app).get('/api/health').expect(200, { status: 'ok', mode: 'mock' })
    await request(app).get('/api/dashboard').expect(200, freshResponse)
    expect(refresh).toHaveBeenCalledTimes(1)
  })

  it('uses the same refresh service for the manual refresh route', async () => {
    const refresh = vi.fn(async () => freshResponse)
    const app = createApp({ refresh }, 'mock')

    await request(app)
      .post('/api/refresh')
      .set('Origin', 'http://127.0.0.1:5173')
      .expect(200, freshResponse)
    expect(refresh).toHaveBeenCalledOnce()
  })

  it('rejects untrusted browser origins before invoking the service', async () => {
    const refresh = vi.fn(async () => freshResponse)
    const app = createApp({ refresh }, 'mock')

    await request(app).post('/api/refresh').set('Origin', 'https://attacker.example').expect(403)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('rejects DNS-rebinding host headers and cross-site browser requests', async () => {
    const refresh = vi.fn(async () => freshResponse)
    const app = createApp({ refresh }, 'mock')

    await request(app).get('/api/dashboard').set('Host', 'dashboard.attacker.example').expect(403)
    await request(app).get('/api/dashboard').set('Sec-Fetch-Site', 'cross-site').expect(403)
    expect(refresh).not.toHaveBeenCalled()
  })

  it('does not expose thrown exception details in responses', async () => {
    const refresh = vi.fn(async () => {
      throw new Error('private-detail')
    })
    const app = createApp({ refresh }, 'mock')

    const response = await request(app).get('/api/dashboard').expect(500)
    expect(response.text).not.toContain('private-detail')
    expect(response.body.message).toBe('The API could not complete the request.')
  })
})

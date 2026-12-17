import { afterEach, describe, expect, it, vi } from 'vitest'
import { MockDashboardService } from '../src/services/mock-dashboard-service.ts'

afterEach(() => {
  vi.restoreAllMocks()
})

describe('MockDashboardService', () => {
  it('returns deterministic labeled data without making Jira requests', async () => {
    const fetcher = vi.spyOn(globalThis, 'fetch')
    const service = new MockDashboardService()

    const first = await service.refresh()
    const second = await service.refresh()

    expect(first).toMatchObject({
      state: 'fresh',
      mode: 'mock',
      data: { board: { id: '42', name: 'Sample Engineering Board' } },
    })
    expect(second).toMatchObject({ state: 'fresh', mode: 'mock' })
    if (first.state === 'fresh' && second.state === 'fresh') {
      expect(second.data).toEqual(first.data)
    }
    expect(fetcher).not.toHaveBeenCalled()
  })
})

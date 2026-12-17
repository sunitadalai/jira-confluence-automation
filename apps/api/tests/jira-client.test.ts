import { describe, expect, it, vi } from 'vitest'
import { JiraClient } from '../src/jira/client.ts'

describe('JiraClient', () => {
  it('uses backend Basic authentication and retries a transient safe request', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))
    const sleep = vi.fn(async () => {})
    const client = new JiraClient(
      'https://jira.example.test',
      'owner@example.test',
      'api-token',
      fetcher,
      sleep,
    )

    const result = await client.request<{ ok: boolean }>('/rest/api/3/field')

    expect(result).toEqual({ ok: true })
    expect(fetcher).toHaveBeenCalledTimes(2)
    expect(fetcher.mock.calls[0][1]?.headers).toMatchObject({
      Authorization: `Basic ${Buffer.from('owner@example.test:api-token').toString('base64')}`,
    })
    expect(sleep).toHaveBeenCalledOnce()
  })

  it('does not retry authentication failures', async () => {
    const fetcher = vi.fn<typeof fetch>().mockResolvedValue(new Response('{}', { status: 401 }))
    const client = new JiraClient(
      'https://jira.example.test',
      'owner@example.test',
      'api-token',
      fetcher,
      vi.fn(async () => {}),
    )

    await expect(client.request('/rest/api/3/field')).rejects.toMatchObject({
      code: 'jira_authentication',
    })
    expect(fetcher).toHaveBeenCalledOnce()
  })

  it('honors Retry-After and retries no more than twice', async () => {
    const fetcher = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('{}', { status: 429, headers: { 'Retry-After': '3' } }))
      .mockResolvedValueOnce(new Response('{}', { status: 503 }))
      .mockResolvedValueOnce(new Response('{"ok":true}', { status: 200 }))
    const sleep = vi.fn(async () => {})
    const client = new JiraClient(
      'https://jira.example.test',
      'owner@example.test',
      'api-token',
      fetcher,
      sleep,
    )

    await expect(client.request('/rest/api/3/field')).resolves.toEqual({ ok: true })
    expect(fetcher).toHaveBeenCalledTimes(3)
    expect(sleep).toHaveBeenNthCalledWith(1, 3000)
    expect(sleep).toHaveBeenNthCalledWith(2, 400)
  })

  it('rejects request paths outside the configured Jira origin', async () => {
    const fetcher = vi.fn<typeof fetch>()
    const client = new JiraClient(
      'https://jira.example.test',
      'owner@example.test',
      'api-token',
      fetcher,
    )

    await expect(client.request('https://attacker.example/rest/api/3/field')).rejects.toMatchObject(
      {
        code: 'configuration',
      },
    )
    expect(fetcher).not.toHaveBeenCalled()
  })
})

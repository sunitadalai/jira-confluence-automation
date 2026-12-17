import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import request from 'supertest'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createApp } from '../../src/app.ts'

const repositoryRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../../../../')
const webAssetsDirectory = resolve(repositoryRoot, 'apps', 'web', 'dist', 'assets')

afterEach(() => {
  vi.restoreAllMocks()
})

describe('local security boundaries', () => {
  it('keeps local environment files ignored by Git', () => {
    const ignoredPaths = execFileSync(
      'git',
      ['check-ignore', '--no-index', '--', '.env', '.env.local'],
      { cwd: repositoryRoot, encoding: 'utf8' },
    )
      .trim()
      .split(/\r?\n/)

    expect(ignoredPaths).toEqual(['.env', '.env.local'])
  })

  it('does not expose Jira secrets in API responses or error logs', async () => {
    const secret = 'jira-token-canary'
    const errorLog = vi.spyOn(console, 'error').mockImplementation(() => {})
    const app = createApp(
      {
        refresh: async () => {
          throw new Error(`Jira rejected ${secret}`)
        },
      },
      'jira',
    )

    const response = await request(app).get('/api/dashboard').expect(500)

    expect(response.text).not.toContain(secret)
    expect(errorLog.mock.calls.flat().join(' ')).not.toContain(secret)
  })

  it.skipIf(!existsSync(webAssetsDirectory))(
    'does not bundle Jira credential configuration into client assets',
    () => {
      const bundles = readdirSync(webAssetsDirectory)
        .filter((name) => name.endsWith('.js'))
        .map((name) => readFileSync(resolve(webAssetsDirectory, name), 'utf8'))

      expect(bundles.length).toBeGreaterThan(0)
      expect(bundles.join('\n')).not.toContain('JIRA_API_TOKEN')
      expect(bundles.join('\n')).not.toContain('jira-token-canary')
    },
  )
})

import { describe, expect, it } from 'vitest'
import { loadConfig } from '../src/config.ts'

describe('loadConfig', () => {
  it('defaults to mock mode without requiring Jira credentials or a database', () => {
    const config = loadConfig({ DATA_MODE: 'mock' })
    expect(config.mode).toBe('mock')
    expect(config.jira).toBeUndefined()
    expect(config.databaseUrl).toBeUndefined()
  })

  it('validates Jira settings without echoing secret values', () => {
    expect(() =>
      loadConfig({
        DATA_MODE: 'jira',
        JIRA_API_TOKEN: 'never-print-this-token',
      }),
    ).toThrow(/JIRA_BASE_URL/)

    try {
      loadConfig({
        DATA_MODE: 'jira',
        JIRA_API_TOKEN: 'never-print-this-token',
      })
    } catch (error) {
      expect(String(error)).not.toContain('never-print-this-token')
    }
  })

  it('requires a valid board selector and a secure Jira URL in live mode', () => {
    expect(() =>
      loadConfig({
        DATA_MODE: 'jira',
        JIRA_BASE_URL: 'http://jira.example.test',
        JIRA_EMAIL: 'owner@example.test',
        JIRA_API_TOKEN: 'token',
        DATABASE_URL: 'postgresql://local',
        JIRA_BOARD_ID: 'not-numeric',
      }),
    ).toThrow(/JIRA_BASE_URL|JIRA_BOARD_ID/)
  })
})

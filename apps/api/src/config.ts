import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import dotenv from 'dotenv'
import { z } from 'zod'

const optionalText = z.preprocess(
  (value) => (typeof value === 'string' && value.trim() === '' ? undefined : value),
  z.string().trim().optional(),
)

const envSchema = z
  .object({
    DATA_MODE: z.enum(['mock', 'jira']).default('mock'),
    API_PORT: z.coerce.number().int().min(1024).max(65535).default(3001),
    JIRA_BASE_URL: optionalText,
    JIRA_EMAIL: optionalText,
    JIRA_API_TOKEN: optionalText,
    JIRA_BOARD_ID: optionalText,
    JIRA_BOARD_NAME: optionalText,
    JIRA_STORY_POINTS_FIELD_ID: optionalText,
    DATABASE_URL: optionalText,
  })
  .superRefine((values, context) => {
    if (values.DATA_MODE !== 'jira') return

    for (const key of ['JIRA_BASE_URL', 'JIRA_EMAIL', 'JIRA_API_TOKEN', 'DATABASE_URL'] as const) {
      if (!values[key]) {
        context.addIssue({
          code: 'custom',
          path: [key],
          message: 'is required when DATA_MODE=jira',
        })
      }
    }

    if (!values.JIRA_BOARD_ID && !values.JIRA_BOARD_NAME) {
      context.addIssue({
        code: 'custom',
        path: ['JIRA_BOARD_ID'],
        message: 'configure JIRA_BOARD_ID or JIRA_BOARD_NAME',
      })
    }

    if (values.JIRA_BOARD_ID && !/^\d+$/.test(values.JIRA_BOARD_ID)) {
      context.addIssue({
        code: 'custom',
        path: ['JIRA_BOARD_ID'],
        message: 'must contain only digits',
      })
    }

    if (values.JIRA_BASE_URL) {
      try {
        const url = new URL(values.JIRA_BASE_URL)
        if (url.protocol !== 'https:' || url.pathname !== '/' || url.search || url.hash) {
          throw new Error('invalid Jira URL')
        }
      } catch {
        context.addIssue({
          code: 'custom',
          path: ['JIRA_BASE_URL'],
          message: 'must be an HTTPS Jira site origin without a path',
        })
      }
    }
  })

export type AppConfig = {
  mode: 'mock' | 'jira'
  port: number
  jira?: {
    baseUrl: string
    email: string
    apiToken: string
    boardId?: string
    boardName?: string
    storyPointsFieldId?: string
  }
  databaseUrl?: string
}

export function loadConfig(environment: NodeJS.ProcessEnv = process.env): AppConfig {
  const envFile = resolve(dirname(fileURLToPath(import.meta.url)), '../../../.env')
  const dotenvResult = dotenv.config({ path: envFile })
  if (dotenvResult.error && (dotenvResult.error as NodeJS.ErrnoException).code !== 'ENOENT') {
    throw new Error('Unable to load the local environment file.')
  }

  const parsed = envSchema.safeParse(environment === process.env ? process.env : environment)
  if (!parsed.success) {
    const invalidNames = [
      ...new Set(parsed.error.issues.map((issue) => issue.path.join('.') || 'environment')),
    ]
    throw new Error(`Invalid configuration: ${invalidNames.join(', ')}.`)
  }

  const values = parsed.data
  if (values.DATA_MODE === 'mock') {
    return { mode: 'mock', port: values.API_PORT, databaseUrl: values.DATABASE_URL }
  }

  return {
    mode: 'jira',
    port: values.API_PORT,
    jira: {
      baseUrl: values.JIRA_BASE_URL!,
      email: values.JIRA_EMAIL!,
      apiToken: values.JIRA_API_TOKEN!,
      boardId: values.JIRA_BOARD_ID,
      boardName: values.JIRA_BOARD_NAME,
      storyPointsFieldId: values.JIRA_STORY_POINTS_FIELD_ID,
    },
    databaseUrl: values.DATABASE_URL!,
  }
}

import express, { type ErrorRequestHandler } from 'express'
import type { DashboardResponse } from '@jira-dashboard/shared'
import type { AppConfig } from './config.ts'
import { logError } from './logger.ts'
import { safeErrorCode } from './errors.ts'
import { dashboardResponseSchema, healthResponseSchema } from '@jira-dashboard/shared'

export interface RefreshService {
  refresh(): Promise<DashboardResponse>
}

const allowedOrigins = new Set([
  'http://127.0.0.1:5173',
  'http://localhost:5173',
  'http://127.0.0.1:4173',
  'http://localhost:4173',
])

export function createApp(service: RefreshService, mode: AppConfig['mode']) {
  const app = express()
  app.disable('x-powered-by')
  app.use(localAccessMiddleware)
  app.use(express.json({ limit: '16kb' }))

  app.get('/api/health', (_request, response) => {
    response.json(healthResponseSchema.parse({ status: 'ok', mode }))
  })

  app.get('/api/dashboard', async (_request, response, next) => {
    try {
      sendDashboardResponse(await service.refresh(), response)
    } catch (error) {
      next(error)
    }
  })

  app.post('/api/refresh', async (_request, response, next) => {
    try {
      sendDashboardResponse(await service.refresh(), response)
    } catch (error) {
      next(error)
    }
  })

  app.use((_request, response) => {
    response.status(404).json({ message: 'Not found.' })
  })

  const errorHandler: ErrorRequestHandler = (error: unknown, _request, response, _next) => {
    logError('request_failed', safeErrorCode(error))
    response.status(500).json({ message: 'The API could not complete the request.' })
  }
  app.use(errorHandler)
  return app
}

function sendDashboardResponse(result: DashboardResponse, response: express.Response): void {
  const validated = dashboardResponseSchema.parse(result)
  response.status(validated.state === 'unavailable' ? 503 : 200).json(validated)
}

function localAccessMiddleware(
  request: express.Request,
  response: express.Response,
  next: express.NextFunction,
): void {
  if (!isLoopback(request.socket.remoteAddress)) {
    response
      .status(403)
      .json({ message: 'This local dashboard accepts loopback connections only.' })
    return
  }

  const host = request.get('host')
  if (!isLoopbackHost(host)) {
    response.status(403).json({ message: 'This local dashboard accepts loopback hosts only.' })
    return
  }

  const origin = request.get('origin')
  if (origin && !allowedOrigins.has(origin)) {
    response.status(403).json({ message: 'This browser origin is not allowed.' })
    return
  }
  const fetchSite = request.get('sec-fetch-site')
  if (!origin && fetchSite && !['same-origin', 'none'].includes(fetchSite)) {
    response.status(403).json({ message: 'Cross-site browser requests are not allowed.' })
    return
  }

  if (origin) {
    response.setHeader('Access-Control-Allow-Origin', origin)
    response.setHeader('Vary', 'Origin')
  }

  if (request.method === 'OPTIONS') {
    response.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS')
    response.setHeader('Access-Control-Allow-Headers', 'Content-Type')
    response.status(204).end()
    return
  }

  next()
}

function isLoopback(address: string | undefined): boolean {
  if (!address) return false
  return (
    address === '::1' ||
    address === '127.0.0.1' ||
    /^127(?:\.\d{1,3}){3}$/.test(address) ||
    address === '::ffff:127.0.0.1' ||
    /^::ffff:127(?:\.\d{1,3}){3}$/.test(address)
  )
}

function isLoopbackHost(host: string | undefined): boolean {
  if (!host) return false
  try {
    const hostname = new URL(`http://${host}`).hostname.toLowerCase()
    return hostname === 'localhost' || hostname === '127.0.0.1' || hostname === '[::1]'
  } catch {
    return false
  }
}

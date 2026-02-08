import { NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { checkHealth as checkOpenClaw, isConfigured } from '@/lib/openclaw'

export async function GET() {
  const result: Record<string, any> = {
    status: 'healthy',
    timestamp: new Date().toISOString(),
    database: 'unknown',
    openclaw: 'not_configured',
    integrations: {},
  }

  // ── Database ────────────────────────────────────────────────────────
  try {
    await prisma.$queryRaw`SELECT 1`
    result.database = 'connected'
  } catch {
    result.database = 'disconnected'
    result.status = 'degraded'
  }

  // ── OpenClaw API ────────────────────────────────────────────────────
  if (isConfigured()) {
    try {
      const ocHealth = await checkOpenClaw()
      result.openclaw = ocHealth.status
      result.openclaw_latency_ms = ocHealth.latency_ms
      if (ocHealth.status !== 'connected') {
        result.status = 'degraded'
      }
    } catch {
      result.openclaw = 'error'
      result.status = 'degraded'
    }
  }

  // ── Integration records ─────────────────────────────────────────────
  try {
    const integrations = await prisma.integration.findMany({
      select: { provider: true, status: true },
    })
    result.integrations = integrations.reduce((acc: Record<string, string>, i) => {
      acc[i.provider] = i.status
      return acc
    }, {})
  } catch {
    // non-critical
  }

  const httpStatus = result.status === 'healthy' ? 200 : result.database === 'disconnected' ? 500 : 200
  return NextResponse.json(result, { status: httpStatus })
}

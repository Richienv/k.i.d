import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { triggerBotWelcome, isConfigured } from '@/lib/openclaw'

export async function POST(request: NextRequest) {
  let rawPayload = ''

  try {
    rawPayload = await request.text()
    const body = JSON.parse(rawPayload)

    const { name, email, whatsapp, interest, client_id } = body

    if (!name || !client_id) {
      return NextResponse.json(
        { error: 'Missing required fields: name, client_id' },
        { status: 400 }
      )
    }

    // ── Store lead ──────────────────────────────────────────────────────
    const lead = await prisma.lead.create({
      data: {
        clientId: client_id,
        name,
        email,
        whatsapp,
        need: interest,
        source: 'landing_page',
        status: 'NEW',
      },
    })

    await prisma.botAction.create({
      data: {
        leadId: lead.id,
        actionType: 'lead_captured',
        description: 'Lead captured from landing page',
      },
    })

    await prisma.webhookLog.create({
      data: {
        source: 'landing_page',
        payload: rawPayload,
        processedAt: new Date(),
      },
    })

    // ── Trigger OpenClaw bot welcome ────────────────────────────────────
    let botTriggered = false

    if (isConfigured()) {
      try {
        await triggerBotWelcome({
          client_id,
          lead: {
            name,
            email,
            whatsapp,
            interest,
          },
        })
        botTriggered = true

        await prisma.botAction.create({
          data: {
            leadId: lead.id,
            actionType: 'bot_welcome_triggered',
            description: 'OpenClaw bot welcome triggered for new lead',
          },
        })

        await prisma.lead.update({
          where: { id: lead.id },
          data: { status: 'CONTACTED', lastActivityAt: new Date() },
        })
      } catch (err) {
        console.error('[LeadCapture] Failed to trigger OpenClaw bot:', err)
        await prisma.botAction.create({
          data: {
            leadId: lead.id,
            actionType: 'bot_welcome_failed',
            description: `OpenClaw bot trigger failed: ${err instanceof Error ? err.message : 'Unknown error'}`,
          },
        })
      }
    }

    return NextResponse.json({
      success: true,
      data: {
        lead_id: lead.id,
        status: botTriggered ? 'CONTACTED' : 'NEW',
        bot_triggered: botTriggered,
      },
    })
  } catch (error) {
    console.error('Lead capture error:', error)

    await prisma.webhookLog.create({
      data: {
        source: 'landing_page',
        payload: rawPayload || '{}',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    }).catch(() => {})

    return NextResponse.json(
      { error: 'Failed to capture lead' },
      { status: 500 }
    )
  }
}

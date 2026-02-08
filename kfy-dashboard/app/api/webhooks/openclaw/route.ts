import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { verifyWebhookSignature } from '@/lib/openclaw'

export async function POST(request: NextRequest) {
  let rawBody = ''

  try {
    rawBody = await request.text()

    // ── Signature verification ──────────────────────────────────────────
    const signature = request.headers.get('x-openclaw-signature')
    if (!verifyWebhookSignature(rawBody, signature)) {
      console.warn('[OpenClaw Webhook] Invalid signature')
      await prisma.webhookLog.create({
        data: {
          source: 'openclaw',
          payload: rawBody,
          error: 'Invalid webhook signature',
        },
      })
      return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
    }

    const body = JSON.parse(rawBody)

    // ── Log every webhook ───────────────────────────────────────────────
    const logEntry = await prisma.webhookLog.create({
      data: {
        source: 'openclaw',
        payload: rawBody,
      },
    })

    const { event, client_id, lead_id, lead, message, status_change, bot_response } = body

    // ── Resolve lead: by lead_id, or find/create by client_id + lead data ─
    let resolvedLeadId = lead_id

    if (!resolvedLeadId && client_id && lead) {
      const existingLead = await prisma.lead.findFirst({
        where: {
          clientId: client_id,
          OR: [
            lead.phone ? { whatsapp: lead.phone } : {},
            lead.email ? { email: lead.email } : {},
          ].filter((o) => Object.keys(o).length > 0),
        },
      })

      if (existingLead) {
        resolvedLeadId = existingLead.id
      } else if (lead.name) {
        const newLead = await prisma.lead.create({
          data: {
            clientId: client_id,
            name: lead.name,
            email: lead.email,
            whatsapp: lead.phone,
            source: lead.channel || 'whatsapp',
            status: 'NEW',
          },
        })
        resolvedLeadId = newLead.id

        await prisma.botAction.create({
          data: {
            leadId: newLead.id,
            actionType: 'lead_auto_created',
            description: `Lead auto-created from OpenClaw ${event} event`,
          },
        })
      }
    }

    if (!resolvedLeadId) {
      await prisma.webhookLog.update({
        where: { id: logEntry.id },
        data: { error: 'Could not resolve lead_id', processedAt: new Date() },
      })
      return NextResponse.json({ error: 'Could not resolve lead' }, { status: 400 })
    }

    // ── Route event ─────────────────────────────────────────────────────
    switch (event) {
      case 'message.received':
        await handleMessageReceived(resolvedLeadId, message, body)
        break

      case 'status.changed':
        await handleStatusChange(resolvedLeadId, status_change)
        break

      case 'meeting.booked':
        await handleMeetingBooked(resolvedLeadId, body)
        break

      case 'bot.action':
        await handleBotAction(resolvedLeadId, body)
        break

      case 'qualification.scored':
        await handleQualificationScored(resolvedLeadId, body)
        break

      default:
        console.log('[OpenClaw Webhook] Unknown event:', event)
    }

    await prisma.webhookLog.update({
      where: { id: logEntry.id },
      data: { processedAt: new Date() },
    })

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('[OpenClaw Webhook] Error:', error)

    await prisma.webhookLog.create({
      data: {
        source: 'openclaw',
        payload: rawBody || '{}',
        error: error instanceof Error ? error.message : 'Unknown error',
      },
    }).catch(() => {})

    return NextResponse.json(
      { error: 'Failed to process webhook' },
      { status: 500 }
    )
  }
}

async function handleMessageReceived(leadId: string, message: any, body: any) {
  const lead = await prisma.lead.findUnique({ where: { id: leadId } })
  if (!lead) return

  let conversation = await prisma.conversation.findFirst({
    where: {
      leadId,
      channel: message.channel || 'whatsapp',
    },
  })

  if (!conversation) {
    conversation = await prisma.conversation.create({
      data: {
        leadId,
        channel: message.channel || 'whatsapp',
      },
    })
  }

  await prisma.message.create({
    data: {
      conversationId: conversation.id,
      content: message.content || message.text,
      senderType: message.direction === 'inbound' ? 'lead' : 'bot',
      channel: message.channel || 'whatsapp',
    },
  })

  if (body.bot_response) {
    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content: body.bot_response.content,
        senderType: 'bot',
        channel: message.channel || 'whatsapp',
      },
    })
  }

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      status: body.bot_response?.status_change?.split('→')[1]?.trim() || lead.status,
      lastActivityAt: new Date(),
    },
  })
}

async function handleStatusChange(leadId: string, statusChange: string) {
  const newStatus = statusChange.split('→')[1]?.trim()
  if (!newStatus) return

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      status: newStatus,
      lastActivityAt: new Date(),
    },
  })

  await prisma.botAction.create({
    data: {
      leadId,
      actionType: 'status_changed',
      description: `Status changed: ${statusChange}`,
    },
  })
}

async function handleMeetingBooked(leadId: string, body: any) {
  const { meeting } = body

  await prisma.meeting.create({
    data: {
      leadId,
      scheduledAt: new Date(meeting.scheduled_at),
      status: 'booked',
      calendarEventId: meeting.calendar_event_id,
      notes: meeting.notes,
    },
  })

  await prisma.lead.update({
    where: { id: leadId },
    data: {
      status: 'MEETING_BOOKED',
      lastActivityAt: new Date(),
    },
  })

  await prisma.botAction.create({
    data: {
      leadId,
      actionType: 'meeting_booked',
      description: 'Meeting successfully booked',
    },
  })
}

async function handleBotAction(leadId: string, body: any) {
  const { action } = body

  await prisma.botAction.create({
    data: {
      leadId,
      actionType: action.type,
      description: action.description,
    },
  })

  if (action.score_update) {
    await prisma.lead.update({
      where: { id: leadId },
      data: {
        score: action.score_update,
        lastActivityAt: new Date(),
      },
    })
  }
}

async function handleQualificationScored(leadId: string, body: any) {
  const { score, breakdown, qualified } = body

  const updateData: any = {
    score: score ?? 0,
    lastActivityAt: new Date(),
  }

  if (breakdown) {
    if (breakdown.budget) updateData.budget = breakdown.budget
    if (breakdown.timeline) updateData.timeline = breakdown.timeline
    if (breakdown.need) updateData.need = breakdown.need
    if (breakdown.location) updateData.location = breakdown.location
  }

  if (qualified === true) {
    updateData.status = 'QUALIFIED'
  }

  await prisma.lead.update({
    where: { id: leadId },
    data: updateData,
  })

  await prisma.botAction.create({
    data: {
      leadId,
      actionType: 'qualification_scored',
      description: `Qualification score: ${score}/100${qualified ? ' — QUALIFIED' : ''}`,
    },
  })
}

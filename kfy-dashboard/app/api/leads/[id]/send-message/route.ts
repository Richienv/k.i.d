import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'
import { sendMessage as openclawSendMessage, isConfigured, OpenClawError } from '@/lib/openclaw'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { content, channel } = body

    if (!content || !channel) {
      return NextResponse.json(
        { error: 'Missing required fields: content, channel' },
        { status: 400 }
      )
    }

    const lead = await prisma.lead.findUnique({
      where: { id },
      include: { client: true },
    })

    if (!lead) {
      return NextResponse.json(
        { error: 'Lead not found' },
        { status: 404 }
      )
    }

    // ── Send through OpenClaw if configured ─────────────────────────────
    let delivered = false
    let openclawMessageId: string | null = null

    if (isConfigured()) {
      try {
        const ocResult = await openclawSendMessage({
          lead_id: id,
          content,
          sender_type: 'human',
          channel: channel as 'whatsapp' | 'email',
        })
        delivered = ocResult.delivered
        openclawMessageId = ocResult.message_id
      } catch (err) {
        console.error('[SendMessage] OpenClaw delivery failed:', err)
        // Continue — still store locally so dashboard reflects the attempt
      }
    }

    // ── Store locally ───────────────────────────────────────────────────
    let conversation = await prisma.conversation.findFirst({
      where: { leadId: id, channel },
    })

    if (!conversation) {
      conversation = await prisma.conversation.create({
        data: { leadId: id, channel },
      })
    }

    await prisma.message.create({
      data: {
        conversationId: conversation.id,
        content,
        senderType: 'human',
        channel,
      },
    })

    await prisma.botAction.create({
      data: {
        leadId: id,
        actionType: 'human_message_sent',
        description: `Manual message sent via ${channel}${delivered ? ' (delivered)' : isConfigured() ? ' (delivery failed)' : ' (local only)'}`,
      },
    })

    await prisma.lead.update({
      where: { id },
      data: {
        status: 'ESCALATED',
        lastActivityAt: new Date(),
      },
    })

    return NextResponse.json({
      success: true,
      delivered,
      openclaw_message_id: openclawMessageId,
      message: delivered
        ? 'Message sent and delivered via OpenClaw'
        : isConfigured()
        ? 'Message stored but OpenClaw delivery failed'
        : 'Message stored locally (OpenClaw not configured)',
    })
  } catch (error) {
    console.error('Error sending message:', error)
    return NextResponse.json(
      { error: 'Failed to send message' },
      { status: 500 }
    )
  }
}

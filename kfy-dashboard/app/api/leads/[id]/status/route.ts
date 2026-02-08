import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const body = await request.json()
    const { status } = body

    if (!status) {
      return NextResponse.json({ error: 'Status is required' }, { status: 400 })
    }

    const validStatuses = [
      'NEW',
      'CONTACTED',
      'ENGAGED',
      'QUALIFYING',
      'QUALIFIED',
      'BOOKING_SENT',
      'MEETING_BOOKED',
      'ESCALATED',
      'WON',
      'LOST',
    ]

    if (!validStatuses.includes(status)) {
      return NextResponse.json({ error: 'Invalid status' }, { status: 400 })
    }

    const lead = await prisma.lead.findUnique({ where: { id } })

    if (!lead) {
      return NextResponse.json({ error: 'Lead not found' }, { status: 404 })
    }

    const oldStatus = lead.status

    const updatedLead = await prisma.lead.update({
      where: { id },
      data: {
        status,
        lastActivityAt: new Date(),
      },
    })

    // Log the status change as a bot action
    await prisma.botAction.create({
      data: {
        leadId: id,
        actionType: 'status_changed',
        description: `Status changed: ${oldStatus} → ${status}`,
      },
    })

    return NextResponse.json({ data: updatedLead })
  } catch (error) {
    console.error('[Lead Status Update] Error:', error)
    return NextResponse.json(
      { error: 'Failed to update lead status' },
      { status: 500 }
    )
  }
}

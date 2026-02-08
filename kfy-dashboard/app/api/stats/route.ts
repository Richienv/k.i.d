import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(request: NextRequest) {
  try {
    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ error: 'No client found' }, { status: 404 })
    }

    const today = new Date()
    today.setHours(0, 0, 0, 0)

    const [
      totalLeads,
      newLeadsToday,
      statusCounts,
      meetingsBooked,
      recentLeads,
      recentActions,
    ] = await Promise.all([
      prisma.lead.count({ where: { clientId: client.id } }),
      prisma.lead.count({
        where: { clientId: client.id, createdAt: { gte: today } },
      }),
      prisma.lead.groupBy({
        by: ['status'],
        where: { clientId: client.id },
        _count: { status: true },
      }),
      prisma.meeting.count({
        where: { lead: { clientId: client.id }, status: 'booked' },
      }),
      prisma.lead.findMany({
        where: { clientId: client.id },
        orderBy: { lastActivityAt: 'desc' },
        take: 5,
        select: {
          id: true,
          name: true,
          status: true,
          source: true,
          score: true,
          lastActivityAt: true,
        },
      }),
      prisma.botAction.findMany({
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: {
          lead: { select: { name: true } },
        },
      }),
    ])

    const counts = statusCounts.reduce((acc, item) => {
      acc[item.status] = item._count.status
      return acc
    }, {} as Record<string, number>)

    const qualifiedCount =
      (counts['QUALIFIED'] || 0) +
      (counts['BOOKING_SENT'] || 0) +
      (counts['MEETING_BOOKED'] || 0) +
      (counts['WON'] || 0)

    return NextResponse.json({
      data: {
        clientId: client.id,
        totalLeads,
        newLeadsToday,
        qualifiedCount,
        meetingsBooked,
        statusCounts: counts,
        recentLeads,
        recentActions,
      },
    })
  } catch (error) {
    console.error('Stats error:', error)
    return NextResponse.json({ error: 'Failed to fetch stats' }, { status: 500 })
  }
}

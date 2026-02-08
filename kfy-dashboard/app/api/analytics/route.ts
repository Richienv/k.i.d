import { prisma } from '@/lib/prisma'
import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const client = await prisma.client.findFirst()
    if (!client) {
      return NextResponse.json({ data: null })
    }

    const now = new Date()

    // ── Leads per day (last 14 days) ──────────────────────────────────
    const days = 14
    const startDate = new Date(now)
    startDate.setDate(startDate.getDate() - days)
    startDate.setHours(0, 0, 0, 0)

    const allLeads = await prisma.lead.findMany({
      where: { clientId: client.id, createdAt: { gte: startDate } },
      select: { createdAt: true },
    })

    const dailyCounts: { date: string; count: number }[] = []
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(now)
      d.setDate(d.getDate() - i)
      const key = d.toISOString().slice(0, 10)
      const count = allLeads.filter(
        (l) => l.createdAt.toISOString().slice(0, 10) === key
      ).length
      dailyCounts.push({ date: key, count })
    }

    // ── Status breakdown ──────────────────────────────────────────────
    const leads = await prisma.lead.findMany({
      where: { clientId: client.id },
      select: { status: true, source: true, score: true },
    })

    const statusBreakdown: Record<string, number> = {}
    const sourceBreakdown: Record<string, number> = {}
    let totalScore = 0

    for (const lead of leads) {
      statusBreakdown[lead.status] = (statusBreakdown[lead.status] || 0) + 1
      const src = lead.source.replace(/_/g, ' ')
      sourceBreakdown[src] = (sourceBreakdown[src] || 0) + 1
      totalScore += lead.score
    }

    const avgScore = leads.length > 0 ? Math.round(totalScore / leads.length) : 0

    // ── Funnel metrics ────────────────────────────────────────────────
    const totalLeads = leads.length
    const qualifiedStatuses = ['QUALIFIED', 'BOOKING_SENT', 'MEETING_BOOKED', 'WON']
    const qualifiedCount = leads.filter((l) =>
      qualifiedStatuses.includes(l.status)
    ).length
    const meetingsBooked = await prisma.meeting.count({
      where: { lead: { clientId: client.id } },
    })
    const wonCount = leads.filter((l) => l.status === 'WON').length

    // ── Response time (avg time between lead creation and first bot message) ──
    const leadsWithConvos = await prisma.lead.findMany({
      where: { clientId: client.id },
      select: {
        createdAt: true,
        conversations: {
          select: {
            messages: {
              where: { senderType: 'bot' },
              orderBy: { createdAt: 'asc' },
              take: 1,
              select: { createdAt: true },
            },
          },
        },
      },
    })

    let totalResponseMs = 0
    let responseCount = 0
    for (const lead of leadsWithConvos) {
      for (const convo of lead.conversations) {
        if (convo.messages.length > 0) {
          const diff =
            convo.messages[0].createdAt.getTime() - lead.createdAt.getTime()
          if (diff >= 0) {
            totalResponseMs += diff
            responseCount++
          }
        }
      }
    }
    const avgResponseMinutes =
      responseCount > 0
        ? Math.round(totalResponseMs / responseCount / 60000)
        : 0

    // ── Bot actions count ─────────────────────────────────────────────
    const botActionsCount = await prisma.botAction.count({
      where: { lead: { clientId: client.id } },
    })

    // ── Messages count ────────────────────────────────────────────────
    const messagesCount = await prisma.message.count({
      where: { conversation: { lead: { clientId: client.id } } },
    })

    return NextResponse.json({
      data: {
        dailyCounts,
        statusBreakdown,
        sourceBreakdown,
        funnel: {
          totalLeads,
          qualifiedCount,
          meetingsBooked,
          wonCount,
        },
        summary: {
          avgScore,
          avgResponseMinutes,
          botActionsCount,
          messagesCount,
          conversionRate:
            totalLeads > 0
              ? Math.round((qualifiedCount / totalLeads) * 100)
              : 0,
          closeRate:
            totalLeads > 0
              ? Math.round((wonCount / totalLeads) * 100)
              : 0,
        },
      },
    })
  } catch (error) {
    console.error('[analytics] GET error:', error)
    return NextResponse.json({ error: 'Failed to fetch analytics' }, { status: 500 })
  }
}

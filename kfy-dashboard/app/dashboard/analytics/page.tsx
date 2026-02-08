import { prisma } from '@/lib/prisma'
import { AnalyticsClient } from './analytics-client'

async function getAnalytics() {
  const client = await prisma.client.findFirst()
  if (!client) return null

  const now = new Date()
  const days = 14
  const startDate = new Date(now)
  startDate.setDate(startDate.getDate() - days)
  startDate.setHours(0, 0, 0, 0)

  const allLeadsInRange = await prisma.lead.findMany({
    where: { clientId: client.id, createdAt: { gte: startDate } },
    select: { createdAt: true },
  })

  const dailyCounts: { date: string; count: number }[] = []
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(now)
    d.setDate(d.getDate() - i)
    const key = d.toISOString().slice(0, 10)
    const count = allLeadsInRange.filter(
      (l) => l.createdAt.toISOString().slice(0, 10) === key
    ).length
    dailyCounts.push({ date: key, count })
  }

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
  const totalLeads = leads.length
  const qualifiedStatuses = ['QUALIFIED', 'BOOKING_SENT', 'MEETING_BOOKED', 'WON']
  const qualifiedCount = leads.filter((l) => qualifiedStatuses.includes(l.status)).length
  const meetingsBooked = await prisma.meeting.count({
    where: { lead: { clientId: client.id } },
  })
  const wonCount = leads.filter((l) => l.status === 'WON').length

  const botActionsCount = await prisma.botAction.count({
    where: { lead: { clientId: client.id } },
  })
  const messagesCount = await prisma.message.count({
    where: { conversation: { lead: { clientId: client.id } } },
  })

  return {
    dailyCounts,
    statusBreakdown,
    sourceBreakdown,
    funnel: { totalLeads, qualifiedCount, meetingsBooked, wonCount },
    summary: {
      avgScore,
      botActionsCount,
      messagesCount,
      conversionRate: totalLeads > 0 ? Math.round((qualifiedCount / totalLeads) * 100) : 0,
      closeRate: totalLeads > 0 ? Math.round((wonCount / totalLeads) * 100) : 0,
    },
  }
}

export default async function AnalyticsPage() {
  const data = await getAnalytics()

  if (!data) {
    return (
      <div className="p-8 text-center text-muted-foreground">
        No client data found. Please run seeding first.
      </div>
    )
  }

  return <AnalyticsClient data={data} />
}

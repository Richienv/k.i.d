import { prisma } from '@/lib/prisma'
import { OverviewClient } from './overview-client'

async function getInitialMetrics() {
  const client = await prisma.client.findFirst()
  if (!client) return null

  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [totalLeads, newLeadsToday, qualifiedLeads, meetingsBooked, recentLeads] =
    await Promise.all([
      prisma.lead.count({ where: { clientId: client.id } }),
      prisma.lead.count({
        where: { clientId: client.id, createdAt: { gte: today } },
      }),
      prisma.lead.count({
        where: {
          clientId: client.id,
          status: { in: ['QUALIFIED', 'BOOKING_SENT', 'MEETING_BOOKED', 'WON'] },
        },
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
          lastActivityAt: true,
          source: true,
          score: true,
        },
      }),
    ])

  return {
    totalLeads,
    newLeadsToday,
    qualifiedLeads,
    meetingsBooked,
    recentLeads: recentLeads.map((l: typeof recentLeads[number]) => ({
      ...l,
      lastActivityAt: l.lastActivityAt.toISOString(),
    })),
  }
}

export default async function DashboardPage() {
  const metrics = await getInitialMetrics()

  if (!metrics) {
    return <div className="p-8">No client data found. Please run seeding.</div>
  }

  return <OverviewClient initialMetrics={metrics} />
}

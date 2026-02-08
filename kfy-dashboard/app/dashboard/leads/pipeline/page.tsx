import { prisma } from '@/lib/prisma'
import { PipelineClient } from './pipeline-client'

async function getLeadsByStatus() {
  const client = await prisma.client.findFirst()
  if (!client) return { columns: [], leads: {} }

  const leads = await prisma.lead.findMany({
    where: { clientId: client.id },
    orderBy: { lastActivityAt: 'desc' },
    include: {
      meetings: {
        where: { status: 'booked' },
        take: 1,
      },
      _count: {
        select: { conversations: true },
      },
    },
  })

  const columns = [
    { id: 'NEW', label: 'New', color: 'bg-blue-500' },
    { id: 'CONTACTED', label: 'Contacted', color: 'bg-cyan-500' },
    { id: 'ENGAGED', label: 'Engaged', color: 'bg-teal-500' },
    { id: 'QUALIFYING', label: 'Qualifying', color: 'bg-amber-500' },
    { id: 'QUALIFIED', label: 'Qualified', color: 'bg-emerald-500' },
    { id: 'BOOKING_SENT', label: 'Booking Sent', color: 'bg-purple-500' },
    { id: 'MEETING_BOOKED', label: 'Meeting Booked', color: 'bg-indigo-500' },
    { id: 'WON', label: 'Won', color: 'bg-green-500' },
  ]

  const leadsByStatus: Record<string, typeof leads> = {}
  columns.forEach((col) => {
    leadsByStatus[col.id] = leads
      .filter((l) => l.status === col.id)
      .map((l) => ({
        ...l,
        createdAt: l.createdAt.toISOString(),
        updatedAt: l.updatedAt.toISOString(),
        lastActivityAt: l.lastActivityAt.toISOString(),
        meetings: l.meetings.map((m) => ({
          ...m,
          scheduledAt: m.scheduledAt.toISOString(),
          createdAt: m.createdAt.toISOString(),
          updatedAt: m.updatedAt.toISOString(),
        })),
      }))
  })

  return { columns, leads: leadsByStatus }
}

export default async function PipelinePage() {
  const { columns, leads } = await getLeadsByStatus()

  return <PipelineClient columns={columns} initialLeads={leads} />
}

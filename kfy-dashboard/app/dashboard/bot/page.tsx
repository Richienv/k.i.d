import { prisma } from "@/lib/prisma"
import { BotControlClient } from "./bot-control-client"

async function getBotData() {
  const client = await prisma.client.findFirst({
    include: {
      integrations: true,
      settings: true,
    },
  })

  if (!client) return null

  // Get bot activity stats
  const today = new Date()
  today.setHours(0, 0, 0, 0)

  const [
    totalMessages,
    messagesToday,
    totalLeads,
    leadsToday,
    meetingsBooked,
    recentActions,
  ] = await Promise.all([
    prisma.message.count({
      where: { conversation: { lead: { clientId: client.id } } },
    }),
    prisma.message.count({
      where: {
        conversation: { lead: { clientId: client.id } },
        createdAt: { gte: today },
      },
    }),
    prisma.lead.count({ where: { clientId: client.id } }),
    prisma.lead.count({
      where: { clientId: client.id, createdAt: { gte: today } },
    }),
    prisma.meeting.count({
      where: { lead: { clientId: client.id }, status: "booked" },
    }),
    prisma.botAction.findMany({
      where: { lead: { clientId: client.id } },
      orderBy: { createdAt: "desc" },
      take: 10,
      include: {
        lead: { select: { name: true } },
      },
    }),
  ])

  // Parse settings from key-value pairs
  const settingsMap = new Map(
    client.settings.map((s) => [s.key, s.value])
  )

  const whatsappIntegration = client.integrations.find(
    (i) => i.provider === "whatsapp"
  )

  return {
    client: {
      id: client.id,
      name: client.brandName,
      botActive: settingsMap.get("botActive") !== "false",
      botTone: client.botTone || "friendly",
      openclawWorkspaceId: client.openclawWorkspaceId,
    },
    whatsapp: whatsappIntegration
      ? {
          status: whatsappIntegration.status,
          connectedAt: whatsappIntegration.createdAt?.toISOString(),
        }
      : null,
    stats: {
      totalMessages,
      messagesToday,
      totalLeads,
      leadsToday,
      meetingsBooked,
    },
    recentActions: recentActions.map((a) => ({
      id: a.id,
      type: a.actionType,
      description: a.description,
      leadName: a.lead.name,
      createdAt: a.createdAt.toISOString(),
    })),
  }
}

export default async function BotControlPage() {
  const data = await getBotData()

  if (!data) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-muted-foreground">No client data found.</p>
      </div>
    )
  }

  return <BotControlClient initialData={data} />
}

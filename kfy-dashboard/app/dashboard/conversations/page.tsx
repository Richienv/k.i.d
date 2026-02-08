import { prisma } from "@/lib/prisma"
import { ConversationsClient } from "./conversations-client"

async function getConversations() {
  const client = await prisma.client.findFirst()
  if (!client) return null

  const conversations = await prisma.conversation.findMany({
    where: { lead: { clientId: client.id } },
    orderBy: { updatedAt: "desc" },
    take: 50,
    include: {
      lead: {
        select: {
          id: true,
          name: true,
          status: true,
          whatsapp: true,
          email: true,
          score: true,
        },
      },
      messages: {
        orderBy: { createdAt: "desc" },
        take: 1,
      },
      _count: {
        select: { messages: true },
      },
    },
  })

  return conversations.map((c) => ({
    id: c.id,
    channel: c.channel,
    updatedAt: c.updatedAt.toISOString(),
    lead: c.lead,
    lastMessage: c.messages[0]
      ? {
          content: c.messages[0].content,
          senderType: c.messages[0].senderType,
          createdAt: c.messages[0].createdAt.toISOString(),
        }
      : null,
    messageCount: c._count.messages,
  }))
}

export default async function ConversationsPage() {
  const conversations = await getConversations()

  if (!conversations) {
    return (
      <div className="flex min-h-[400px] items-center justify-center">
        <p className="text-muted-foreground">No client data found.</p>
      </div>
    )
  }

  return <ConversationsClient initialConversations={conversations} />
}

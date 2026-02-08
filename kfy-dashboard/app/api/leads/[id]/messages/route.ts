import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/prisma'

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params
    const conversations = await prisma.conversation.findMany({
      where: { leadId: id },
      include: {
        messages: {
          orderBy: {
            createdAt: 'asc',
          },
        },
      },
    })

    type ConversationWithMessages = (typeof conversations)[number]
    type MessageRow = ConversationWithMessages['messages'][number]

    const allMessages = conversations
      .flatMap((conv: ConversationWithMessages) =>
        conv.messages.map((msg: MessageRow) => ({
        ...msg,
        channel: conv.channel,
      }))
      )
      .sort(
        (
          a: (typeof allMessages)[number],
          b: (typeof allMessages)[number]
        ) => a.createdAt.getTime() - b.createdAt.getTime()
      )

    return NextResponse.json({ data: allMessages })
  } catch (error) {
    console.error('Error fetching messages:', error)
    return NextResponse.json(
      { error: 'Failed to fetch messages' },
      { status: 500 }
    )
  }
}

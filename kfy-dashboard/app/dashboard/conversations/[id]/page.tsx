import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import Link from "next/link"
import {
  ArrowLeft,
  Bot,
  User,
  Phone,
  Mail,
  Calendar,
  Star,
  MessageSquare,
} from "lucide-react"
import { StatusBadge } from "@/components/status-badge"
import { ConversationTimeline } from "./conversation-timeline"

async function getConversation(id: string) {
  const conversation = await prisma.conversation.findUnique({
    where: { id },
    include: {
      lead: {
        include: {
          botActions: {
            orderBy: { createdAt: "desc" },
            take: 20,
          },
          meetings: {
            orderBy: { scheduledAt: "desc" },
          },
        },
      },
      messages: {
        orderBy: { createdAt: "asc" },
      },
    },
  })

  if (!conversation) return null

  return {
    id: conversation.id,
    channel: conversation.channel,
    createdAt: conversation.createdAt.toISOString(),
    updatedAt: conversation.updatedAt.toISOString(),
    lead: {
      id: conversation.lead.id,
      name: conversation.lead.name,
      email: conversation.lead.email,
      whatsapp: conversation.lead.whatsapp,
      status: conversation.lead.status,
      score: conversation.lead.score,
      source: conversation.lead.source,
      createdAt: conversation.lead.createdAt.toISOString(),
    },
    messages: conversation.messages.map((m) => ({
      id: m.id,
      content: m.content,
      senderType: m.senderType,
      channel: m.channel,
      createdAt: m.createdAt.toISOString(),
    })),
    botActions: conversation.lead.botActions.map((a) => ({
      id: a.id,
      actionType: a.actionType,
      description: a.description,
      createdAt: a.createdAt.toISOString(),
    })),
    meetings: conversation.lead.meetings.map((m) => ({
      id: m.id,
      scheduledAt: m.scheduledAt.toISOString(),
      status: m.status,
      notes: m.notes,
    })),
  }
}

export default async function ConversationDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const conversation = await getConversation(id)

  if (!conversation) return notFound()

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/conversations"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-border/60 transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl font-bold">
              {conversation.lead.name}
            </h1>
            <StatusBadge status={conversation.lead.status} />
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Conversation via {conversation.channel} • Started{" "}
            {new Date(conversation.createdAt).toLocaleDateString("en-US", {
              month: "long",
              day: "numeric",
              year: "numeric",
            })}
          </p>
        </div>
        <Link
          href={`/dashboard/leads/${conversation.lead.id}`}
          className="flex items-center gap-2 rounded-full border border-border/60 px-4 py-2 text-sm font-medium transition-colors hover:bg-secondary"
        >
          View Lead Profile
        </Link>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left: Lead Info */}
        <div className="space-y-4">
          {/* Contact Card */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              Contact Info
            </h3>
            <div className="mt-3 space-y-2.5">
              {conversation.lead.whatsapp && (
                <div className="flex items-center gap-2.5 text-sm">
                  <Phone
                    className="h-3.5 w-3.5 text-muted-foreground/60"
                    strokeWidth={1.5}
                  />
                  <span>{conversation.lead.whatsapp}</span>
                </div>
              )}
              {conversation.lead.email && (
                <div className="flex items-center gap-2.5 text-sm">
                  <Mail
                    className="h-3.5 w-3.5 text-muted-foreground/60"
                    strokeWidth={1.5}
                  />
                  <span>{conversation.lead.email}</span>
                </div>
              )}
            </div>
          </div>

          {/* Stats Card */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
              Conversation Stats
            </h3>
            <div className="mt-3 grid grid-cols-2 gap-4">
              <div>
                <div className="flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5 text-muted-foreground/60" />
                  <span className="font-serif text-xl font-bold">
                    {conversation.messages.length}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">Messages</p>
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <Star className="h-3.5 w-3.5 text-amber-500" />
                  <span className="font-serif text-xl font-bold">
                    {conversation.lead.score}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground">Lead Score</p>
              </div>
            </div>
          </div>

          {/* Meetings */}
          {conversation.meetings.length > 0 && (
            <div className="rounded-lg border border-border/60 bg-card p-5">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                Scheduled Meetings
              </h3>
              <div className="mt-3 space-y-2">
                {conversation.meetings.map((meeting) => (
                  <div
                    key={meeting.id}
                    className="flex items-center gap-2.5 rounded-md bg-secondary p-2.5"
                  >
                    <Calendar className="h-4 w-4 text-indigo-500" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {new Date(meeting.scheduledAt).toLocaleDateString(
                          "en-US",
                          {
                            weekday: "short",
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          }
                        )}
                      </p>
                      {meeting.notes && (
                        <p className="text-xs text-muted-foreground">
                          {meeting.notes}
                        </p>
                      )}
                    </div>
                    <span className="rounded-full border border-border/60 px-2 py-0.5 text-[10px] font-medium uppercase">
                      {meeting.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* Right: Timeline */}
        <div className="lg:col-span-2">
          <ConversationTimeline
            messages={conversation.messages}
            botActions={conversation.botActions}
            leadName={conversation.lead.name}
          />
        </div>
      </div>
    </div>
  )
}

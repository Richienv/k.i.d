import { prisma } from '@/lib/prisma'
import { notFound } from 'next/navigation'
import { StatusBadge } from '@/components/status-badge'
import {
  Mail,
  Phone,
  MapPin,
  DollarSign,
  Clock,
  Target,
  ArrowLeft,
  Bot,
  Calendar,
} from 'lucide-react'
import Link from 'next/link'
import { LeadActions } from './lead-actions'

async function getLead(id: string) {
  return prisma.lead.findUnique({
    where: { id },
    include: {
      client: true,
      conversations: {
        include: {
          messages: {
            orderBy: { createdAt: 'asc' },
          },
        },
      },
      botActions: {
        orderBy: { createdAt: 'desc' },
        take: 10,
      },
      meetings: {
        orderBy: { scheduledAt: 'desc' },
      },
    },
  })
}

export default async function LeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const lead = await getLead(id)

  if (!lead) return notFound()

  const allMessages = lead.conversations.flatMap((conv) =>
    conv.messages.map((msg) => ({
      ...msg,
      conversationChannel: conv.channel,
    }))
  ).sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime())

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Link
          href="/dashboard/leads"
          className="flex h-7 w-7 items-center justify-center rounded-full border border-border/60 transition-colors hover:bg-secondary"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
        </Link>
        <div className="flex-1">
          <div className="flex items-center gap-3">
            <h1 className="font-serif text-2xl font-bold">{lead.name}</h1>
            <StatusBadge status={lead.status} />
            <span className="rounded-full border border-border/60 px-2.5 py-0.5 font-serif text-xs font-bold tabular-nums">
              {lead.score}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Added {new Date(lead.createdAt).toLocaleDateString('en-US', {
              month: 'long',
              day: 'numeric',
              year: 'numeric',
            })} via {lead.source.replace('_', ' ')}
          </p>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left column */}
        <div className="space-y-5">
          {/* Contact */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Contact</h3>
            <div className="mt-3 space-y-2.5">
              {lead.email && (
                <div className="flex items-center gap-2.5 text-sm">
                  <Mail className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                  <span>{lead.email}</span>
                </div>
              )}
              {lead.whatsapp && (
                <div className="flex items-center gap-2.5 text-sm">
                  <Phone className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                  <span>{lead.whatsapp}</span>
                </div>
              )}
              {lead.location && (
                <div className="flex items-center gap-2.5 text-sm">
                  <MapPin className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                  <span>{lead.location}</span>
                </div>
              )}
            </div>
          </div>

          {/* Qualification */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Qualification</h3>
            <div className="mt-3 space-y-2.5">
              <div className="flex items-center gap-2.5 text-sm">
                <DollarSign className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                <span className="text-muted-foreground">Budget:</span>
                <span className="font-medium">{lead.budget || '—'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <Clock className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                <span className="text-muted-foreground">Timeline:</span>
                <span className="font-medium">{lead.timeline?.replace('_', ' ') || '—'}</span>
              </div>
              <div className="flex items-center gap-2.5 text-sm">
                <Target className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                <span className="text-muted-foreground">Need:</span>
                <span className="font-medium">{lead.need || '—'}</span>
              </div>

              <div className="mt-4 rounded-md bg-secondary p-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium">Score</span>
                  <span className="font-serif text-lg font-bold">{lead.score}/100</span>
                </div>
                <div className="mt-2 h-1.5 w-full rounded-full bg-background">
                  <div
                    className="h-1.5 rounded-full bg-foreground transition-all"
                    style={{ width: `${lead.score}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[10px] text-muted-foreground">
                  {lead.score >= 70 ? 'Qualified' : lead.score >= 40 ? 'Partially qualified' : 'Not yet qualified'}
                </p>
              </div>
            </div>
          </div>

          <LeadActions leadId={lead.id} currentStatus={lead.status} />
        </div>

        {/* Right column: Conversation + Activity */}
        <div className="space-y-5 lg:col-span-2">
          {/* Conversation */}
          <div className="flex max-h-[550px] flex-col rounded-lg border border-border/60 bg-card">
            <div className="border-b border-border/60 px-5 py-3">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Conversation</h3>
            </div>
            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {allMessages.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">
                  No messages yet.
                </p>
              ) : (
                allMessages.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.senderType === 'lead' ? 'justify-start' : 'justify-end'}`}
                  >
                    <div
                      className={`max-w-[80%] rounded-xl px-4 py-2.5 ${
                        msg.senderType === 'lead'
                          ? 'rounded-bl-sm bg-secondary'
                          : msg.senderType === 'bot'
                          ? 'rounded-br-sm bg-foreground/5'
                          : 'rounded-br-sm bg-amber-500/10'
                      }`}
                    >
                      <div className="mb-1 flex items-center gap-1.5">
                        {msg.senderType === 'bot' && <Bot className="h-2.5 w-2.5 text-muted-foreground" />}
                        <span className="text-[9px] font-medium uppercase tracking-wider text-muted-foreground">
                          {msg.senderType === 'bot'
                            ? 'ClawdBot'
                            : msg.senderType === 'human'
                            ? 'You'
                            : lead.name}
                        </span>
                        <span className="text-[9px] text-muted-foreground/50">
                          {msg.conversationChannel}
                        </span>
                      </div>
                      <p className="text-[13px] leading-relaxed">{msg.content}</p>
                      <p className="mt-1 text-[9px] tabular-nums text-muted-foreground/50">
                        {new Date(msg.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Bot Activity */}
          <div className="rounded-lg border border-border/60 bg-card p-5">
            <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Bot Activity</h3>
            {lead.botActions.length === 0 ? (
              <p className="mt-3 text-sm text-muted-foreground">No bot actions yet.</p>
            ) : (
              <div className="mt-3 space-y-3">
                {lead.botActions.map((action) => (
                  <div key={action.id} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-5 w-5 items-center justify-center rounded-full bg-secondary">
                      <Bot className="h-2.5 w-2.5 text-muted-foreground" />
                    </div>
                    <div>
                      <p className="text-sm">{action.description}</p>
                      <p className="text-[10px] tabular-nums text-muted-foreground">
                        {new Date(action.createdAt).toLocaleString('en-US', {
                          month: 'short',
                          day: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Meetings */}
          {lead.meetings.length > 0 && (
            <div className="rounded-lg border border-border/60 bg-card p-5">
              <h3 className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Meetings</h3>
              <div className="mt-3 space-y-2">
                {lead.meetings.map((meeting) => (
                  <div key={meeting.id} className="flex items-center justify-between rounded-md bg-secondary p-3">
                    <div className="flex items-center gap-2.5">
                      <Calendar className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
                      <div>
                        <p className="text-sm font-medium">
                          {new Date(meeting.scheduledAt).toLocaleDateString('en-US', {
                            weekday: 'short',
                            month: 'short',
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                        {meeting.notes && (
                          <p className="text-xs text-muted-foreground">{meeting.notes}</p>
                        )}
                      </div>
                    </div>
                    <span className="rounded-full border border-border/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {meeting.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

import { prisma } from '@/lib/prisma'
import { Calendar, Video, Clock } from 'lucide-react'
import Link from 'next/link'

async function getMeetings() {
  const client = await prisma.client.findFirst()
  if (!client) return { upcoming: [], past: [] }

  const now = new Date()

  const meetings = await prisma.meeting.findMany({
    where: {
      lead: { clientId: client.id },
    },
    include: {
      lead: {
        select: {
          id: true,
          name: true,
          email: true,
          whatsapp: true,
          need: true,
        },
      },
    },
    orderBy: { scheduledAt: 'asc' },
  })

  return {
    upcoming: meetings.filter((m) => new Date(m.scheduledAt) >= now),
    past: meetings.filter((m) => new Date(m.scheduledAt) < now),
  }
}

function MeetingRow({ meeting }: { meeting: any }) {
  return (
    <div className="grid grid-cols-[1fr_140px_90px_1fr] items-center gap-4 px-5 py-3 transition-colors hover:bg-secondary/30">
      <div>
        <Link
          href={`/dashboard/leads/${meeting.lead.id}`}
          className="text-sm font-medium transition-colors hover:text-foreground/70"
        >
          {meeting.lead.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {meeting.lead.email || meeting.lead.whatsapp}
        </p>
      </div>
      <div>
        <p className="text-sm font-medium tabular-nums">
          {new Date(meeting.scheduledAt).toLocaleDateString('en-US', {
            weekday: 'short',
            month: 'short',
            day: 'numeric',
          })}
        </p>
        <p className="text-xs tabular-nums text-muted-foreground">
          {new Date(meeting.scheduledAt).toLocaleTimeString('en-US', {
            hour: '2-digit',
            minute: '2-digit',
          })}
        </p>
      </div>
      <span className="inline-flex w-fit items-center rounded-full border border-border/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
        {meeting.status}
      </span>
      <p className="truncate text-xs text-muted-foreground">
        {meeting.notes || '—'}
      </p>
    </div>
  )
}

export default async function MeetingsPage() {
  const { upcoming, past } = await getMeetings()

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">Meetings.</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Track all your booked meetings and follow-ups.
        </p>
      </div>

      {/* Metrics */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Upcoming", value: upcoming.length, icon: Calendar },
          { label: "Completed", value: past.filter((m) => m.status === 'completed').length, icon: Video },
          { label: "No Shows", value: past.filter((m) => m.status === 'no_show').length, icon: Clock },
        ].map((m) => (
          <div key={m.label} className="rounded-lg border border-border/60 bg-card p-5">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">{m.label}</span>
              <m.icon className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
            </div>
            <div className="mt-3 font-serif text-3xl font-bold">{m.value}</div>
          </div>
        ))}
      </div>

      {/* Upcoming */}
      {upcoming.length > 0 && (
        <div>
          <h2 className="font-serif text-lg font-semibold">Upcoming</h2>
          <div className="mt-4 rounded-lg border border-border/60 bg-card">
            <div className="grid grid-cols-[1fr_140px_90px_1fr] items-center gap-4 border-b border-border/60 px-5 py-2.5">
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Lead</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Date</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Status</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Notes</span>
            </div>
            <div className="divide-y divide-border/60">
              {upcoming.map((meeting) => (
                <MeetingRow key={meeting.id} meeting={meeting} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Past */}
      {past.length > 0 && (
        <div>
          <h2 className="font-serif text-lg font-semibold">Past</h2>
          <div className="mt-4 rounded-lg border border-border/60 bg-card">
            <div className="grid grid-cols-[1fr_140px_90px_1fr] items-center gap-4 border-b border-border/60 px-5 py-2.5">
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Lead</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Date</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Status</span>
              <span className="text-[10px] font-medium uppercase tracking-[0.1em] text-muted-foreground">Notes</span>
            </div>
            <div className="divide-y divide-border/60">
              {past.map((meeting) => (
                <MeetingRow key={meeting.id} meeting={meeting} />
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Empty state */}
      {upcoming.length === 0 && past.length === 0 && (
        <div className="rounded-lg border border-border/60 bg-card py-16 text-center">
          <Calendar className="mx-auto h-10 w-10 text-muted-foreground/30" strokeWidth={1.5} />
          <h3 className="mt-4 font-serif text-lg font-semibold">No meetings yet</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            Meetings will appear here when leads book through the bot.
          </p>
        </div>
      )}
    </div>
  )
}

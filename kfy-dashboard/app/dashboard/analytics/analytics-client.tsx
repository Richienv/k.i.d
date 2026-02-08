"use client"

import {
  TrendingUp,
  Users,
  CheckCircle,
  Calendar,
  Trophy,
  Bot,
  MessageSquare,
  Target,
  Zap,
} from "lucide-react"

interface DailyCount {
  date: string
  count: number
}

interface AnalyticsData {
  dailyCounts: DailyCount[]
  statusBreakdown: Record<string, number>
  sourceBreakdown: Record<string, number>
  funnel: {
    totalLeads: number
    qualifiedCount: number
    meetingsBooked: number
    wonCount: number
  }
  summary: {
    avgScore: number
    botActionsCount: number
    messagesCount: number
    conversionRate: number
    closeRate: number
  }
}

const statusLabel: Record<string, string> = {
  NEW: "New",
  CONTACTED: "Contacted",
  ENGAGED: "Engaged",
  QUALIFYING: "Qualifying",
  QUALIFIED: "Qualified",
  BOOKING_SENT: "Booking Sent",
  MEETING_BOOKED: "Meeting Booked",
  ESCALATED: "Escalated",
  WON: "Won",
  LOST: "Lost",
}

const statusColor: Record<string, string> = {
  NEW: "bg-blue-500",
  CONTACTED: "bg-sky-500",
  ENGAGED: "bg-indigo-500",
  QUALIFYING: "bg-violet-500",
  QUALIFIED: "bg-emerald-500",
  BOOKING_SENT: "bg-amber-500",
  MEETING_BOOKED: "bg-teal-500",
  ESCALATED: "bg-orange-500",
  WON: "bg-green-600",
  LOST: "bg-red-500",
}

const sourceColors = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-amber-500",
  "bg-violet-500",
  "bg-rose-500",
  "bg-cyan-500",
  "bg-orange-500",
]

export function AnalyticsClient({ data }: { data: AnalyticsData }) {
  const maxDaily = Math.max(...data.dailyCounts.map((d) => d.count), 1)
  const totalInRange = data.dailyCounts.reduce((s, d) => s + d.count, 0)

  const funnelSteps = [
    { label: "Total Leads", value: data.funnel.totalLeads, icon: Users },
    { label: "Qualified", value: data.funnel.qualifiedCount, icon: CheckCircle },
    { label: "Meetings", value: data.funnel.meetingsBooked, icon: Calendar },
    { label: "Won", value: data.funnel.wonCount, icon: Trophy },
  ]

  const sourceEntries = Object.entries(data.sourceBreakdown).sort(
    (a, b) => b[1] - a[1]
  )
  const totalSources = sourceEntries.reduce((s, [, v]) => s + v, 0)

  const statusEntries = Object.entries(data.statusBreakdown).sort(
    (a, b) => b[1] - a[1]
  )
  const totalStatuses = statusEntries.reduce((s, [, v]) => s + v, 0)

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* ── Header ──────────────────────────────────────────────────── */}
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">
          Analytics.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Performance insights across your lead pipeline.
        </p>
      </div>

      {/* ── Summary Cards ───────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Conversion Rate",
            value: `${data.summary.conversionRate}%`,
            sub: "Leads → Qualified",
            icon: TrendingUp,
          },
          {
            label: "Close Rate",
            value: `${data.summary.closeRate}%`,
            sub: "Leads → Won",
            icon: Target,
          },
          {
            label: "Avg Lead Score",
            value: data.summary.avgScore,
            sub: "Out of 100",
            icon: Zap,
          },
          {
            label: "Bot Actions",
            value: data.summary.botActionsCount,
            sub: `${data.summary.messagesCount} messages sent`,
            icon: Bot,
          },
        ].map((m) => (
          <div
            key={m.label}
            className="rounded-lg border border-border/60 bg-card p-5"
          >
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-medium uppercase tracking-[0.1em] text-muted-foreground">
                {m.label}
              </span>
              <m.icon
                className="h-3.5 w-3.5 text-muted-foreground/60"
                strokeWidth={1.5}
              />
            </div>
            <div className="mt-3 font-serif text-3xl font-bold">{m.value}</div>
            <p className="mt-1 text-xs text-muted-foreground">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Leads Over Time (Bar Chart) ─────────────────────────────── */}
      <div className="rounded-lg border border-border/60 bg-card p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="font-serif text-lg font-semibold">Leads Over Time</h2>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Last 14 days &middot; {totalInRange} new leads
            </p>
          </div>
          <MessageSquare className="h-4 w-4 text-muted-foreground/40" strokeWidth={1.5} />
        </div>

        <div className="mt-6 flex items-end gap-1" style={{ height: 160 }}>
          {data.dailyCounts.map((d) => {
            const pct = maxDaily > 0 ? (d.count / maxDaily) * 100 : 0
            const dayLabel = new Date(d.date + "T12:00:00").toLocaleDateString(
              "en-US",
              { weekday: "short" }
            )
            return (
              <div
                key={d.date}
                className="group relative flex flex-1 flex-col items-center"
                style={{ height: "100%" }}
              >
                {/* Tooltip */}
                <div className="pointer-events-none absolute -top-8 z-10 rounded bg-foreground px-2 py-1 text-[10px] font-medium text-background opacity-0 transition-opacity group-hover:opacity-100">
                  {d.count} lead{d.count !== 1 ? "s" : ""}
                </div>
                {/* Bar */}
                <div className="flex flex-1 items-end w-full">
                  <div
                    className="w-full rounded-t bg-foreground/80 transition-all duration-300 group-hover:bg-foreground"
                    style={{
                      height: `${Math.max(pct, d.count > 0 ? 4 : 0)}%`,
                      minHeight: d.count > 0 ? 4 : 0,
                    }}
                  />
                </div>
                {/* Label */}
                <span className="mt-2 text-[9px] text-muted-foreground/60">
                  {dayLabel.slice(0, 2)}
                </span>
              </div>
            )
          })}
        </div>
      </div>

      {/* ── Two Column: Funnel + Source ──────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Conversion Funnel */}
        <div className="rounded-lg border border-border/60 bg-card p-6">
          <h2 className="font-serif text-lg font-semibold">Pipeline Funnel</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Lead progression through stages
          </p>

          <div className="mt-6 space-y-5">
            {funnelSteps.map((step, i) => {
              const pct =
                data.funnel.totalLeads > 0
                  ? (step.value / data.funnel.totalLeads) * 100
                  : 0
              const width = i === 0 ? 100 : Math.max(pct, 2)
              return (
                <div key={step.label}>
                  <div className="mb-2 flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <step.icon
                        className="h-3.5 w-3.5 text-muted-foreground/60"
                        strokeWidth={1.5}
                      />
                      <span className="text-xs font-medium">{step.label}</span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif text-sm font-bold">
                        {step.value}
                      </span>
                      {i > 0 && (
                        <span className="text-[10px] text-muted-foreground">
                          {Math.round(pct)}%
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="h-2 w-full rounded-full bg-secondary">
                    <div
                      className="h-2 rounded-full bg-foreground transition-all duration-700"
                      style={{ width: `${width}%` }}
                    />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        {/* Lead Sources */}
        <div className="rounded-lg border border-border/60 bg-card p-6">
          <h2 className="font-serif text-lg font-semibold">Lead Sources</h2>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Where your leads are coming from
          </p>

          {sourceEntries.length === 0 ? (
            <p className="mt-8 text-center text-sm text-muted-foreground">
              No data yet
            </p>
          ) : (
            <>
              {/* Horizontal stacked bar */}
              <div className="mt-6 flex h-4 overflow-hidden rounded-full">
                {sourceEntries.map(([src, count], i) => (
                  <div
                    key={src}
                    className={`${sourceColors[i % sourceColors.length]} transition-all duration-500`}
                    style={{
                      width: `${(count / totalSources) * 100}%`,
                    }}
                  />
                ))}
              </div>

              {/* Legend */}
              <div className="mt-4 space-y-2.5">
                {sourceEntries.map(([src, count], i) => (
                  <div key={src} className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span
                        className={`h-2.5 w-2.5 rounded-full ${sourceColors[i % sourceColors.length]}`}
                      />
                      <span className="text-xs font-medium capitalize">
                        {src}
                      </span>
                    </div>
                    <div className="flex items-baseline gap-1.5">
                      <span className="font-serif text-sm font-bold">
                        {count}
                      </span>
                      <span className="text-[10px] text-muted-foreground">
                        {Math.round((count / totalSources) * 100)}%
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>

      {/* ── Status Breakdown ────────────────────────────────────────── */}
      <div className="rounded-lg border border-border/60 bg-card p-6">
        <h2 className="font-serif text-lg font-semibold">Status Distribution</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Current lead status across your pipeline
        </p>

        <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {statusEntries.map(([status, count]) => {
            const pct =
              totalStatuses > 0 ? Math.round((count / totalStatuses) * 100) : 0
            return (
              <div
                key={status}
                className="flex items-center gap-3 rounded-md border border-border/40 px-4 py-3"
              >
                <span
                  className={`h-2.5 w-2.5 rounded-full ${statusColor[status] || "bg-gray-400"}`}
                />
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium">
                    {statusLabel[status] || status}
                  </p>
                  <div className="mt-1 h-1 w-full rounded-full bg-secondary">
                    <div
                      className={`h-1 rounded-full ${statusColor[status] || "bg-gray-400"} transition-all duration-500`}
                      style={{ width: `${Math.max(pct, 2)}%` }}
                    />
                  </div>
                </div>
                <div className="text-right">
                  <span className="font-serif text-sm font-bold">{count}</span>
                  <p className="text-[10px] text-muted-foreground">{pct}%</p>
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

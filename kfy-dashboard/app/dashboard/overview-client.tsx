"use client"

import { useEffect, useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Button } from "@/components/ui/button"
import {
  Users,
  MessageSquare,
  CheckCircle,
  Calendar,
  ArrowUpRight,
  UserPlus,
  Loader2,
  RefreshCw,
  TrendingUp,
  Sparkles,
} from "lucide-react"

interface RecentLead {
  id: string
  name: string
  status: string
  source: string
  score: number
  lastActivityAt: string
}

interface Metrics {
  totalLeads: number
  newLeadsToday: number
  qualifiedLeads: number
  meetingsBooked: number
  recentLeads: RecentLead[]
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

export function OverviewClient({ initialMetrics }: { initialMetrics: Metrics }) {
  const router = useRouter()
  const [metrics, setMetrics] = useState<Metrics>(initialMetrics)
  const [creating, setCreating] = useState(false)
  const [lastCreated, setLastCreated] = useState<string | null>(null)

  const refreshStats = useCallback(async () => {
    try {
      const res = await fetch("/api/stats")
      if (!res.ok) return
      const json = await res.json()
      const d = json.data
      setMetrics({
        totalLeads: d.totalLeads,
        newLeadsToday: d.newLeadsToday,
        qualifiedLeads: d.qualifiedCount,
        meetingsBooked: d.meetingsBooked,
        recentLeads: d.recentLeads,
      })
    } catch {
      // silent fail on poll
    }
  }, [])

  useEffect(() => {
    const interval = setInterval(refreshStats, 10000)
    return () => clearInterval(interval)
  }, [refreshStats])

  async function createTestLead() {
    setCreating(true)
    setLastCreated(null)
    try {
      const res = await fetch("/api/simulate/lead", { method: "POST" })
      if (!res.ok) throw new Error("Failed")
      const json = await res.json()
      setLastCreated(json.data.name)
      await refreshStats()
      router.refresh()
    } catch {
      setLastCreated(null)
    } finally {
      setCreating(false)
    }
  }

  const activeConversations = Math.max(0, metrics.totalLeads - metrics.qualifiedLeads)
  const conversionRate =
    metrics.totalLeads > 0
      ? Math.round((metrics.qualifiedLeads / metrics.totalLeads) * 100)
      : 0

  return (
    <div className="mx-auto max-w-5xl space-y-10">
      {/* ── Header ──────────────────────────────────────────────────────── */}
      <div className="flex items-end justify-between">
        <div>
          <h1 className="font-serif text-4xl font-bold tracking-tight">
            Overview.
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Here&apos;s what&apos;s happening with your leads today.
          </p>
        </div>
        <button
          onClick={refreshStats}
          className="flex items-center gap-1.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
        >
          <RefreshCw className="h-3 w-3" />
          Refresh
        </button>
      </div>

      {/* ── Metric Cards ────────────────────────────────────────────────── */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {[
          {
            label: "Total Leads",
            value: metrics.totalLeads,
            sub: `+${metrics.newLeadsToday} today`,
            icon: Users,
          },
          {
            label: "Qualified",
            value: metrics.qualifiedLeads,
            sub: `${conversionRate}% conversion`,
            icon: CheckCircle,
          },
          {
            label: "Meetings",
            value: metrics.meetingsBooked,
            sub: "Upcoming",
            icon: Calendar,
          },
          {
            label: "Active",
            value: activeConversations,
            sub: "In conversation",
            icon: MessageSquare,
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
              <m.icon className="h-3.5 w-3.5 text-muted-foreground/60" strokeWidth={1.5} />
            </div>
            <div className="mt-3 font-serif text-3xl font-bold">{m.value}</div>
            <p className="mt-1 text-xs text-muted-foreground">{m.sub}</p>
          </div>
        ))}
      </div>

      {/* ── Pill Categories (inspo-style) ───────────────────────────────── */}
      <div className="flex flex-wrap gap-2">
        {[
          { label: "Customer Outreach", icon: Users },
          { label: "Deal Tracker", icon: TrendingUp },
          { label: "Growth Agent", icon: Sparkles },
          { label: "Lead Qualifier", icon: CheckCircle },
        ].map((tag) => (
          <span
            key={tag.label}
            className="inline-flex items-center gap-1.5 rounded-full border border-border/60 bg-card px-3.5 py-1.5 text-xs font-medium text-foreground/80"
          >
            <tag.icon className="h-3 w-3" strokeWidth={1.5} />
            {tag.label}
          </span>
        ))}
      </div>

      {/* ── Command Card (dark, inspo-style) ────────────────────────────── */}
      <div className="overflow-hidden rounded-xl bg-[#1A1A1A] p-6 text-[#F5F5F0]">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.1em] text-[#F5F5F0]/40">
              Quick Action
            </p>
            <h3 className="mt-2 font-serif text-xl font-semibold">
              Simulate a new lead.
            </h3>
            <p className="mt-1 text-sm text-[#F5F5F0]/50">
              Generate a test lead with a bot welcome message to see the automation in action.
            </p>
          </div>
        </div>
        <div className="mt-5 flex items-center gap-3">
          <Button
            onClick={createTestLead}
            disabled={creating}
            className="rounded-full bg-[#F5F5F0] px-5 text-[#1A1A1A] hover:bg-[#E5E2DB]"
            size="sm"
          >
            {creating ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Creating...
              </>
            ) : (
              <>
                <UserPlus className="h-3.5 w-3.5" />
                Create Test Lead
              </>
            )}
          </Button>
          {lastCreated && (
            <span className="text-xs text-success">
              Created: {lastCreated}
            </span>
          )}
        </div>
      </div>

      {/* ── Two Column: Activity + Funnel ───────────────────────────────── */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Recent Activity */}
        <div className="lg:col-span-3">
          <h2 className="font-serif text-lg font-semibold">Recent Activity</h2>
          <div className="mt-4 rounded-lg border border-border/60 bg-card">
            {metrics.recentLeads.length === 0 ? (
              <p className="p-8 text-center text-sm text-muted-foreground">
                No leads yet. Create a test lead to get started.
              </p>
            ) : (
              <div className="divide-y divide-border/60">
                {metrics.recentLeads.map((lead) => (
                  <div
                    key={lead.id}
                    className="flex items-center gap-4 px-5 py-3.5 transition-colors hover:bg-secondary/30"
                  >
                    <div className="flex h-8 w-8 items-center justify-center rounded-full bg-secondary font-serif text-sm font-bold">
                      {lead.name.charAt(0)}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">{lead.name}</p>
                      <p className="text-xs text-muted-foreground">
                        via {lead.source.replace("_", " ")}
                      </p>
                    </div>
                    <span className="rounded-full border border-border/60 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      {statusLabel[lead.status] || lead.status}
                    </span>
                    <span className="text-xs tabular-nums text-muted-foreground">
                      {new Date(lead.lastActivityAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                    <Link href={`/dashboard/leads/${lead.id}`}>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground transition-colors hover:text-foreground" />
                    </Link>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Conversion Funnel */}
        <div className="lg:col-span-2">
          <h2 className="font-serif text-lg font-semibold">Conversion Funnel</h2>
          <div className="mt-4 rounded-lg border border-border/60 bg-card p-5">
            <div className="space-y-4">
              {[
                { label: "All Leads", count: metrics.totalLeads, pct: 100 },
                {
                  label: "Qualified",
                  count: metrics.qualifiedLeads,
                  pct: metrics.totalLeads > 0 ? (metrics.qualifiedLeads / metrics.totalLeads) * 100 : 0,
                },
                {
                  label: "Meetings",
                  count: metrics.meetingsBooked,
                  pct: metrics.totalLeads > 0 ? (metrics.meetingsBooked / metrics.totalLeads) * 100 : 0,
                },
              ].map((step) => (
                <div key={step.label}>
                  <div className="mb-1.5 flex items-center justify-between">
                    <span className="text-xs font-medium">{step.label}</span>
                    <span className="font-serif text-sm font-bold">{step.count}</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-secondary">
                    <div
                      className="h-1.5 rounded-full bg-foreground transition-all duration-500"
                      style={{ width: `${Math.max(2, step.pct)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

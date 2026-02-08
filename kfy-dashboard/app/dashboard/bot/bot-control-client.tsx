"use client"

import { useState } from "react"
import {
  Bot,
  Power,
  PowerOff,
  RefreshCw,
  MessageSquare,
  Users,
  Calendar,
  Activity,
  CheckCircle2,
  AlertCircle,
  Clock,
  Zap,
  Settings,
  Loader2,
} from "lucide-react"

interface BotData {
  client: {
    id: string
    name: string
    botActive: boolean
    botTone: string
    openclawWorkspaceId?: string | null
  }
  whatsapp: {
    status: string
    connectedAt?: string
  } | null
  stats: {
    totalMessages: number
    messagesToday: number
    totalLeads: number
    leadsToday: number
    meetingsBooked: number
  }
  recentActions: {
    id: string
    type: string
    description: string
    leadName: string
    createdAt: string
  }[]
}

const actionTypeIcons: Record<string, typeof Activity> = {
  lead_auto_created: Users,
  status_changed: RefreshCw,
  meeting_booked: Calendar,
  qualification_scored: CheckCircle2,
  message_sent: MessageSquare,
}

const actionTypeColors: Record<string, string> = {
  lead_auto_created: "bg-blue-500/20 text-blue-400",
  status_changed: "bg-yellow-500/20 text-yellow-400",
  meeting_booked: "bg-green-500/20 text-green-400",
  qualification_scored: "bg-purple-500/20 text-purple-400",
  message_sent: "bg-cyan-500/20 text-cyan-400",
}

export function BotControlClient({ initialData }: { initialData: BotData }) {
  const [data, setData] = useState(initialData)
  const [toggling, setToggling] = useState(false)
  const [restarting, setRestarting] = useState(false)
  const [savingTone, setSavingTone] = useState(false)

  async function toggleBot() {
    setToggling(true)
    try {
      const res = await fetch("/api/bot/toggle", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ active: !data.client.botActive }),
      })
      if (res.ok) {
        setData((prev) => ({
          ...prev,
          client: { ...prev.client, botActive: !prev.client.botActive },
        }))
      }
    } finally {
      setToggling(false)
    }
  }

  async function restartBot() {
    setRestarting(true)
    try {
      await fetch("/api/bot/restart", { method: "POST" })
      // Simulate restart delay
      await new Promise((r) => setTimeout(r, 2000))
    } finally {
      setRestarting(false)
    }
  }

  async function updateTone(tone: string) {
    setSavingTone(true)
    try {
      const res = await fetch("/api/bot/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ botTone: tone }),
      })
      if (res.ok) {
        setData((prev) => ({
          ...prev,
          client: { ...prev.client, botTone: tone },
        }))
      }
    } finally {
      setSavingTone(false)
    }
  }

  const isConnected = data.whatsapp?.status === "active"

  return (
    <div className="mx-auto max-w-5xl space-y-8">
      {/* Header */}
      <div>
        <h1 className="font-serif text-4xl font-bold tracking-tight">
          Bot Control.
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Manage your AI assistant and monitor its activity.
        </p>
      </div>

      {/* Status Card */}
      <div className="overflow-hidden rounded-xl bg-[#0B1120] p-6 text-white">
        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          {/* Bot Status */}
          <div className="flex items-center gap-4">
            <div
              className={`flex h-16 w-16 items-center justify-center rounded-2xl ${
                data.client.botActive
                  ? "bg-gradient-to-br from-cyan-400 to-cyan-600"
                  : "bg-white/10"
              }`}
            >
              <Bot className="h-8 w-8 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-xl font-semibold">{data.client.name} Bot</h2>
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                    data.client.botActive
                      ? "bg-green-500/20 text-green-400"
                      : "bg-red-500/20 text-red-400"
                  }`}
                >
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      data.client.botActive ? "bg-green-400" : "bg-red-400"
                    }`}
                  />
                  {data.client.botActive ? "Active" : "Paused"}
                </span>
              </div>
              <p className="mt-1 text-sm text-white/60">
                {data.client.openclawWorkspaceId
                  ? `Workspace: ${data.client.openclawWorkspaceId}`
                  : "OpenClaw integration pending"}
              </p>
            </div>
          </div>

          {/* Controls */}
          <div className="flex items-center gap-3">
            <button
              onClick={toggleBot}
              disabled={toggling}
              className={`flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all ${
                data.client.botActive
                  ? "bg-red-500/20 text-red-400 hover:bg-red-500/30"
                  : "bg-green-500/20 text-green-400 hover:bg-green-500/30"
              }`}
            >
              {toggling ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : data.client.botActive ? (
                <PowerOff className="h-4 w-4" />
              ) : (
                <Power className="h-4 w-4" />
              )}
              {data.client.botActive ? "Pause Bot" : "Activate Bot"}
            </button>
            <button
              onClick={restartBot}
              disabled={restarting || !data.client.botActive}
              className="flex items-center gap-2 rounded-full bg-white/10 px-5 py-2.5 text-sm font-medium text-white/80 transition-all hover:bg-white/20 disabled:opacity-50"
            >
              {restarting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4" />
              )}
              Restart
            </button>
          </div>
        </div>

        {/* Connection Status */}
        <div className="mt-6 flex flex-wrap gap-4 border-t border-white/10 pt-6">
          <div
            className={`flex items-center gap-2 rounded-lg px-4 py-2 ${
              isConnected ? "bg-green-500/10" : "bg-yellow-500/10"
            }`}
          >
            {isConnected ? (
              <CheckCircle2 className="h-4 w-4 text-green-400" />
            ) : (
              <AlertCircle className="h-4 w-4 text-yellow-400" />
            )}
            <span
              className={`text-sm ${
                isConnected ? "text-green-400" : "text-yellow-400"
              }`}
            >
              WhatsApp {isConnected ? "Connected" : "Not Connected"}
            </span>
          </div>
          <div className="flex items-center gap-2 rounded-lg bg-cyan-500/10 px-4 py-2">
            <Zap className="h-4 w-4 text-cyan-400" />
            <span className="text-sm text-cyan-400">
              Tone: {data.client.botTone}
            </span>
          </div>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {[
          {
            label: "Messages Today",
            value: data.stats.messagesToday,
            total: data.stats.totalMessages,
            icon: MessageSquare,
          },
          {
            label: "Leads Today",
            value: data.stats.leadsToday,
            total: data.stats.totalLeads,
            icon: Users,
          },
          {
            label: "Meetings Booked",
            value: data.stats.meetingsBooked,
            total: null,
            icon: Calendar,
          },
          {
            label: "Response Rate",
            value: "98%",
            total: null,
            icon: Activity,
          },
          {
            label: "Avg Response",
            value: "< 5s",
            total: null,
            icon: Clock,
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className="rounded-lg border border-border/60 bg-card p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                {stat.label}
              </span>
              <stat.icon className="h-3.5 w-3.5 text-muted-foreground/50" />
            </div>
            <p className="mt-2 font-serif text-2xl font-bold">{stat.value}</p>
            {stat.total !== null && (
              <p className="text-xs text-muted-foreground">
                {stat.total} total
              </p>
            )}
          </div>
        ))}
      </div>

      {/* Two Column Layout */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Bot Settings */}
        <div className="rounded-lg border border-border/60 bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <Settings className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-serif text-lg font-semibold">Bot Settings</h3>
          </div>

          <div className="space-y-4">
            <div>
              <label className="mb-2 block text-sm font-medium">
                Conversation Tone
              </label>
              <div className="flex flex-wrap gap-2">
                {["friendly", "professional", "casual", "formal"].map(
                  (tone) => (
                    <button
                      key={tone}
                      onClick={() => updateTone(tone)}
                      disabled={savingTone}
                      className={`rounded-full px-4 py-2 text-sm font-medium capitalize transition-all ${
                        data.client.botTone === tone
                          ? "bg-foreground text-background"
                          : "border border-border/60 bg-card hover:bg-secondary"
                      }`}
                    >
                      {tone}
                    </button>
                  )
                )}
              </div>
            </div>

            <div className="border-t border-border/60 pt-4">
              <label className="mb-2 block text-sm font-medium">
                Quick Responses
              </label>
              <p className="text-xs text-muted-foreground">
                Enable automatic responses for common questions
              </p>
              <div className="mt-3 flex items-center gap-3">
                <div className="relative h-6 w-11 cursor-pointer rounded-full bg-cyan-500">
                  <div className="absolute right-1 top-1 h-4 w-4 rounded-full bg-white shadow transition-all" />
                </div>
                <span className="text-sm">Enabled</span>
              </div>
            </div>
          </div>
        </div>

        {/* Recent Activity */}
        <div className="rounded-lg border border-border/60 bg-card p-6">
          <div className="mb-4 flex items-center gap-2">
            <Activity className="h-4 w-4 text-muted-foreground" />
            <h3 className="font-serif text-lg font-semibold">Recent Actions</h3>
          </div>

          {data.recentActions.length === 0 ? (
            <div className="flex min-h-[200px] items-center justify-center text-sm text-muted-foreground">
              No recent bot actions
            </div>
          ) : (
            <div className="space-y-3">
              {data.recentActions.slice(0, 6).map((action) => {
                const Icon = actionTypeIcons[action.type] || Activity
                const colorClass =
                  actionTypeColors[action.type] || "bg-gray-500/20 text-gray-400"

                return (
                  <div
                    key={action.id}
                    className="flex items-start gap-3 rounded-lg border border-border/40 bg-secondary/30 p-3"
                  >
                    <div
                      className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${colorClass}`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium">
                        {action.leadName}
                      </p>
                      <p className="truncate text-xs text-muted-foreground">
                        {action.description}
                      </p>
                    </div>
                    <span className="shrink-0 text-[10px] text-muted-foreground">
                      {new Date(action.createdAt).toLocaleTimeString([], {
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

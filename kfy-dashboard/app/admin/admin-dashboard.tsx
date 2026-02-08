"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import {
  Users,
  Activity,
  DollarSign,
  CheckCircle,
  AlertCircle,
  XCircle,
  RefreshCw,
  Loader2,
  Search,
  Filter,
  Calendar,
  TrendingUp,
  Clock,
  Zap,
} from "lucide-react"

interface Client {
  id: string
  brand_name: string
  business_email: string
  subdomain: string | null
  openclaw_workspace_id: string | null
  created_at: string
  subscriptions: Subscription[]
  bot_health: BotHealth[]
}

interface Subscription {
  id: string
  status: string
  plan_name: string
  amount_usd: number
  start_date: string
  end_date: string
  next_billing_date: string
  auto_renew: boolean
}

interface BotHealth {
  id: string
  status: string
  uptime_seconds: number
  messages_processed: number
  leads_generated: number
  error_count: number
  last_health_check_at: string
}

export function AdminDashboard({ initialClients }: { initialClients: Client[] }) {
  const router = useRouter()
  const [clients, setClients] = useState<Client[]>(initialClients)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [healthFilter, setHealthFilter] = useState<string>("all")
  const [restarting, setRestarting] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)

  const filteredClients = clients.filter((client) => {
    const matchesSearch =
      client.brand_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client.business_email.toLowerCase().includes(searchQuery.toLowerCase())

    const subscription = client.subscriptions?.[0]
    const matchesStatus =
      statusFilter === "all" || subscription?.status === statusFilter

    const botHealth = client.bot_health?.[0]
    const matchesHealth =
      healthFilter === "all" || botHealth?.status === healthFilter

    return matchesSearch && matchesStatus && matchesHealth
  })

  const stats = {
    totalClients: clients.length,
    activeSubscriptions: clients.filter(
      (c) => c.subscriptions?.[0]?.status === "active"
    ).length,
    runningBots: clients.filter((c) => c.bot_health?.[0]?.status === "running")
      .length,
    totalRevenue: clients.reduce((sum, c) => {
      const sub = c.subscriptions?.[0]
      return sum + (sub?.status === "active" ? sub.amount_usd : 0)
    }, 0),
  }

  async function handleRefresh() {
    setRefreshing(true)
    router.refresh()
    setTimeout(() => setRefreshing(false), 1000)
  }

  async function handleRestartBot(workspaceId: string) {
    setRestarting(workspaceId)
    try {
      const res = await fetch("/api/admin/bot-health", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workspaceId, action: "restart" }),
      })

      if (!res.ok) throw new Error("Restart failed")

      router.refresh()
    } catch (error) {
      console.error("Restart error:", error)
    } finally {
      setRestarting(null)
    }
  }

  function formatUptime(seconds: number): string {
    if (!seconds) return "—"
    const days = Math.floor(seconds / 86400)
    const hours = Math.floor((seconds % 86400) / 3600)
    if (days > 0) return `${days}d ${hours}h`
    if (hours > 0) return `${hours}h`
    return `${Math.floor(seconds / 60)}m`
  }

  function formatCurrency(amount: number): string {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: "USD",
    }).format(amount)
  }

  function getDaysUntil(dateString: string): number {
    const date = new Date(dateString)
    const now = new Date()
    const diff = date.getTime() - now.getTime()
    return Math.ceil(diff / (1000 * 60 * 60 * 24))
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <div className="mx-auto max-w-7xl space-y-6">
        {/* Header */}
        <div className="flex items-end justify-between">
          <div>
            <h1 className="font-serif text-4xl font-bold tracking-tight">
              Admin Dashboard
            </h1>
            <p className="mt-1 text-sm text-muted-foreground">
              Manage clients, subscriptions, and bot health
            </p>
          </div>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="flex items-center gap-2 rounded-full bg-foreground px-4 py-2 text-sm font-medium text-background transition-opacity disabled:opacity-50"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${refreshing ? "animate-spin" : ""}`}
            />
            Refresh
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-border/60 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-blue-500/10 p-2.5">
                <Users className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Total Clients
                </p>
                <p className="font-serif text-2xl font-bold">
                  {stats.totalClients}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-emerald-500/10 p-2.5">
                <CheckCircle
                  className="h-5 w-5 text-emerald-600"
                  strokeWidth={1.5}
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Active Subscriptions
                </p>
                <p className="font-serif text-2xl font-bold">
                  {stats.activeSubscriptions}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-purple-500/10 p-2.5">
                <Activity
                  className="h-5 w-5 text-purple-600"
                  strokeWidth={1.5}
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Running Bots
                </p>
                <p className="font-serif text-2xl font-bold">
                  {stats.runningBots}
                </p>
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-border/60 bg-card p-5">
            <div className="flex items-center gap-3">
              <div className="rounded-full bg-amber-500/10 p-2.5">
                <DollarSign
                  className="h-5 w-5 text-amber-600"
                  strokeWidth={1.5}
                />
              </div>
              <div>
                <p className="text-xs font-medium text-muted-foreground">
                  Monthly Revenue
                </p>
                <p className="font-serif text-2xl font-bold">
                  {formatCurrency(stats.totalRevenue)}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative flex-1 min-w-[200px]">
            <Search
              className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search clients..."
              className="w-full rounded-lg border border-border/60 bg-background py-2 pl-10 pr-4 text-sm outline-none transition-colors focus:border-foreground/40"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-lg border border-border/60 bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-foreground/40"
          >
            <option value="all">All Subscriptions</option>
            <option value="active">Active</option>
            <option value="paused">Paused</option>
            <option value="expired">Expired</option>
            <option value="cancelled">Cancelled</option>
          </select>

          <select
            value={healthFilter}
            onChange={(e) => setHealthFilter(e.target.value)}
            className="rounded-lg border border-border/60 bg-background px-4 py-2 text-sm outline-none transition-colors focus:border-foreground/40"
          >
            <option value="all">All Bot Status</option>
            <option value="running">Running</option>
            <option value="stopped">Stopped</option>
            <option value="error">Error</option>
            <option value="degraded">Degraded</option>
          </select>
        </div>

        {/* Clients Table */}
        <div className="overflow-hidden rounded-xl border border-border/60 bg-card">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="border-b border-border/60 bg-secondary/30">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Client
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Subscription
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Bot Health
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Performance
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-medium uppercase tracking-wider text-muted-foreground">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredClients.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-4 py-12 text-center">
                      <p className="text-sm text-muted-foreground">
                        No clients found
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredClients.map((client) => {
                    const subscription = client.subscriptions?.[0]
                    const botHealth = client.bot_health?.[0]
                    const daysUntilRenewal = subscription
                      ? getDaysUntil(subscription.next_billing_date)
                      : null

                    return (
                      <tr
                        key={client.id}
                        className="transition-colors hover:bg-secondary/20"
                      >
                        <td className="px-4 py-4">
                          <div>
                            <p className="font-medium">{client.brand_name}</p>
                            <p className="text-xs text-muted-foreground">
                              {client.business_email}
                            </p>
                            {client.subdomain && (
                              <p className="mt-0.5 text-[10px] text-muted-foreground/60">
                                /{client.subdomain}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-4">
                          {subscription ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                                    subscription.status === "active"
                                      ? "bg-emerald-500/10 text-emerald-600"
                                      : subscription.status === "paused"
                                      ? "bg-amber-500/10 text-amber-600"
                                      : "bg-red-500/10 text-red-600"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      subscription.status === "active"
                                        ? "bg-emerald-500"
                                        : subscription.status === "paused"
                                        ? "bg-amber-500"
                                        : "bg-red-500"
                                    }`}
                                  />
                                  {subscription.status}
                                </span>
                                <span className="text-xs font-medium">
                                  {subscription.plan_name}
                                </span>
                              </div>
                              <p className="text-xs text-muted-foreground">
                                {formatCurrency(subscription.amount_usd)}/year
                              </p>
                              {daysUntilRenewal !== null && (
                                <p className="text-[10px] text-muted-foreground/60">
                                  {daysUntilRenewal > 0
                                    ? `Renews in ${daysUntilRenewal}d`
                                    : daysUntilRenewal === 0
                                    ? "Renews today"
                                    : `Expired ${Math.abs(daysUntilRenewal)}d ago`}
                                </p>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              No subscription
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {botHealth ? (
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span
                                  className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider ${
                                    botHealth.status === "running"
                                      ? "bg-emerald-500/10 text-emerald-600"
                                      : botHealth.status === "stopped"
                                      ? "bg-gray-500/10 text-gray-600"
                                      : "bg-red-500/10 text-red-600"
                                  }`}
                                >
                                  <span
                                    className={`h-1.5 w-1.5 rounded-full ${
                                      botHealth.status === "running"
                                        ? "bg-emerald-500 animate-pulse"
                                        : botHealth.status === "stopped"
                                        ? "bg-gray-500"
                                        : "bg-red-500"
                                    }`}
                                  />
                                  {botHealth.status}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 text-[10px] text-muted-foreground/60">
                                <Clock className="h-3 w-3" />
                                {formatUptime(botHealth.uptime_seconds)}
                              </div>
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              No data
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          {botHealth ? (
                            <div className="space-y-1 text-xs">
                              <div className="flex items-center gap-1.5">
                                <Zap className="h-3 w-3 text-amber-500" />
                                <span className="font-medium">
                                  {botHealth.messages_processed || 0}
                                </span>
                                <span className="text-muted-foreground">
                                  messages
                                </span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <TrendingUp className="h-3 w-3 text-emerald-500" />
                                <span className="font-medium">
                                  {botHealth.leads_generated || 0}
                                </span>
                                <span className="text-muted-foreground">
                                  leads
                                </span>
                              </div>
                              {botHealth.error_count > 0 && (
                                <div className="flex items-center gap-1.5 text-red-600">
                                  <AlertCircle className="h-3 w-3" />
                                  <span className="font-medium">
                                    {botHealth.error_count}
                                  </span>
                                  <span>errors</span>
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-muted-foreground">
                              —
                            </span>
                          )}
                        </td>

                        <td className="px-4 py-4">
                          <div className="flex items-center gap-2">
                            {client.openclaw_workspace_id && (
                              <button
                                onClick={() =>
                                  handleRestartBot(client.openclaw_workspace_id!)
                                }
                                disabled={
                                  restarting === client.openclaw_workspace_id
                                }
                                className="rounded-md border border-border/60 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-secondary disabled:opacity-50"
                              >
                                {restarting === client.openclaw_workspace_id ? (
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                ) : (
                                  "Restart"
                                )}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
